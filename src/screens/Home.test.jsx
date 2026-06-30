import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Home from './Home.jsx'
import { db } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear(); await db.appState.clear() })

it('shows the block for the selected week', async () => {
  render(<MemoryRouter><Home /></MemoryRouter>)
  expect(await screen.findByText(/Volume/)).toBeInTheDocument() // week 1 default
  await userEvent.selectOptions(screen.getByLabelText(/Semana/i), '10')
  expect(await screen.findByText(/Heavy/)).toBeInTheDocument()
})
