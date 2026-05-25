const http = require('http');

const API_URL = 'localhost';
const API_PORT = 5000;

console.log('='.repeat(80));
console.log('🌐 后端 API 端点测试');
console.log('='.repeat(80));
console.log('');

function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_URL,
      port: API_PORT,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  let passed = 0;
  const total = 4;

  console.log('🌐 检测后端服务器...');

  try {
    await makeRequest('GET', '/');
    console.log('✅ 后端服务器运行正常\n');
  } catch (error) {
    console.log('❌ 无法连接到后端服务器');
    console.log('   请确保后端服务器正在运行在端口 5000');
    console.log('   运行命令: node server/index.js');
    process.exit(1);
  }

  try {
    console.log('📝 测试1: 微物理模块活化计算端点');
    const data = {
      supersaturation: 0.5,
      particleSizeDistribution: {
        bins: [
          { diameter: 0.05e-6, numberConcentration: 100 },
          { diameter: 0.1e-6, numberConcentration: 200 },
          { diameter: 0.2e-6, numberConcentration: 300 }
        ],
        composition: 'NaCl'
      }
    };
    const result1 = await makeRequest('POST', '/api/microphysics/activate', data);
    console.log('   状态码:', result1.status);
    if (result1.status === 200) {
      console.log('   活化率:', (result1.data.activationFraction * 100).toFixed(2) + '%');
      console.log('   ✅ 测试1通过');
      passed++;
    } else {
      console.log('   ❌ 测试1失败');
    }
  } catch (e) {
    console.log('   ❌ 测试1失败:', e.message);
  }

  try {
    console.log('\n📝 测试2: 对数正态分布活化计算端点');
    const data = {
      supersaturation: 1.0,
      composition: 'NaCl',
      medianDiameter: 0.1,
      sigma: 1.5,
      totalNumber: 1000,
      numBins: 30
    };
    const result2 = await makeRequest('POST', '/api/microphysics/lgn-activate', data);
    console.log('   状态码:', result2.status);
    if (result2.status === 200) {
      console.log('   总粒子数:', result2.data.totalNumberConcentration.toFixed(0));
      console.log('   活化率:', (result2.data.activationFraction * 100).toFixed(2) + '%');
      console.log('   模态数:', Object.keys(result2.data.modeSummary).length);
      console.log('   ✅ 测试2通过');
      passed++;
    } else {
      console.log('   ❌ 测试2失败');
    }
  } catch (e) {
    console.log('   ❌ 测试2失败:', e.message);
  }

  try {
    console.log('\n📝 测试3: 活化谱计算端点');
    const params = new URLSearchParams({
      composition: 'NaCl',
      medianDiameter: 0.1,
      sigma: 1.5,
      totalNumber: 500,
      numBins: 30
    });
    const result3 = await makeRequest('GET', `/api/microphysics/activation-spectrum?${params}`);
    console.log('   状态码:', result3.status);
    if (result3.status === 200) {
      console.log('   过饱和度点数:', result3.data.supersaturationLevels.length);
      console.log('   结果点数:', result3.data.activationResults.length);
      console.log('   ✅ 测试3通过');
      passed++;
    } else {
      console.log('   ❌ 测试3失败');
    }
  } catch (e) {
    console.log('   ❌ 测试3失败:', e.message);
  }

  try {
    console.log('\n📝 测试4: 快照获取端点');
    const result4 = await makeRequest('GET', '/api/snapshots');
    console.log('   状态码:', result4.status);
    if (result4.status === 200) {
      console.log('   快照数量:', Array.isArray(result4.data) ? result4.data.length : 'N/A');
      console.log('   ✅ 测试4通过');
      passed++;
    } else {
      console.log('   ❌ 测试4失败');
    }
  } catch (e) {
    console.log('   ❌ 测试4失败:', e.message);
  }

  console.log('\n' + '='.repeat(80));
  console.log(`📊 API 测试结果: ${passed} / ${total} 测试通过`);
  console.log('='.repeat(80));

  if (passed === total) {
    console.log('\n🎉 所有 API 端点测试通过！');
    console.log('');
    console.log('📋 可用 API 端点:');
    console.log('  POST /api/microphysics/activate       - 活化计算');
    console.log('  POST /api/microphysics/lgn-activate   - 对数正态分布活化');
    console.log('  GET  /api/microphysics/activation-spectrum - 活化谱计算');
    console.log('  GET  /api/snapshots                   - 获取所有快照');
    console.log('  GET  /api/snapshots/:id               - 获取单个快照');
    console.log('  POST /api/snapshots                   - 保存快照');
    console.log('  DELETE /api/snapshots/:id             - 删除快照');
  }
}

runTests().catch(console.error);
