import type { Kind, Status, SubjectIcon } from '../lib/types'

export const locale = 'de-CH'
export const timeZone = 'Europe/Zurich'
export const labels = {
  overview: 'Übersicht',
  grades: 'Meine Noten',
  subjects: 'Fächer',
  semesters: 'Semester',
  analytics: 'Analysen',
  calculator: 'Notenrechner',
  settings: 'Einstellungen',
  profile: 'Profil',
  overallPersonal: 'Gesamtschnitt',
  bmPersonal: 'BM-Schnitt',
  bmClass: 'Klassenschnitt BM',
  overallClass: 'Klassenschnitt Gesamt',
  addGrade: 'Note hinzufügen',
  ownGrade: 'Eigene Note',
  classAverage: 'Klassenschnitt',
  weight: 'Gewichtung',
  save: 'Speichern',
  cancel: 'Abbrechen',
  retry: 'Erneut versuchen',
}
export const kinds: Record<Kind, string> = {
  WRITTEN: 'Schriftliche Prüfung', ORAL: 'Mündliche Prüfung', PRESENTATION: 'Präsentation',
  PROJECT: 'Projekt', PRACTICAL: 'Praktische Arbeit', HOMEWORK: 'Hausaufgaben', OTHER: 'Sonstiges',
}
export const statuses: Record<Status, string> = { PAST: 'Abgeschlossen', ACTIVE: 'Aktuell', UPCOMING: 'Bevorstehend' }
export const subjectIcons: Record<SubjectIcon, string> = {
  BOOK: 'Buch', CALCULATOR: 'Rechner', CODE: 'Code', LANGUAGE: 'Sprache', FLASK: 'Labor', GLOBE: 'Globus', PALETTE: 'Palette',
}
export const problems: Record<string, string> = {
  api_unavailable: 'Der Gradia-Dienst ist über diese Adresse nicht verfügbar.',
  network: 'Verbindung fehlgeschlagen. Prüfe deine Internetverbindung und versuche es erneut.',
  session_required: 'Deine Sitzung ist abgelaufen. Melde dich erneut an.',
  invalid_credentials: 'Die Anmeldedaten stimmen nicht. Prüfe deine Eingaben.',
  email_used: 'Diese E-Mail-Adresse wird bereits verwendet.',
  password_mismatch: 'Die Passwörter stimmen nicht überein.',
  password_length: 'Das Passwort muss mindestens 12 Zeichen lang sein und darf höchstens 72 UTF-8-Bytes enthalten.',
  rate_limited: 'Zu viele Versuche. Versuche es in einigen Minuten erneut.',
  not_found: 'Dieser Eintrag ist nicht mehr verfügbar.',
  validation_failed: 'Überprüfe die eingegebenen Werte.',
  invalid_input: 'Überprüfe die eingegebenen Werte und Datumsangaben.',
  conflict: 'Die Änderung konnte wegen eines Konflikts nicht gespeichert werden.',
  semester_overlap: 'Die Semester müssen in der richtigen Reihenfolge liegen und dürfen sich nicht überschneiden.',
  invalid_dates: 'Gib einen gültigen Zeitraum an.',
  assignment_has_assessments: 'Diese Zuweisung enthält Prüfungen.',
  education_required: 'Richte zuerst deine Ausbildung ein.',
  subject_archived: 'Dieses Fach ist archiviert.',
  category_exists: 'Diese Kategorie existiert bereits.',
  csrf_required: 'Die Anfrage konnte nicht bestätigt werden. Lade die Seite neu.',
  access_denied: 'Du hast keinen Zugriff auf diese Daten.',
  unknown: 'Etwas ist schiefgelaufen. Versuche es erneut.',
}
