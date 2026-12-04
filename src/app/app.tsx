import { CheckCircle2 } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ErrorNotice, Loading } from '../components/shared'
import { api, ApiError } from '../lib/api'
import type { Profile, Snapshot } from '../lib/types'
import { AuthPage } from '../pages/auth'
import { Shell } from './shell'
import { WorkspaceContext, type GradeOptions, type SubjectOptions } from './workspace'

const GradeEditor = lazy(() => import('../features/grade-editor').then(module => ({ default: module.GradeEditor })))
const SubjectEditor = lazy(() => import('../features/subject-editor').then(module => ({ default: module.SubjectEditor })))
const Onboarding = lazy(() => import('../pages/onboarding').then(module => ({ default: module.Onboarding })))

const profileKey = ['profile']

export function App() {
  const queryClient = useQueryClient()
  const profile = useQuery({
    queryKey: profileKey,
    queryFn: ({ signal }) => api<Profile>('/users/me', 'GET', undefined, signal),
    retry: (count, error) => !(error instanceof ApiError && error.status === 401) && count < 1,
  })

  useEffect(() => {
    function expire() {
      queryClient.removeQueries({ queryKey: ['academic'] })
      queryClient.setQueryData(profileKey, null)
    }
    window.addEventListener('gradia-session-ended', expire)
    return () => window.removeEventListener('gradia-session-ended', expire)
  }, [queryClient])

  const updateProfile = (value: Profile) => queryClient.setQueryData(profileKey, value)
  const endSession = () => {
    queryClient.removeQueries({ queryKey: ['academic'] })
    queryClient.setQueryData(profileKey, null)
  }

  if (profile.isPending) return <Loading />
  if (profile.error && !(profile.error instanceof ApiError && profile.error.status === 401)) {
    return <div className="standalone-notice"><ErrorNotice error={profile.error} onRetry={() => void profile.refetch()} /></div>
  }
  if (!profile.data) return <Routes>
    <Route path="/anmelden" element={<AuthPage key="login" registering={false} onProfile={updateProfile} />} />
    <Route path="/registrieren" element={<AuthPage key="register" registering onProfile={updateProfile} />} />
    <Route path="*" element={<Navigate to="/anmelden" replace />} />
  </Routes>

  return <WorkspaceApp key={profile.data.id} profile={profile.data} updateProfile={updateProfile} endSession={endSession} />
}

function WorkspaceApp({ profile, updateProfile, endSession }: {
  profile: Profile; updateProfile: (profile: Profile) => void; endSession: () => void
}) {
  const key = 'gradia-semester-' + profile.id
  const queryKey = ['academic', profile.id]
  const queryClient = useQueryClient()
  const snapshot = useQuery({
    queryKey,
    queryFn: ({ signal }) => api<Snapshot>('/academic', 'GET', undefined, signal),
  })
  const [selectedId, setSelected] = useState(() => Number(sessionStorage.getItem(key)))
  const [gradeOptions, setGradeOptions] = useState<GradeOptions | null>(null)
  const [subjectOptions, setSubjectOptions] = useState<SubjectOptions | null>(null)
  const [message, setMessage] = useState<{ body: string; key: number }>()
  useEffect(() => {
    document.documentElement.dataset.theme = profile.preferences.theme.toLowerCase()
    return () => { delete document.documentElement.dataset.theme }
  }, [profile.preferences.theme])
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(undefined), 3500)
    return () => window.clearTimeout(timer)
  }, [message])

  if (snapshot.isPending) return <Loading />
  if (snapshot.isError) return <div className="standalone-notice"><ErrorNotice error={snapshot.error} onRetry={() => void snapshot.refetch()} /></div>
  const data = snapshot.data
  const semester = data.semesters.find(item => item.id === selectedId) ?? data.semesters.find(item => item.id === data.defaultSemesterId)
  const value = {
    profile, data, semester,
    assignments: data.assignments.filter(item => item.semesterId === semester?.id),
    selected: (id: number) => { setSelected(id); sessionStorage.setItem(key, String(id)) },
    addGrade: (options: GradeOptions = {}) => setGradeOptions(options),
    editSubject: (options: SubjectOptions = {}) => setSubjectOptions(options),
    refresh: async (body?: string) => {
      await queryClient.invalidateQueries({ queryKey })
      if (body) setMessage({ body, key: Date.now() })
    },
    updateProfile, endSession,
  }

  return <WorkspaceContext.Provider value={value}>
    <Suspense fallback={<Loading />}>{data.education.completed ? <Routes>
      <Route path="/anmelden" element={<Navigate to="/" replace />} />
      <Route path="/registrieren" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Shell />} />
    </Routes> : <Onboarding />}</Suspense>
    <Suspense>{gradeOptions && <GradeEditor options={gradeOptions} onClose={() => setGradeOptions(null)} />}
      {subjectOptions && <SubjectEditor options={subjectOptions} onClose={() => setSubjectOptions(null)} />}</Suspense>
    {message && <div className="toast" key={message.key} role="status"><CheckCircle2 size={20} />{message.body}</div>}
  </WorkspaceContext.Provider>
}
