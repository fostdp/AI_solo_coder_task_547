function ResultsPanel({ result }) {
  if (!result) {
    return (
      <div className="glass-card p-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-4">
          <span className="text-2xl">📊</span>
          模拟结果
        </h2>
        <div className="text-center py-12 text-gray-400">
          <p className="text-5xl mb-4">🌫️</p>
          <p>点击"开始模拟"按钮</p>
          <p className="text-sm">查看气溶胶粒子活化情况</p>
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card p-6 space-y-5">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        <span className="text-2xl">📊</span>
        模拟结果
      </h2>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-sky-light mb-1">
            {result.criticalDiameter === Infinity ? '∞' : result.criticalDiameter.toFixed(3)}
          </div>
          <div className="text-xs text-gray-400">临界直径 (μm)</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-green-400 mb-1">
            {(result.activationFraction * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-gray-400">活化比例</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-blue-400 mb-1">
            {result.activatedCount}
          </div>
          <div className="text-xs text-gray-400">已活化粒子</div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-3xl font-bold text-gray-300 mb-1">
            {result.totalCount}
          </div>
          <div className="text-xs text-gray-400">总粒子数</div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-300">活化进度</h3>
        <div className="relative h-4 bg-gray-700 rounded-full overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-light to-blue-400 rounded-full transition-all duration-1000"
            style={{ width: `${result.activationFraction * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>0%</span>
          <span>颗粒活化状态</span>
          <span>100%</span>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-700">
        <div className="flex items-start gap-3 text-sm text-gray-400">
          <span className="text-lg">💡</span>
          {result.criticalDiameter === Infinity ? (
            <p>
              <strong className="text-orange-400">粒子不可溶或过饱和度过低</strong>，
              无法作为云凝结核活化。请选择可溶性粒子成分或提高过饱和度。
            </p>
          ) : (
            <p>
              当气溶胶粒子直径超过<strong className="text-sky-light">临界直径</strong>时，
              粒子会自发吸收水汽并增长形成云滴。提高过饱和度可以降低临界直径，
              使更多粒子能够活化。
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default ResultsPanel
