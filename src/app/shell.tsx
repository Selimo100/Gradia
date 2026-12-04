import { BookOpen, Calculator, CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, LayoutGrid, LogOut, Menu, NotebookPen, Plus, Settings, UserRound, X } from 'lucide-react'
import { Suspense, lazy, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Brand, ButtonLink, Empty, ErrorNotice, Loading } from '../components/shared'
import { Button } from '../components/ui/button'
import { api } from '../lib/api'
import { labels, statuses } from '../locales/de-CH'
import { useWorkspace } from './workspace'

const Dashboard = lazy(() => import('../pages/dashboard'))
const Grades = lazy(() => import('../pages/grades'))
const Subjects = lazy(() => import('../pages/subjects'))
const Subject = lazy(() => import('../pages/subject'))
const Semesters = lazy(() => import('../pages/semesters'))
const Analytics = lazy(() => import('../pages/analytics'))
const CalculatorPage = lazy(() => import('../pages/calculator'))
const SettingsPage = lazy(() => import('../pages/settings'))

const navigation = [
  { to: '/', label: labels.overview, icon: LayoutGrid },
  { to: '/noten', label: labels.grades, icon: NotebookPen },
  { to: '/faecher', label: labels.subjects, icon: BookOpen },
  { to: '/semester', label: labels.semesters, icon: CalendarDays },
  { to: '/analysen', label: labels.analytics, icon: ChartNoAxesColumnIncreasing },
  { to: '/notenrechner', label: labels.calculator, icon: Calculator },
  { to: '/einstellungen', label: labels.settings, icon: Settings },
  { to: '/profil', label: labels.profile, icon: UserRound },
] as const

export function Shell() {
  const { semester, data, profile, selected, addGrade, endSession } = useWorkspace()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const semesterDetailId = Number(pathname.match(/^\/semester\/(\d+)$/)?.[1])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const context = navigation.find(item => item.to === '/' ? pathname === '/' : pathname.startsWith(item.to))
  const initials = (profile.firstName[0] ?? '') + (profile.lastName[0] ?? '')

  return <div className="app-shell">
    <a className="skip-link" href="#main">Zum Inhalt</a>
    {mobileOpen && <button type="button" className="nav-scrim" aria-label="Menü schliessen" onClick={() => setMobileOpen(false)} />}
    <aside className={'sidebar' + (mobileOpen ? ' open' : '')}>
      <div className="sidebar-top"><Link to="/" onClick={() => setMobileOpen(false)} aria-label="Gradia, Übersicht"><Brand /></Link>
        <Button className="menu-close" variant="ghost" size="icon" aria-label="Menü schliessen" onClick={() => setMobileOpen(false)}><X size={20} /></Button>
      </div>
      <nav aria-label="Hauptnavigation">
        {navigation.map(({ label, to, icon: Icon }, index) => <NavLink key={to} className={'nav-item' + (index === 5 ? ' nav-divider' : '')}
          to={to} end={to === '/'} onClick={() => setMobileOpen(false)}><Icon size={19} strokeWidth={1.8} />{label}</NavLink>)}
      </nav>
      <div className="sidebar-account">
        <Link to="/profil" className="account-link" onClick={() => setMobileOpen(false)}><span className="avatar">{initials}</span>
          <span><strong>{profile.firstName} {profile.lastName}</strong><small>Mein Profil</small></span></Link>
        <Button variant="ghost" size="icon" aria-label="Abmelden" title="Abmelden" onClick={() => {
          void api('/auth/logout', 'POST').then(endSession).catch(setError)
        }}><LogOut size={18} /></Button>
      </div>
    </aside>
    <div className="app-body">
      <header className="topbar">
        <div className="topbar-location">
          <Button className="menu-button" variant="ghost" size="icon" aria-label="Menü öffnen" aria-expanded={mobileOpen} onClick={() => setMobileOpen(!mobileOpen)}><Menu size={24} /></Button>
          <span>{context?.label ?? 'Gradia'}</span>
        </div>
        <div className="topbar-actions">
          {data.semesters.length > 0 && <label className="topbar-semester">
            <CalendarDays size={17} /><span className="sr-only">Ausgewähltes Semester</span>
            <select value={semesterDetailId || semester?.id || ''} onChange={event => {
              const id = Number(event.target.value)
              selected(id)
              if (semesterDetailId) navigate('/semester/' + id)
            }}>
              {data.semesters.map(item => <option key={item.id} value={item.id}>{item.number}. Semester{item.status === 'ACTIVE' ? ' · ' + statuses.ACTIVE : ''}</option>)}
            </select><ChevronDown size={15} />
          </label>}
          <Button aria-label={labels.addGrade} onClick={() => addGrade(semesterDetailId ? { semesterId: semesterDetailId } : undefined)}><Plus size={18} /><span className="topbar-add-label">{labels.addGrade}</span><span className="topbar-add-short">Note</span></Button>
        </div>
      </header>
      <main className="main-content" id="main" tabIndex={-1}>
        {error != null && <ErrorNotice error={error} />}
        <Suspense fallback={<Loading page />}>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="/noten" element={<Grades />} />
            <Route path="/faecher" element={<Subjects />} />
            <Route path="/faecher/:subjectId" element={<Subject />} />
            <Route path="/semester" element={<Semesters />} />
            <Route path="/semester/:semesterId" element={<Semesters />} />
            <Route path="/analysen" element={<Analytics />} />
            <Route path="/notenrechner" element={<CalculatorPage />} />
            <Route path="/einstellungen" element={<SettingsPage />} />
            <Route path="/profil" element={<SettingsPage accountOnly />} />
            <Route path="*" element={<Empty title="Diese Seite wurde nicht gefunden" action={<ButtonLink to="/">Zur Übersicht</ButtonLink>} />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  </div>
}
