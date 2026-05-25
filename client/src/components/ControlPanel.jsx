function ControlPanel({ params, setParams, onRunSimulation, onSaveSnapshot, isRunning }) {
  const compositionOptions = {
    soluble: [
      { value: 'NaCl', label: '氯化钠 (NaCl)', description: '海盐气溶胶（可溶性）', icon: '💧' },
      { value: 'H2SO4', label: '硫酸 (H₂SO₄)', description: '工业排放（可溶性）', icon: '🧪' },
      { value: 'NH4NO3', label: '硝酸铵 (NH₄NO₃)', description: '农业排放（可溶性）', icon: '🌾' }
    ],
    insoluble: [
      { value: 'Dust', label: '尘埃 (Dust)', description: '矿物粉尘（不可溶性）', icon: '🏜️' },
      { value: 'Carbon', label: '碳质颗粒 (Carbon)', description: '黑碳气溶胶（不可溶性）', icon: '⚫' }
    ]
  }

  const selectedOption = [...compositionOptions.soluble, ...compositionOptions.insoluble]
    .find(o => o.value === params.particleComposition)

  const isInsoluble = compositionOptions.insoluble.some(o => o.value === params.particleComposition)

  return (
    <div className="glass-card p-6 space-y-6">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="text-2xl">⚙️</span>
        模拟参数控制
      </h2>

      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-gray-300">
              水汽过饱和度 (S)
            </label>
            <span className="text-lg font-bold text-sky-light">
              {params.supersaturation.toFixed(2)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="2.0"
            step="0.01"
            value={params.supersaturation}
            onChange={(e) => setParams({ ...params, supersaturation: parseFloat(e.target.value) })}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider-thumb"
          />
          <p className="text-xs text-gray-500">
            较高的过饱和度会使更多粒子活化形成云滴
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300 block">
            粒子成分
          </label>
          
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-emerald-400">💧 可溶性</span>
                <div className="flex-1 h-px bg-emerald-400/30"></div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {compositionOptions.soluble.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setParams({ ...params, particleComposition: opt.value })}
                    className={`p-2 rounded-lg border-2 transition-all text-center ${
                      params.particleComposition === opt.value
                        ? 'border-emerald-400 bg-emerald-400/20 text-emerald-400'
                        : 'border-gray-600 bg-gray-800/50 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    <div className="text-lg">{opt.icon}</div>
                    <div className="text-xs mt-1 truncate">{opt.value}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-amber-400">⚫ 不可溶性</span>
                <div className="flex-1 h-px bg-amber-400/30"></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {compositionOptions.insoluble.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setParams({ ...params, particleComposition: opt.value })}
                    className={`p-2 rounded-lg border-2 transition-all text-center ${
                      params.particleComposition === opt.value
                        ? 'border-amber-400 bg-amber-400/20 text-amber-400'
                        : 'border-gray-600 bg-gray-800/50 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    <div className="text-lg">{opt.icon}</div>
                    <div className="text-xs mt-1">{opt.value}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`p-3 rounded-lg ${isInsoluble ? 'bg-amber-900/30 border border-amber-500/30' : 'bg-gray-800/30'}`}>
            <p className="text-xs text-gray-400 flex items-start gap-2">
              <span>{selectedOption?.icon}</span>
              <span>
                <strong className={isInsoluble ? 'text-amber-400' : 'text-gray-300'}>
                  {selectedOption?.label}
                </strong>
                <br />
                {selectedOption?.description}
                {isInsoluble && (
                  <span className="block mt-1 text-amber-400">
                    ⚠️ 不可溶粒子无法作为云凝结核活化
                  </span>
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-gray-300">
              粒子数量
            </label>
            <span className="text-lg font-bold text-sky-light">
              {params.particleCount}
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="500"
            step="10"
            value={params.particleCount}
            onChange={(e) => setParams({ ...params, particleCount: parseInt(e.target.value) })}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider-thumb"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-4 border-t border-gray-700">
        <button
          onClick={onRunSimulation}
          className="flex-1 py-3 px-6 bg-gradient-to-r from-sky-light to-blue-500 hover:from-sky-400 hover:to-blue-600 text-white font-semibold rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-sky-light/25"
        >
          {isRunning ? '🔄 重新模拟' : '▶️ 开始模拟'}
        </button>
        <button
          onClick={onSaveSnapshot}
          className="py-3 px-6 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-lg transition-all duration-300"
        >
          💾 保存
        </button>
      </div>
    </div>
  )
}

export default ControlPanel
