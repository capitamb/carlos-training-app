import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import LogView from './LogView.jsx'
import { db, getAllSessions, getAppState } from '../db/db.js'

beforeEach(async () => { await db.sessions.clear(); await db.appState.clear() })

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/day/:dayNumber/log" element={<LogView />} />
        <Route path="/" element={<div>Inicio</div>} />
      </Routes>
    </MemoryRouter>
  )
}

it('prefills the bench weight as 70 kg and saves an immutable session', async () => {
  renderAt('/day/1/log')
  const weightInputs = await screen.findAllByLabelText(/peso/i)
  expect(weightInputs[0]).toHaveValue(70) // prefilled
  expect(screen.getAllByText('kg')[0]).toBeInTheDocument() // unit fixed, shown literally

  await userEvent.click(screen.getByRole('button', { name: /guardar/i }))

  const sessions = await getAllSessions()
  expect(sessions).toHaveLength(1)
  expect(sessions[0].day).toBe(1)
  expect(sessions[0].entries[0].sets[0].unit).toBe('kg') // unit stored verbatim
  expect((await getAppState()).lastCompletedDay).toBe(1)
})
