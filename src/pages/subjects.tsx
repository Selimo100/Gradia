import { BookOpen, Pencil, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useWorkspace } from '../app/workspace'
import { Empty, ErrorNotice, Field, Input, PageIntro, Panel, SubjectMark } from '../components/shared'
import { Button } from '../components/ui/button'
import { Dialog } from '../components/ui/dialog'
import { api } from '../lib/api'
import type { Category } from '../lib/types'
import { labels } from '../locales/de-CH'

export default function Subjects() {
  const { data, editSubject, refresh } = useWorkspace()
  const [showArchived, setShowArchived] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | 'new'>()
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const categories = new Map(data.categories.map(item => [item.id, item]))
  const subjects = data.subjects.filter(item => showArchived ? item.archived : !item.archived)
  const category = editingCategory === 'new' ? undefined : editingCategory

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError(null)
    try {
      await api(category ? '/categories/' + category.id : '/categories', category ? 'PUT' : 'POST', Object.fromEntries(fields))
      await refresh('Kategorie gespeichert.')
      setEditingCategory(undefined)
    } catch (failure) { setError(failure) } finally { setBusy(false) }
  }

  return <div className="page-stack">
    <PageIntro title="Fächer" description="Verwalte deine Fächer, Kategorien und Semesterzuweisungen."
      actions={<Button onClick={() => editSubject()}><Plus size={18} /> Fach erstellen</Button>} />
    <div className="inline-actions" aria-label="Fachstatus">
      <Button variant={showArchived ? 'outline' : 'default'} onClick={() => setShowArchived(false)} aria-pressed={!showArchived}>Aktive Fächer</Button>
      <Button variant={showArchived ? 'default' : 'outline'} onClick={() => setShowArchived(true)} aria-pressed={showArchived}>Archiv</Button>
    </div>
    {subjects.length ? <div className="card-grid">{subjects.map(subject => {
      const assigned = data.assignments.filter(item => item.subjectId === subject.id)
      return <article className="panel subject-card" key={subject.id}>
        <div className="subject-card-header"><SubjectMark subject={subject} /><div><h2><Link to={'/faecher/' + subject.id}>{subject.name}</Link></h2>
          <span className="muted">{categories.get(subject.categoryId ?? 0)?.name ?? 'Ohne Kategorie'}{subject.bm && data.education.bm ? ' · BM' : ''}</span></div>
          <Button variant="ghost" size="icon" aria-label={subject.name + ' bearbeiten'} onClick={() => editSubject({ subject })}><Pencil size={17} /></Button></div>
        {subject.description && <p>{subject.description}</p>}
        <div className="subject-semesters">{assigned.length ? data.semesters.filter(s => assigned.some(a => a.semesterId === s.id)).map(item =>
          <Link className="badge" key={item.id} to={'/semester/' + item.id}>{item.number}. Sem.</Link>) : <span className="muted">Keinem Semester zugewiesen</span>}</div>
      </article>
    })}</div> : <Panel title={showArchived ? 'Archiv' : 'Aktive Fächer'}><Empty icon={BookOpen}
      title={showArchived ? 'Keine archivierten Fächer' : 'Noch keine Fächer erfasst'}
      action={showArchived ? undefined : <Button onClick={() => editSubject()}>{'Fach erstellen'}</Button>} /></Panel>}
    <Panel title="Kategorien" description="Ordne Fächer einer eigenen Kategorie zu." action={<Button size="sm" variant="outline" onClick={() => { setError(null); setEditingCategory('new') }}>
      <Plus size={16} /> Kategorie erstellen</Button>}>
      {data.categories.length ? <div className="inline-actions">{data.categories.map(item =>
        <Button variant="outline" key={item.id} onClick={() => { setError(null); setEditingCategory(item) }}><span className="color-dot" style={{ background: item.color }} />{item.name}<Pencil size={14} /></Button>
      )}</div> : <p className="muted">Noch keine Kategorien erfasst.</p>}
    </Panel>
    {editingCategory && <Dialog title={category ? 'Kategorie bearbeiten' : 'Kategorie erstellen'} onClose={() => { if (!busy) setEditingCategory(undefined) }}>
      <form className="form-stack" onSubmit={saveCategory}>
        <Field label="Name"><Input name="name" required maxLength={80} defaultValue={category?.name} /></Field>
        <Field label="Farbe"><Input name="color" type="color" defaultValue={category?.color ?? '#8053c5'} /></Field>
        {error != null && <ErrorNotice error={error} />}
        <div className="dialog-actions"><Button variant="outline" disabled={busy} onClick={() => setEditingCategory(undefined)}>{labels.cancel}</Button>
          <Button type="submit" disabled={busy}>{labels.save}</Button></div>
      </form>
    </Dialog>}
  </div>
}
