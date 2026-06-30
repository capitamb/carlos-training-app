import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './screens/Home.jsx'
import DayView from './screens/DayView.jsx'
import LogView from './screens/LogView.jsx'
import ExerciseHistory from './screens/ExerciseHistory.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/day/:dayNumber" element={<DayView />} />
          <Route path="/day/:dayNumber/log" element={<LogView />} />
          <Route path="/history/:exerciseId" element={<ExerciseHistory />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
