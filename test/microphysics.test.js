const {
  createParticleSizeDistribution,
  addParticleToBin,
  calculateActivation,
  activationMicrophysicsModule
} = require('../server/microphysics')

console.log('='.repeat(80))
console.log('🧪 微物理模块集成测试')
console.log('='.repeat(80))
console.log('')

let passed = 0

function test1() {
  console.log('📝 测试1: 创建对数粒径分布')
  const dist = createParticleSizeDistribution()
  
  console.log('  分区数量:', dist.bins.length)
  console.log('  预期: 30 个对数分区')
  
  if (dist.bins.length === 30 && dist.isLogarithmic === true) {
    console.log('  ✅ 测试通过')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

function test2() {
  console.log('\n📝 测试2: 添加粒子到分区')
  const dist = createParticleSizeDistribution()
  
  for (let i = 0; i < 100; i++) {
    const diameter = (0.01 + Math.random() * 0.5) * 1e-6
    addParticleToBin(dist, diameter)
  }
  
  console.log('  总粒子数:', dist.totalNumberConcentration)
  
  if (dist.totalNumberConcentration === 100) {
    console.log('  ✅ 测试通过')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

function test3() {
  console.log('\n📝 测试3: 可溶性粒子活化计算 (NaCl)')
  const dist = createParticleSizeDistribution()
  dist.composition = 'NaCl'
  
  for (let i = 0; i < 1000; i++) {
    const diameter = (0.005 + Math.random() * 0.3) * 1e-6
    addParticleToBin(dist, diameter)
  }
  
  const result = activationMicrophysicsModule(0.01, dist)
  
  console.log('  成分:', result.composition)
  console.log('  活化率:', (result.activationFraction * 100).toFixed(2) + '%')
  console.log('  临界直径 50%:', result.criticalDiameter50)
  console.log('  临界过饱和度 50%:', result.criticalSupersaturation50)
  
  if (result.activationFraction > 0 && result.activationFraction <= 1) {
    console.log('  ✅ 测试通过')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

function test4() {
  console.log('\n📝 测试4: 不可溶性粒子活化计算 (Dust)')
  const dist = createParticleSizeDistribution()
  dist.composition = 'Dust'
  
  for (let i = 0; i < 1000; i++) {
    const diameter = (0.005 + Math.random() * 0.3) * 1e-6
    addParticleToBin(dist, diameter)
  }
  
  const result = activationMicrophysicsModule(0.01, dist)
  
  console.log('  成分:', result.composition)
  console.log('  不可溶:', result.isInsoluble)
  console.log('  活化率:', (result.activationFraction * 100).toFixed(2) + '%')
  console.log('  临界直径:', result.criticalDiameter50)
  
  if (result.isInsoluble === true && result.activationFraction === 0) {
    console.log('  ✅ 测试通过')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

function test5() {
  console.log('\n📝 测试5: 模态汇总验证')
  const dist = createParticleSizeDistribution()
  dist.composition = 'NaCl'
  
  for (let i = 0; i < 5000; i++) {
    const diameter = (0.001 + Math.random() * 1.0) * 1e-6
    addParticleToBin(dist, diameter)
  }
  
  const result = activationMicrophysicsModule(0.01, dist)
  
  console.log('  爱根核模态粒子数:', result.modeSummary.aitken.numberConcentration.toFixed(0))
  console.log('  积聚模态粒子数:', result.modeSummary.accumulation.numberConcentration.toFixed(0))
  console.log('  粗粒模态粒子数:', result.modeSummary.coarse.numberConcentration.toFixed(0))
  
  const totalModes = result.modeSummary.aitken.numberConcentration +
                   result.modeSummary.accumulation.numberConcentration +
                   result.modeSummary.coarse.numberConcentration
  
  console.log('  模态总计:', totalModes.toFixed(0))
  console.log('  总粒子数:', result.totalNumberConcentration.toFixed(0))
  
  if (Math.abs(totalModes - result.totalNumberConcentration) < 1) {
    console.log('  ✅ 测试通过')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

function test6() {
  console.log('\n📝 测试6: 过饱和度影响验证')
  const dist = createParticleSizeDistribution()
  dist.composition = 'NaCl'
  
  for (let i = 0; i < 2000; i++) {
    const diameter = (0.005 + Math.random() * 0.2) * 1e-6
    addParticleToBin(dist, diameter)
  }
  
  const lowSS = activationMicrophysicsModule(0.001, dist)
  const midSS = activationMicrophysicsModule(0.005, dist)
  const highSS = activationMicrophysicsModule(0.015, dist)
  
  console.log('  过饱和度 0.1% 活化率:', (lowSS.activationFraction * 100).toFixed(2) + '%')
  console.log('  过饱和度 0.5% 活化率:', (midSS.activationFraction * 100).toFixed(2) + '%')
  console.log('  过饱和度 1.5% 活化率:', (highSS.activationFraction * 100).toFixed(2) + '%')
  
  if (lowSS.activationFraction <= midSS.activationFraction && 
      midSS.activationFraction <= highSS.activationFraction) {
    console.log('  ✅ 测试通过 - 活化率随过饱和度增加')
    return true
  } else {
    console.log('  ❌ 测试失败')
    return false
  }
}

console.log('\n🧪 开始执行测试...')
console.log('')

if (test1()) passed++
if (test2()) passed++
if (test3()) passed++
if (test4()) passed++
if (test5()) passed++
if (test6()) passed++

console.log('\n' + '='.repeat(80))
console.log(`📊 测试结果: ${passed} / 6 测试通过`)
console.log('='.repeat(80))
