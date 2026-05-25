import { useState } from 'react'
import SimulationCanvas from '../components/SimulationCanvas'
import ControlPanel from '../components/ControlPanel'
import ResultsPanel from '../components/ResultsPanel'

function SimulationPage() {
  const [params, setParams] = useState({
    supersaturation: 0.8,
    particleComposition: 'NaCl',
    particleCount: 200
  })

  const [particles, setParticles] = useState([])
  const [result, setResult] = useState(null)
  const [isRunning, setIsRunning] = useState(false)

  const runSimulation = async () => {
    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
      })

      const data = await response.json()
      setParticles(data.particles)
      setResult({
        criticalDiameter: data.criticalDiameter,
        activationFraction: data.activationFraction,
        activatedCount: data.activatedCount,
        totalCount: data.totalCount
      })
      setIsRunning(true)
    } catch (error) {
      console.error('Simulation error:', error)
    }
  }

  const saveSnapshot = async () => {
    if (!result || particles.length === 0) {
      alert('请先运行模拟再保存快照')
      return
    }

    try {
      const response = await fetch('/api/snapshots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ params, result, particles })
      })

      if (response.ok) {
        alert('快照保存成功！')
      }
    } catch (error) {
      console.error('Save snapshot error:', error)
      alert('保存失败，请重试')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="text-xl">🔬</span>
                气溶胶云室模拟
              </h2>
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isRunning ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
                <span className="text-sm text-gray-400">
                  {isRunning ? '运行中' : '待机'}
                </span>
              </div>
            </div>
            <SimulationCanvas particles={particles} isRunning={isRunning} />
            <div className="flex justify-center gap-8 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-gray-300" />
                <span className="text-sm text-gray-400">未活化粒子</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-sky-400" />
                <span className="text-sm text-gray-400">已活化云滴</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <ControlPanel
            params={params}
            setParams={setParams}
            onRunSimulation={runSimulation}
            onSaveSnapshot={saveSnapshot}
            isRunning={isRunning}
          />
          <ResultsPanel result={result} />
        </div>
      </div>

      <div className="mt-8 glass-card p-6">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <span className="text-xl">📚</span>
          寇拉理论简介
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-gray-300">
          <div className="space-y-2">
            <h4 className="font-semibold text-sky-light">曲率效应</h4>
            <p>小液滴表面的蒸汽压高于平面，这是因为表面分子受到的吸引力较小。粒子越小，曲率效应越显著。</p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-sky-light">溶质效应</h4>
            <p>可溶性溶质溶解在水中会降低溶液的平衡蒸汽压，这就是拉乌尔定律。溶质浓度越高，效应越明显。</p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-sky-light">临界直径</h4>
            <p>当粒子直径超过临界直径时，粒子会自发吸收水汽无限增长。临界直径取决于过饱和度和粒子成分。</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SimulationPage
