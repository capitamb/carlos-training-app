import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import DayView from './DayView.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/day/:dayNumber" element={<DayView />} /></Routes>
    </MemoryRouter>
  )
}

it('lists the exercises of day 1 with units shown literally', async () => {
  renderAt('/day/1')
  expect(await screen.findByText('Barbell Bench Press')).toBeInTheDocument()
  expect(screen.getByText(/70 kg/)).toBeInTheDocument() // kg shown as kg
  expect(screen.getByText('Pec Dec')).toBeInTheDocument()
  expect(screen.getByText(/95 lb/)).toBeInTheDocument() // lb shown as lb — never converted
})
