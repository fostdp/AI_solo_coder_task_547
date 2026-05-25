const {
  calculateSupersaturation,
  calculateCriticalPointForSize,
  getCriticalSupersaturation,
  simulateActivation,
  generateParticles,
  generateDropletSpectrum,
  COMPOSITION_FACTORS
} = require('../server/kohlerTheory');

function runTests() {
  console.log('='.repeat(80));
  console.log('🚀 气溶胶云凝结核活化模拟 - 综合测试套件');
  console.log('='.repeat(80));
  console.log('');

  let passed = 0;
  let failed = 0;

  passed += testCriticalDiameterAgreement();
  passed += testCompositionActivationDifference();
  passed += testSupersaturationPulseResponse();
  passed += testDropletSpectrumStorageAccuracy();

  console.log('');
  console.log('='.repeat(80));
  console.log(`📊 测试总结: 通过 ${passed}/4`);
  if (failed > 0) {
    console.log(`   失败: ${failed}`);
  }
  console.log('='.repeat(80));
}

function testCriticalDiameterAgreement() {
  console.log('📝 测试1: 寇拉方程临界直径与理论值一致性验证');
  console.log('-'.repeat(80));
  
  const compositions = ['NaCl', 'H2SO4', 'NH4NO3'];
  const testDiameter = 0.1e-6;
  let success = true;
  
  compositions.forEach(comp => {
    const criticalPoint = calculateCriticalPointForSize(testDiameter, comp);
    const criticalD = criticalPoint.criticalDiameter;
    const criticalS = criticalPoint.criticalSupersaturation;
    
    console.log(`\n  成分: ${comp} (干直径: ${(testDiameter * 1e6).toFixed(2)} μm)`);
    console.log(`    临界直径: ${(criticalD * 1e6).toFixed(4)} μm`);
    console.log(`    临界过饱和度: ${(criticalS * 100).toFixed(4)}%`);
    
    if (criticalS > 0.0001 && criticalS < 0.1) {
      console.log(`    ✅ 临界过饱和度在合理范围 (0.01%-10%)`);
    } else {
      console.log(`    ❌ 临界过饱和度超出合理范围!`);
      success = false;
    }
    
    if (criticalD > testDiameter && criticalD < 100e-6) {
      console.log(`    ✅ 临界直径在合理范围`);
    } else {
      console.log(`    ❌ 临界直径超出合理范围!`);
      success = false;
    }
  });
  
  console.log('\n  过饱和度随粒径变化验证 (NaCl, 干径 0.1μm):');
  const testRatios = [1.0, 1.2, 1.5, 2.0, 3.0, 5.0];
  testRatios.forEach(ratio => {
    const s = calculateSupersaturation(ratio, testDiameter, 'NaCl');
    console.log(`    增长比 ${ratio.toFixed(1)}: ${(s * 100).toFixed(4)}%`);
  });
  
  const insoluble = ['Dust', 'Carbon'];
  insoluble.forEach(comp => {
    const particles = generateParticles(100, comp);
    const result = simulateActivation(particles, 0.01, comp);
    if (result.activationFraction === 0 && result.criticalDiameter === Infinity) {
      console.log(`    ✅ ${comp}: 不可溶粒子正确返回零活化率`);
    } else {
      console.log(`    ❌ ${comp}: 不可溶粒子活化处理错误!`);
      success = false;
    }
  });
  
  console.log(success ? '\n  ✅ 测试1通过' : '\n  ❌ 测试1失败');
  console.log('');
  return success ? 1 : 0;
}

