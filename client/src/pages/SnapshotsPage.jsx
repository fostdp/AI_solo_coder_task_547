import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

function SnapshotsPage() {
  const [snapshots, setSnapshots] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterInsoluble, setFilterInsoluble] = useState(false)
  const [compositionFilter, setCompositionFilter] = useState('all')

  useEffect(() => {
    fetchSnapshots()
  }, [filterInsoluble, compositionFilter])

  const fetchSnapshots = async () => {
    try {
      let url = '/api/snapshots'
      const params = []
      if (filterInsoluble) params.push('filterInsoluble=true')
      if (compositionFilter !== 'all') params.push(`composition=${compositionFilter}`)
      if (params.length > 0) url += '?' + params.join('&')

      const response = await fetch(url)
      const data = await response.json()
      setSnapshots(data)
    } catch (error) {
      console.error('Fetch snapshots error:', error)
    } finally {
      setLoading(false)
    }
  }

  const deleteSnapshot = async (id) => {
    if (!confirm('确定要删除这个快照吗？')) return

    try {
      const response = await fetch(`/api/snapshots/${id}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        setSnapshots(snapshots.filter(s => s.id !== id))
      }
    } catch (error) {
      console.error('Delete snapshot error:', error)
    }
  }

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const getCompositionLabel = (composition) => {
    const labels = {
      'NaCl': '氯化钠',
      'H2SO4': '硫酸',
      'NH4NO3': '硝酸铵',
      'Dust': '尘埃',
      'Carbon': '碳质颗粒'
    }
    return labels[composition] || composition
  }

  const getCompositionIcon = (composition, isInsoluble) => {
    const icons = {
      'NaCl': '💧',
      'H2SO4': '🧪',
      'NH4NO3': '🌾',
      'Dust': '🏜️',
      'Carbon': '⚫'
    }
    return icons[composition] || '❓'
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <div className="text-4xl mb-4 animate-spin">⏳</div>
        <p className="text-gray-400">加载中...</p>
      </div>
    )
  }

  if (snapshots.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="glass-card p-12 text-center">
          <div className="text-6xl mb-6">📸</div>
          <h2 className="text-2xl font-bold text-white mb-4">暂无历史快照</h2>
          <p className="text-gray-400 mb-6">
            运行模拟实验后，可以将结果保存为快照，
            <br />方便以后查看和对比不同参数的效果。
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-sky-light to-blue-500 hover:from-sky-400 hover:to-blue-600 text-white font-semibold rounded-lg transition-all duration-300"
          >
            <span>🔬</span>
            开始模拟实验
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span className="text-3xl">📸</span>
            历史快照
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            共 {snapshots.length} 条记录
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setFilterInsoluble(!filterInsoluble)}
            className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 ${
              filterInsoluble 
                ? 'bg-emerald-600 text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <span>💧</span>
            {filterInsoluble ? '仅显示可溶性' : '过滤不可溶性'}
          </button>

          <select
            value={compositionFilter}
            onChange={(e) => setCompositionFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-sky-light"
          >
            <option value="all">全部成分</option>
            <option value="NaCl">💧 NaCl</option>
            <option value="H2SO4">🧪 H2SO4</option>
            <option value="NH4NO3">🌾 NH4NO3</option>
            <option value="Dust">🏜️ Dust</option>
            <option value="Carbon">⚫ Carbon</option>
          </select>

          <button
            onClick={fetchSnapshots}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-all flex items-center gap-2"
          >
            <span>🔄</span>
            刷新
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {snapshots.map((snapshot) => {
          const isInsoluble = snapshot.simulationParams.isInsoluble
          const result = snapshot.simulationResult
          
          return (
            <div 
              key={snapshot.id} 
              className={`glass-card p-5 hover:border-sky-light/40 transition-all ${
                isInsoluble ? 'border-l-4 border-l-amber-500' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="text-sm text-gray-400">
                    {formatDate(snapshot.timestamp)}
                  </div>
                  <div className="text-lg font-bold text-white mt-1 flex items-center gap-2">
                    #{snapshot.id} 模拟记录
                    {isInsoluble && (
                      <span className="text-xs px-2 py-0.5 bg-amber-500/30 text-amber-400 rounded-full">
                        不可溶
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteSnapshot(snapshot.id)}
                  className="p-2 text-gray-500 hover:text-red-400 transition-colors"
                >
                  🗑️
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">粒子成分</span>
                  <span className="text-white font-medium flex items-center gap-1">
                    <span>{getCompositionIcon(snapshot.simulationParams.particleComposition, isInsoluble)}</span>
                    {getCompositionLabel(snapshot.simulationParams.particleComposition)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">过饱和度</span>
                  <span className="text-sky-light font-medium">
                    {snapshot.simulationParams.supersaturation.toFixed(2)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">总粒子数</span>
                  <span className="text-white font-medium">
                    {result.totalNumberConcentration.toFixed(0)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-700">
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-sky-light">
                      {result.criticalDiameter50 === Infinity || result.criticalDiameter50 === null 
                        ? '∞' 
                        : result.criticalDiameter50.toFixed(3)}
                    </div>
                    <div className="text-xs text-gray-500">临界直径 μm</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-400">
                      {(result.activationFraction * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-500">活化率</div>
                  </div>
                </div>
              </div>
              
              {result.modeSummary && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <div className="text-xs text-gray-400 mb-2">模态分布</div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-xs text-gray-400">爱根核</div>
                      <div className="text-sm font-bold text-orange-400">
                        {result.modeSummary.aitken?.activationFraction !== undefined 
                          ? (result.modeSummary.aitken.activationFraction * 100).toFixed(0) 
                          : 0}%
                      </div>
                    </div>
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-xs text-gray-400">积聚</div>
                      <div className="text-sm font-bold text-yellow-400">
                        {result.modeSummary.accumulation?.activationFraction !== undefined 
                          ? (result.modeSummary.accumulation.activationFraction * 100).toFixed(0) 
                          : 0}%
                      </div>
                    </div>
                    <div className="bg-gray-800/50 rounded p-2">
                      <div className="text-xs text-gray-400">粗粒</div>
                      <div className="text-sm font-bold text-emerald-400">
                        {result.modeSummary.coarse?.activationFraction !== undefined 
                          ? (result.modeSummary.coarse.activationFraction * 100).toFixed(0) 
                          : 0}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <div className="relative h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-light to-blue-400 rounded-full"
                    style={{ width: `${result.activationFraction * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{result.activatedNumberConcentration.toFixed(0)} 活化</span>
                  <span>{result.totalNumberConcentration.toFixed(0)} 总粒子</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default SnapshotsPage
