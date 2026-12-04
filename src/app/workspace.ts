import { createContext, useContext } from 'react'
import type { Assessment, Assignment, Profile, Semester, Snapshot, Subject } from '../lib/types'

export type GradeOptions = {
  assessment?: Assessment
  duplicate?: boolean
  assignmentId?: number
  semesterId?: number
  personalGrade?: number
  weight?: number
}
export type SubjectOptions = { subject?: Subject; semesterId?: number; template?: string }
export type Workspace = {
  profile: Profile
  data: Snapshot
  semester: Semester | undefined
  assignments: Assignment[]
  selected: (id: number) => void
  addGrade: (options?: GradeOptions) => void
  editSubject: (options?: SubjectOptions) => void
  refresh: (message?: string) => Promise<void>
  updateProfile: (profile: Profile) => void
  endSession: () => void
}
export const WorkspaceContext = createContext<Workspace | null>(null)

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('Workspace context is required')
  return value
}
