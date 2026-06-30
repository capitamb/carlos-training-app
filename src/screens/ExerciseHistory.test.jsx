import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import ExerciseHistory from './ExerciseHistory.jsx'
import { db, addSession } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear() })

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/history/:exerciseId" element={<ExerciseHistory />} /></Routes>
    </MemoryRouter>
  )
}

it('shows the empty state when no sessions exist', async () => {
  renderAt('/history/d3-squat')
  expect(await screen.findByText(/Aún no hay registros/)).toBeInTheDocument()
})

it('lists a logged session for the exercise', async () => {
  await addSession({
    date: '2026-04-08', day: 3, dayName: 'Legs', week: 1, block: 'Volume',
    entries: [{ exerciseId: 'd3-squat', sets: [{ reps: 8, weight: 80, unit: 'kg', rpe: 8 }], notes: '' }],
    sessionNotes: '',
  })
  renderAt('/history/d3-squat')
  expect(await screen.findByText('2026-04-08')).toBeInTheDocument()
  expect(screen.getByText(/80 kg/)).toBeInTheDocument()
})