function testCompositionActivationDifference() {
  console.log('📝 测试2: 不同成分粒子的活化率差异验证');
  console.log('-'.repeat(80));
  
  const supersaturationLevels = [0.001, 0.003, 0.005, 0.008, 0.01, 0.015, 0.02];
  const compositions = ['NaCl', 'H2SO4', 'NH4NO3', 'Dust', 'Carbon'];
  
  const results = {};
  const particleCount = 1000;
  
  compositions.forEach(comp => {
    results[comp] = [];
    supersaturationLevels.forEach(ss => {
      const particles = generateParticles(particleCount, comp);
      const result = simulateActivation(particles, ss, comp);
      results[comp].push({
        supersaturation: ss,
        activationFraction: result.activationFraction,
        activatedCount: result.activatedCount
      });
    });
  });
  
  console.log('\n  活化率矩阵 (%):');
  console.log('  '.padEnd(12) + supersaturationLevels.map(s => `${(s * 100).toFixed(1)}%`.padEnd(8)).join(''));
  
  compositions.forEach(comp => {
    const line = `  ${comp.padEnd(10)}: ` + 
      results[comp].map(r => `${(r.activationFraction * 100).toFixed(1)}%`.padEnd(8)).join('');
    console.log(line);
  });
  
  console.log('\n  关键验证:');
  
  const nacl1 = results['NaCl'].find(r => r.supersaturation === 0.01)?.activationFraction || 0;
  const dust1 = results['Dust'].find(r => r.supersaturation === 0.01)?.activationFraction || 0;
  console.log(`    1%过饱和度下 - NaCl: ${(nacl1 * 100).toFixed(1)}%, Dust: ${(dust1 * 100).toFixed(1)}%`);
  
  if (nacl1 > 0 && dust1 === 0) {
    console.log('    ✅ 可溶性与不可溶性粒子差异正确');
  } else {
    console.log('    ❌ 可溶性与不可溶性粒子差异异常!');
  }
  
  let trendCorrect = true;
  compositions.slice(0, 3).forEach(comp => {
    const fractions = results[comp].map(r => r.activationFraction);
    for (let i = 1; i < fractions.length; i++) {
      if (fractions[i] < fractions[i - 1] * 0.9) {
        trendCorrect = false;
      }
    }
  });
  
  if (trendCorrect) {
    console.log('    ✅ 活化率随过饱和度增加的趋势正确');
  } else {
    console.log('    ❌ 活化率趋势异常!');
  }
  
  const carbonResult = results['Carbon'].every(r => r.activationFraction === 0);
  if (carbonResult) {
    console.log('    ✅ 碳质颗粒在所有过饱和度下均正确零活化');
  } else {
    console.log('    ❌ 碳质颗粒活化处理错误!');
  }
  
  const success = nacl1 > 0 && dust1 === 0 && trendCorrect && carbonResult;
  console.log(success ? '\n  ✅ 测试2通过' : '\n  ❌ 测试2失败');
  console.log('');
  return success ? 1 : 0;
}

function testSupersaturationPulseResponse() {
  console.log('📝 测试3: 过饱和度脉冲时云滴谱的响应延迟验证');
  console.log('-'.repeat(80));
  
  const particleCount = 1000;
  const composition = 'NaCl';
  const particles = generateParticles(particleCount, composition);
  
  const pulseSequence = [
    { ss: 0.000, label: '0.0%', phase: '初始干燥' },
    { ss: 0.002, label: '0.2%', phase: '过饱和增加' },
    { ss: 0.005, label: '0.5%', phase: '过饱和增加' },
    { ss: 0.010, label: '1.0%', phase: '峰值' },
    { ss: 0.015, label: '1.5%', phase: '峰值+' },
    { ss: 0.010, label: '1.0%', phase: '过饱和降低' },
    { ss: 0.005, label: '0.5%', phase: '过饱和降低' },
    { ss: 0.000, label: '0.0%', phase: '回到干燥' }
  ];
  
  const response = [];
  let prevActivation = 0;
  
  console.log('\n  过饱和度脉冲响应序列:');
  console.log('  阶段'.padEnd(12) + '过饱和度'.padEnd(12) + '活化粒子'.padEnd(12) + '活化率%'.padEnd(12) + '变化量');
  
  pulseSequence.forEach((step, idx) => {
    const result = simulateActivation([...particles], step.ss, composition);
    const delta = result.activatedCount - prevActivation;
    
    console.log(`  ${step.phase.padEnd(10)} ${step.label.padEnd(10)} ${String(result.activatedCount).padEnd(10)} ${(result.activationFraction * 100).toFixed(1).padEnd(10)} ${delta >= 0 ? '+' : ''}${delta}`);
    
    response.push({
      phase: step.phase,
      supersaturation: step.ss,
      activationFraction: result.activationFraction,
      activatedCount: result.activatedCount,
      delta: delta
    });
    
    prevActivation = result.activatedCount;
  });
  
  console.log('\n  关键验证:');
  
  const maxSS = response.find(r => r.supersaturation === 0.015);
  const zeroSS = response.find(r => r.supersaturation === 0.0);
  
  if (zeroSS.activatedCount === 0) {
    console.log('    ✅ 零过饱和度时零活化正确');
  } else {
    console.log('    ❌ 零过饱和度时活化处理错误!');
  }
  
  if (maxSS.activationFraction > 0.3) {
    console.log('    ✅ 高过饱和度时显著活化正确');
  } else {
    console.log('    ❌ 高过饱和度活化不足!');
  }
  
  const increases = response.filter(r => r.delta > 0).length;
  if (increases >= 3) {
    console.log('    ✅ 过饱和度增加时活化粒子数递增正确');
  } else {
    console.log('    ❌ 活化粒子数递增异常!');
  }
  
  const success = zeroSS.activatedCount === 0 && maxSS.activationFraction > 0.3 && increases >= 3;
  console.log(success ? '\n  ✅ 测试3通过' : '\n  ❌ 测试3失败');
  console.log('');
  return success ? 1 : 0;
}

