const express = require('express');
const router = express.Router();
const { runQuery, getQuery, allQuery } = require('./database');
const { simulateActivation, generateParticles, generateDropletSpectrum, microphysics } = require('./kohlerTheory');

router.post('/simulate', (req, res) => {
  try {
    const { supersaturation, particleComposition, particleCount } = req.body;
    
    const particles = generateParticles(particleCount, particleComposition);
    const result = simulateActivation(particles, supersaturation / 100, particleComposition);
    
    res.json(result);
  } catch (error) {
    console.error('Simulation error:', error);
    res.status(500).json({ error: '模拟计算失败' });
  }
});

router.post('/snapshots', async (req, res) => {
  try {
    const { simulationResult, simulationParams } = req.body;
    const timestamp = new Date().toISOString();
    
    const info = await runQuery(`
      INSERT INTO snapshots (
        timestamp, supersaturation, particle_composition, is_insoluble,
        total_particles, activated_particles, activation_fraction,
        critical_diameter_50, critical_supersaturation_50,
        critical_diameter_90, critical_supersaturation_90,
        mode_summary_json, bins_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      timestamp,
      simulationResult.supersaturation * 100,
      simulationResult.composition,
      simulationResult.isInsoluble ? 1 : 0,
      simulationResult.totalNumberConcentration,
      simulationResult.activatedNumberConcentration,
      simulationResult.activationFraction,
      simulationResult.criticalDiameter50 === Infinity ? null : simulationResult.criticalDiameter50,
      simulationResult.criticalSupersaturation50 === Infinity ? null : simulationResult.criticalSupersaturation50,
      simulationResult.criticalDiameter90 === Infinity ? null : simulationResult.criticalDiameter90,
      simulationResult.criticalSupersaturation90 === Infinity ? null : simulationResult.criticalSupersaturation90,
      JSON.stringify(simulationResult.modeSummary),
      JSON.stringify(simulationResult.binDetails)
    ]);
    
    if (simulationParams) {
      await runQuery(`
        INSERT INTO simulation_params (
          snapshot_id, median_diameter, sigma, total_number, composition, supersaturation
        ) VALUES (?, ?, ?, ?, ?, ?)
      `, [
        info.lastID,
        simulationParams.medianDiameter || null,
        simulationParams.sigma || null,
        simulationParams.totalNumber || null,
        simulationParams.composition || null,
        simulationParams.supersaturation || null
      ]);
    }
    
    res.json({
      id: info.lastID,
      timestamp,
      simulationResult,
      simulationParams
    });
  } catch (error) {
    console.error('Save snapshot error:', error);
    res.status(500).json({ error: '保存快照失败' });
  }
});

router.get('/snapshots', async (req, res) => {
  try {
    const { filterInsoluble, composition } = req.query;
    let sql = 'SELECT * FROM snapshots ORDER BY timestamp DESC';
    let params = [];
    
    const snapshots = await allQuery(sql, params);
    
    const result = snapshots
      .filter(s => {
        if (filterInsoluble === 'true' && s.is_insoluble) return false;
        if (composition && s.particle_composition !== composition) return false;
        return true;
      })
      .map(s => ({
        id: s.id,
        timestamp: s.timestamp,
        simulationParams: {
          supersaturation: s.supersaturation,
          particleComposition: s.particle_composition,
          isInsoluble: s.is_insoluble === 1
        },
        simulationResult: {
          totalNumberConcentration: s.total_particles,
          activatedNumberConcentration: s.activated_particles,
          activationFraction: s.activation_fraction,
          criticalDiameter50: s.critical_diameter_50,
          criticalSupersaturation50: s.critical_supersaturation_50,
          criticalDiameter90: s.critical_diameter_90,
          criticalSupersaturation90: s.critical_supersaturation_90,
          modeSummary: JSON.parse(s.mode_summary_json),
          binDetails: JSON.parse(s.bins_json)
        }
      }));
    
    res.json(result);
  } catch (error) {
    console.error('Get snapshots error:', error);
    res.status(500).json({ error: '获取快照失败' });
  }
});

router.get('/snapshots/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const s = await getQuery('SELECT * FROM snapshots WHERE id = ?', [id]);
    
    if (!s) {
      return res.status(404).json({ error: '快照不存在' });
    }
    
    res.json({
      id: s.id,
      timestamp: s.timestamp,
      simulationParams: {
        supersaturation: s.supersaturation,
        particleComposition: s.particle_composition,
        isInsoluble: s.is_insoluble === 1
      },
      simulationResult: {
        totalNumberConcentration: s.total_particles,
        activatedNumberConcentration: s.activated_particles,
        activationFraction: s.activation_fraction,
        criticalDiameter50: s.critical_diameter_50,
        criticalSupersaturation50: s.critical_supersaturation_50,
        criticalDiameter90: s.critical_diameter_90,
        criticalSupersaturation90: s.critical_supersaturation_90,
        modeSummary: JSON.parse(s.mode_summary_json),
        binDetails: JSON.parse(s.bins_json)
      }
    });
  } catch (error) {
    console.error('Get snapshot error:', error);
    res.status(500).json({ error: '获取快照失败' });
  }
});

router.delete('/snapshots/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const info = await runQuery('DELETE FROM snapshots WHERE id = ?', [id]);
    
    if (info.changes === 0) {
      return res.status(404).json({ error: '快照不存在' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete snapshot error:', error);
    res.status(500).json({ error: '删除快照失败' });
  }
});

router.post('/microphysics/activate', (req, res) => {
  try {
    const { supersaturation, particleSizeDistribution } = req.body;
    
    const distribution = microphysics.createParticleSizeDistribution();
    distribution.composition = particleSizeDistribution.composition || 'NaCl';
    
    particleSizeDistribution.bins.forEach(bin => {
      microphysics.addSizeBin(
        distribution, 
        bin.diameter * 1e-6,
        bin.numberConcentration,
        bin.binWidth ? bin.binWidth * 1e-6 : null
      );
    });
    
    const result = microphysics.activationMicrophysicsModule(
      supersaturation / 100,
      distribution
    );
    
    res.json(result);
  } catch (error) {
    console.error('Microphysics activation error:', error);
    res.status(500).json({ error: '微物理活化计算失败' });
  }
});

router.post('/microphysics/lgn-activate', (req, res) => {
  try {
    const { supersaturation, composition, medianDiameter, sigma, totalNumber, numBins } = req.body;
    
    const distribution = microphysics.createParticleSizeDistribution();
    distribution.composition = composition || 'NaCl';
    
    microphysics.addLogNormalDistribution(
      distribution,
      (medianDiameter || 0.1) * 1e-6,
      sigma || 1.5,
      totalNumber || 1000,
      numBins || 20
    );
    
    const result = microphysics.activationMicrophysicsModule(
      supersaturation / 100,
      distribution
    );
    
    res.json(result);
  } catch (error) {
    console.error('Microphysics LGN activation error:', error);
    res.status(500).json({ error: '对数正态分布活化计算失败' });
  }
});

router.get('/microphysics/activation-spectrum', (req, res) => {
  try {
    const { composition, medianDiameter, sigma, totalNumber, numBins } = req.query;
    
    const distribution = microphysics.createParticleSizeDistribution();
    distribution.composition = composition || 'NaCl';
    
    microphysics.addLogNormalDistribution(
      distribution,
      (parseFloat(medianDiameter) || 0.1) * 1e-6,
      parseFloat(sigma) || 1.5,
      parseFloat(totalNumber) || 1000,
      parseInt(numBins) || 20
    );
    
    const supersaturationLevels = [0.001, 0.002, 0.003, 0.004, 0.005, 0.007, 0.01, 0.015, 0.02];
    const spectrum = microphysics.calculateActivationSpectrum(distribution, supersaturationLevels);
    
    res.json({
      supersaturationLevels: supersaturationLevels.map(s => s * 100),
      activationResults: spectrum.map(s => ({
        supersaturation: s.supersaturation * 100,
        activatedNumber: s.activatedNumber,
        activatedFraction: s.activatedFraction
      }))
    });
  } catch (error) {
    console.error('Activation spectrum error:', error);
    res.status(500).json({ error: '活化谱计算失败' });
  }
});

module.exports = router;
