import { Routes, Route, Link } from 'react-router-dom'
import SimulationPage from './pages/SimulationPage'
import SnapshotsPage from './pages/SnapshotsPage'

function App() {
  return (
    <div className="min-h-screen">
      <nav className="bg-sky-dark/80 backdrop-blur-md border-b border-sky-light/20">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-light to-blue-500 flex items-center justify-center float-animation">
                <span className="text-xl">☁️</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">气溶胶云凝结核活化模拟</h1>
                <p className="text-xs text-gray-400">Aerosol Cloud Condensation Nuclei Simulation</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Link 
                to="/" 
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:bg-sky-light/20 text-gray-300 hover:text-white"
              >
                模拟实验
              </Link>
              <Link 
                to="/snapshots" 
                className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 hover:bg-sky-light/20 text-gray-300 hover:text-white"
              >
                历史快照
              </Link>
            </div>
          </div>
        </div>
      </nav>
      
      <Routes>
        <Route path="/" element={<SimulationPage />} />
        <Route path="/snapshots" element={<SnapshotsPage />} />
      </Routes>
    </div>
  )
}

export default App