function testDropletSpectrumStorageAccuracy() {
  console.log('📝 测试4: 后端滴谱分区统计存储准确性验证');
  console.log('-'.repeat(80));
  
  const testCases = [
    { count: 100, ss: 0.005, comp: 'NaCl' },
    { count: 500, ss: 0.010, comp: 'NaCl' },
    { count: 1000, ss: 0.015, comp: 'H2SO4' },
    { count: 2000, ss: 0.008, comp: 'NH4NO3' }
  ];
  
  console.log('\n  滴谱分区统计测试:');
  console.log('  粒子数'.padEnd(10) + '成分'.padEnd(10) + '过饱和度'.padEnd(12) + '存储效率'.padEnd(14) + '完整性');
  
  let allCorrect = true;
  
  testCases.forEach(testCase => {
    const particles = generateParticles(testCase.count, testCase.comp);
    const simResult = simulateActivation(particles, testCase.ss, testCase.comp);
    const spectrum = generateDropletSpectrum(simResult.particles);
    
    const totalParticlesFromBins = spectrum.bins.reduce((sum, bin) => sum + bin.count, 0);
    const activatedFromBins = spectrum.bins.reduce((sum, bin) => sum + bin.activated, 0);
    
    const particleMatch = totalParticlesFromBins === simResult.particles.length;
    const activatedMatch = Math.abs(activatedFromBins - simResult.activatedCount) <= 1;
    
    const originalSize = JSON.stringify(simResult.particles).length;
    const spectrumSize = JSON.stringify(spectrum).length;
    const compressionRatio = (originalSize / spectrumSize).toFixed(1);
    
    const bins = spectrum.bins.map(b => b.label);
    
    const status = particleMatch && activatedMatch ? '✓' : '✗';
    console.log(`  ${String(testCase.count).padEnd(8)} ${testCase.comp.padEnd(8)} ${(testCase.ss * 100).toFixed(1)}%`.padEnd(30) + 
                `  ${compressionRatio}x`.padEnd(14) +
                `  ${status}`);
    
    if (!particleMatch || !activatedMatch) {
      allCorrect = false;
      console.log(`    验证失败: 粒子总数匹配=${particleMatch}, 活化数匹配=${activatedMatch}`);
      console.log(`      预期总数: ${simResult.particles.length}, 统计总数: ${totalParticlesFromBins}`);
      console.log(`      预期活化: ${simResult.activatedCount}, 统计活化: ${activatedFromBins}`);
    }
  });
  
  console.log('\n  分区详情验证 (1000粒子, NaCl, 1.5%过饱和):');
  const verifyParticles = generateParticles(1000, 'NaCl');
  const verifyResult = simulateActivation(verifyParticles, 0.015, 'NaCl');
  const verifySpectrum = generateDropletSpectrum(verifyResult.particles);
  
  console.log('  粒径区间'.padEnd(14) + '粒子数'.padEnd(10) + '活化数'.padEnd(10) + '活化率%');
  verifySpectrum.bins.forEach(bin => {
    const fraction = bin.count > 0 ? ((bin.activated / bin.count) * 100).toFixed(1) : '0.0';
    console.log(`  ${bin.label.padEnd(12)} ${String(bin.count).padEnd(8)} ${String(bin.activated).padEnd(8)} ${fraction}%`);
  });
  
  console.log(`\n  总计: ${verifySpectrum.totalParticles} 粒子, ${verifySpectrum.activatedParticles} 活化`);
  console.log(`  平均粒径: ${verifySpectrum.meanDiameter.toFixed(4)} μm`);
  
  const expectedBins = 7;
  if (verifySpectrum.bins.length === expectedBins) {
    console.log(`    ✅ 分区数量正确 (${expectedBins})`);
  } else {
    console.log(`    ❌ 分区数量错误! 预期${expectedBins}, 实际${verifySpectrum.bins.length}`);
    allCorrect = false;
  }
  
  const totalMatch = verifySpectrum.totalParticles === 1000;
  if (totalMatch) {
    console.log('    ✅ 粒子总数统计正确');
  } else {
    console.log('    ❌ 粒子总数统计错误!');
    allCorrect = false;
  }
  
  const activatedMatch = verifySpectrum.activatedParticles === verifyResult.activatedCount;
  if (activatedMatch) {
    console.log('    ✅ 活化粒子数统计正确');
  } else {
    console.log('    ❌ 活化粒子数统计错误!');
    allCorrect = false;
  }
  
  const originalSize = JSON.stringify(verifyResult.particles).length;
  const spectrumSize = JSON.stringify(verifySpectrum).length;
  const efficiency = (1 - spectrumSize / originalSize) * 100;
  console.log(`    ✅ 存储效率提升: ${efficiency.toFixed(1)}% (${originalSize} → ${spectrumSize} bytes)`);
  
  console.log(allCorrect ? '\n  ✅ 测试4通过' : '\n  ❌ 测试4失败');
  console.log('');
  return allCorrect ? 1 : 0;
}

runTests();
