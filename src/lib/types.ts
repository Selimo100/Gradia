export type Theme = 'SYSTEM' | 'LIGHT' | 'DARK'
export type Rounding = 'TWO' | 'ONE' | 'HALF'
export type Preferences = { theme: Theme; language: 'DE_CH'; rounding: Rounding; defaultWeight: number }
export type Profile = { id: number; firstName: string; lastName: string; email: string; createdAt: string; preferences: Preferences }
export type Education = {
  startYear: number
  years: number
  school: string
  profession: string
  bm: boolean
  bmDescription: string
  onboardingStep: number
  completed: boolean
}
export type Status = 'PAST' | 'ACTIVE' | 'UPCOMING'
export type Kind = 'WRITTEN' | 'ORAL' | 'PRESENTATION' | 'PROJECT' | 'PRACTICAL' | 'HOMEWORK' | 'OTHER'
export type SubjectIcon = 'BOOK' | 'CALCULATOR' | 'CODE' | 'LANGUAGE' | 'FLASK' | 'GLOBE' | 'PALETTE'
export type Comparison = { personal: number | null; classAverage: number | null; difference: number | null }
export type SubjectStats = {
  personal: number | null
  classAverage: number | null
  matched: Comparison
  assessments: number
  personalCount: number
  classCount: number
  matchedCount: number
  highest: number | null
  lowest: number | null
  passed: number
  belowPassing: number
  totalWeight: number
}
export type SemesterStats = {
  bmPersonal: number | null
  overallPersonal: number | null
  bmClass: number | null
  overallClass: number | null
  bmMatched: Comparison
  overallMatched: Comparison
  subjectCount: number
  assessments: number
  personalCount: number
  classCount: number
  matchedCount: number
  bmPersonalSubjects: number
  overallPersonalSubjects: number
  bmClassSubjects: number
  overallClassSubjects: number
}
export type Semester = {
  id: number
  number: number
  year: number
  startDate: string
  endDate: string
  status: Status
  bmTarget: number | null
  overallTarget: number | null
  stats: SemesterStats
}
export type Category = { id: number; name: string; color: string }
export type Subject = {
  id: number
  name: string
  shortName: string
  description: string
  color: string
  icon: SubjectIcon
  categoryId: number | null
  bm: boolean
  bmWeight: number
  overallWeight: number
  archived: boolean
}
export type Assignment = {
  id: number
  semesterId: number
  subjectId: number
  bm: boolean
  includeBm: boolean
  includeOverall: boolean
  bmWeight: number
  overallWeight: number
  target: number | null
  stats: SubjectStats
}
export type Assessment = {
  id: number
  assignmentId: number
  title: string
  personalGrade: number | null
  classAverage: number | null
  weight: number
  kind: Kind
  assessmentDate: string
  notes: string
  createdAt: string
  cumulativeAverage: number | null
}
export type AssessmentInput = Omit<Assessment, 'id' | 'createdAt' | 'cumulativeAverage'>
export type Snapshot = {
  education: Education
  today: string
  defaultSemesterId: number | null
  semesters: Semester[]
  categories: Category[]
  subjects: Subject[]
  assignments: Assignment[]
  assessments: Assessment[]
  subjectHistory: Record<number, SubjectStats>
}
export type Simulation = {
  beforeSubject: SubjectStats
  afterSubject: SubjectStats
  beforeSemester: SemesterStats
  afterSemester: SemesterStats
}
