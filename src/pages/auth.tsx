import { BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Brand, ErrorNotice, Field, Input } from '../components/shared'
import { Button } from '../components/ui/button'
import { api } from '../lib/api'
import type { Profile } from '../lib/types'

const commonSchema = z.object({
  email: z.email('Gib eine gültige E-Mail-Adresse ein.').max(254, 'Die E-Mail-Adresse ist zu lang.'),
  password: z.string().min(1, 'Gib dein Passwort ein.').max(72, 'Das Passwort ist zu lang.'),
  firstName: z.string().max(80, 'Der Vorname darf höchstens 80 Zeichen enthalten.'),
  lastName: z.string().max(80, 'Der Nachname darf höchstens 80 Zeichen enthalten.'),
  confirmation: z.string().max(72, 'Das Passwort ist zu lang.'),
})
const registerSchema = commonSchema.superRefine((value, ctx) => {
  if (!value.firstName.trim()) ctx.addIssue({ code: 'custom', path: ['firstName'], message: 'Gib deinen Vornamen ein.' })
  if (!value.lastName.trim()) ctx.addIssue({ code: 'custom', path: ['lastName'], message: 'Gib deinen Nachnamen ein.' })
  if ([...value.password].length < 12 || new TextEncoder().encode(value.password).length > 72) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'Wähle ein Passwort mit mindestens 12 Zeichen und höchstens 72 UTF-8-Bytes.' })
  }
  if (value.password !== value.confirmation) ctx.addIssue({ code: 'custom', path: ['confirmation'], message: 'Die Passwörter stimmen nicht überein.' })
})

export function AuthPage({ registering, onProfile }: { registering: boolean; onProfile: (profile: Profile) => void }) {
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof commonSchema>>({
    resolver: zodResolver(registering ? registerSchema : commonSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', confirmation: '' },
  })

  return <main className="auth-layout">
    <section className="auth-brand-panel" aria-label="Gradia">
      <Brand />
      <div className="auth-message">
        <div className="auth-emblem" aria-hidden="true"><ChartNoAxesColumnIncreasing size={46} strokeWidth={1.65} /></div>
        <h2>Deine Noten.<br />Dein Fortschritt.<br /><em>Deine Zukunft.</em></h2>
        <p>Dein persönliches Notenjournal für die Lehre und Berufsmaturität.</p>
        <div className="auth-feature"><BookOpen size={19} /> Noten und Klassenschnitte erfassen</div>
        <div className="auth-feature"><CalendarDays size={19} /> Deine Entwicklung über alle Semester verfolgen</div>
      </div>
    </section>
    <section className="auth-form-panel">
      <div className="mobile-brand"><Brand /></div>
      <div className="auth-form">
        <h1>{registering ? 'Konto erstellen' : 'Willkommen zurück'}</h1>
        <p>{registering ? 'Richte dein persönliches Notenjournal ein.' : 'Melde dich an, um deine Noten und Semester zu sehen.'}</p>
        <form className="form-stack" noValidate onSubmit={handleSubmit(async values => {
          setError(null)
          try {
            const body = registering ? values : { email: values.email, password: values.password }
            const profile = await api<Profile>(registering ? '/auth/register' : '/auth/login', 'POST', body)
            onProfile(profile)
            navigate('/', { replace: true })
          } catch (failure) { setError(failure) }
        })}>
          {registering && <div className="form-grid">
            <Field label="Vorname" error={errors.firstName?.message}><Input autoComplete="given-name" {...register('firstName')} /></Field>
            <Field label="Nachname" error={errors.lastName?.message}><Input autoComplete="family-name" {...register('lastName')} /></Field>
          </div>}
          <Field label="E-Mail-Adresse" error={errors.email?.message}><Input type="email" autoComplete="email" {...register('email')} /></Field>
          <div className="password-wrap">
            <Field label="Passwort" error={errors.password?.message} help={registering ? 'Mindestens 12 Zeichen.' : undefined}>
              <Input type={visible ? 'text' : 'password'} autoComplete={registering ? 'new-password' : 'current-password'} {...register('password')} />
            </Field>
            <Button size="icon" variant="ghost" className="password-toggle" aria-label={visible ? 'Passwort verbergen' : 'Passwort anzeigen'} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </Button>
          </div>
          {registering && <Field label="Passwort bestätigen" error={errors.confirmation?.message}>
            <Input type={visible ? 'text' : 'password'} autoComplete="new-password" {...register('confirmation')} />
          </Field>}
          {error != null && <ErrorNotice error={error} />}
          <Button type="submit" disabled={isSubmitting}>{registering ? 'Konto erstellen' : 'Anmelden'}</Button>
        </form>
        <p className="auth-switch">{registering ? 'Bereits registriert?' : 'Noch kein Konto?'}{' '}
          <Link to={registering ? '/anmelden' : '/registrieren'}>{registering ? 'Anmelden' : 'Registrieren'}</Link></p>
      </div>
    </section>
  </main>
}
