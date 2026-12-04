import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthPage } from '../pages/auth'

describe('German account forms', () => {
  it('provides German registration labels and validation', async () => {
    const onProfile = vi.fn()
    render(<MemoryRouter><AuthPage registering onProfile={onProfile} /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Konto erstellen' })).toBeVisible()
    expect(screen.getByLabelText('Vorname')).toBeVisible()
    expect(screen.getByLabelText('Passwort bestätigen')).toBeVisible()
    screen.getByRole('button', { name: 'Konto erstellen' }).click()
    expect(await screen.findByText('Gib eine gültige E-Mail-Adresse ein.')).toBeVisible()
    expect(onProfile).not.toHaveBeenCalled()
  })

  it('shows access to registration from the sign-in page', () => {
    render(<MemoryRouter><AuthPage registering={false} onProfile={vi.fn()} /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Registrieren' })).toHaveAttribute('href', '/registrieren')
  })
})
