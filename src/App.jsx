import { HashRouter, Routes, Route } from 'react-router-dom'
import Home from './screens/Home.jsx'
import DayView from './screens/DayView.jsx'
import LogView from './screens/LogView.jsx'
import ExerciseHistory from './screens/ExerciseHistory.jsx'
import Coach from './screens/Coach.jsx'

export default function App() {
  return (
    <HashRouter>
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/day/:dayNumber" element={<DayView />} />
          <Route path="/day/:dayNumber/log" element={<LogView />} />
          <Route path="/history/:exerciseId" element={<ExerciseHistory />} />
          <Route path="/coach" element={<Coach />} />
        </Routes>
      </div>
    </HashRouter>
  )
}
