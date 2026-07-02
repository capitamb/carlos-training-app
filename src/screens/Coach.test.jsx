import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Coach from './Coach.jsx'
import { setApiKey } from '../lib/coach.js'

beforeEach(() => { setApiKey('') })

function renderCoach() {
  return render(<MemoryRouter><Coach /></MemoryRouter>)
}

it('asks for the API key when none is stored', async () => {
  renderCoach()
  expect(await screen.findByLabelText(/API key/i)).toBeInTheDocument()
  expect(screen.queryByText(/Analizar mi progreso/)).not.toBeInTheDocument()
})

it('shows the analyze button once a key is saved', async () => {
  renderCoach()
  await userEvent.type(screen.getByLabelText(/API key/i), 'sk-ant-test')
  await userEvent.click(screen.getByRole('button', { name: /guardar key/i }))
  expect(await screen.findByRole('button', { name: /analizar/i })).toBeInTheDocument()
})
