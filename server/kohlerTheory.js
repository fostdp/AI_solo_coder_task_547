const CONSTANTS = {
  sigma: 0.072,
  M: 0.018015,
  R: 8.314,
  T: 293.15,
  rho: 1000,
  Mw: 0.018015
};

const COMPOSITION_FACTORS = {
  'NaCl': { i: 2, molarMass: 0.05844, density: 2165, soluble: true, vanThoff: 0.9 },
  'H2SO4': { i: 3, molarMass: 0.09808, density: 1840, soluble: true, vanThoff: 0.7 },
  'NH4NO3': { i: 2, molarMass: 0.08004, density: 1720, soluble: true, vanThoff: 0.85 },
  'Dust': { i: 1, molarMass: 0.100, density: 2650, soluble: false, vanThoff: 0 },
  'Carbon': { i: 0, molarMass: 0.012, density: 2000, soluble: false, vanThoff: 0 }
};

function calculateKelvinTerm(diameter, dryDiameter) {
  const r = (dryDiameter + diameter) / 4;
  return (4 * CONSTANTS.sigma * CONSTANTS.M) / 
         (CONSTANTS.R * CONSTANTS.T * CONSTANTS.rho * r);
}

function calculateSoluteTerm(dryDiameter, composition) {
  const factor = COMPOSITION_FACTORS[composition] || COMPOSITION_FACTORS['NaCl'];
  if (!factor.soluble) return 0;
  
  const dryVolume = (Math.PI * Math.pow(dryDiameter, 3)) / 6;
  const dryMass = dryVolume * factor.density;
  const n_s = dryMass / factor.molarMass;
  const effectiveI = factor.i * factor.vanThoff;
  
  return (effectiveI * n_s * CONSTANTS.Mw) / 
         ((Math.PI * 4 / 3) * CONSTANTS.rho * Math.pow(dryDiameter / 2, 3));
}

function calculateSupersaturation(growthRatio, dryDiameter, composition) {
  const currentDiameter = dryDiameter * growthRatio;
  const kelvin = calculateKelvinTerm(currentDiameter, dryDiameter);
  const solute = calculateSoluteTerm(dryDiameter, composition) / Math.pow(growthRatio, 3);
  
  return Math.exp(kelvin - solute) - 1;
}

function findCriticalPoint(dryDiameter, composition) {
  let maxS = -Infinity;
  let criticalRatio = 1;
  
  for (let ratio = 1.0; ratio < 10; ratio += 0.05) {
    const s = calculateSupersaturation(ratio, dryDiameter, composition);
    if (s > maxS) {
      maxS = s;
      criticalRatio = ratio;
    }
  }
  
  return {
    criticalRatio: criticalRatio,
    criticalDiameter: dryDiameter * criticalRatio,
    criticalSupersaturation: maxS
  };
}

function calculateCriticalPointForSize(dryDiameter, composition) {
  const factor = COMPOSITION_FACTORS[composition] || COMPOSITION_FACTORS['NaCl'];
  if (!factor.soluble) {
    return {
      criticalDiameter: Infinity,
      criticalSupersaturation: Infinity
    };
  }
  
  const A = (4 * CONSTANTS.sigma * CONSTANTS.M) / 
            (CONSTANTS.R * CONSTANTS.T * CONSTANTS.rho);
  const dryVolume = (Math.PI * Math.pow(dryDiameter, 3)) / 6;
  const dryMass = dryVolume * factor.density;
  const n_s = dryMass / factor.molarMass;
  const effectiveI = factor.i * factor.vanThoff;
  const B = (effectiveI * n_s * CONSTANTS.Mw) / 
            ((4 * Math.PI / 3) * CONSTANTS.rho);
  
  const criticalD = Math.pow(3 * B / A, 1/3);
  const criticalS = Math.pow(4 * Math.pow(A, 3) / (27 * B), 1/2);
  
  return {
    criticalDiameter: criticalD,
    criticalSupersaturation: criticalS
  };
}

function getCriticalSupersaturation(composition) {
  const typicalDryDiameter = 0.1e-6;
  const cp = calculateCriticalPointForSize(typicalDryDiameter, composition);
  return cp.criticalSupersaturation;
}

function simulateActivation(particles, supersaturation, composition) {
  const factor = COMPOSITION_FACTORS[composition] || COMPOSITION_FACTORS['NaCl'];
  
  if (!factor.soluble || supersaturation <= 0) {
    return {
      criticalDiameter: Infinity,
      criticalSupersaturation: Infinity,
      activationFraction: 0,
      activatedCount: 0,
      totalCount: particles.length,
      particles: particles.map(p => ({
        ...p,
        isActivated: false,
        currentDiameter: p.diameter
      }))
    };
  }
  
  let activatedCount = 0;
  let totalCriticalS = 0;
  let validParticles = 0;
  
  const activatedParticles = particles.map(p => {
    const cp = calculateCriticalPointForSize(p.diameter, composition);
    totalCriticalS += cp.criticalSupersaturation;
    validParticles++;
    
    const isActivated = supersaturation >= cp.criticalSupersaturation;
    if (isActivated) activatedCount++;
    
    return {
      ...p,
      isActivated,
      currentDiameter: isActivated ? p.diameter * 5 : p.diameter
    };
  });
  
  const avgCriticalS = validParticles > 0 ? totalCriticalS / validParticles : 0;
  const avgCriticalD = validParticles > 0 ? 
    Math.pow(3 / Math.pow(avgCriticalS, 2), 1/3) * 1e-6 : Infinity;
  
  return {
    criticalDiameter: avgCriticalD * 1e6,
    criticalSupersaturation: avgCriticalS * 100,
    activationFraction: particles.length > 0 ? activatedCount / particles.length : 0,
    activatedCount,
    totalCount: particles.length,
    particles: activatedParticles
  };
}

function generateParticles(count, composition) {
  const particles = [];
  for (let i = 0; i < count; i++) {
    const diameter = (0.01 + Math.random() * 0.5) * 1e-6;
    particles.push({
      id: `particle-${i}`,
      x: Math.random() * 100,
      y: Math.random() * 100,
      diameter: diameter,
      composition,
      isActivated: false,
      currentDiameter: diameter
    });
  }
  return particles;
}

function generateDropletSpectrum(particles) {
  const bins = [
    { min: 0, max: 0.05, label: '0-0.05μm', count: 0, activated: 0 },
    { min: 0.05, max: 0.1, label: '0.05-0.1μm', count: 0, activated: 0 },
    { min: 0.1, max: 0.2, label: '0.1-0.2μm', count: 0, activated: 0 },
    { min: 0.2, max: 0.5, label: '0.2-0.5μm', count: 0, activated: 0 },
    { min: 0.5, max: 1.0, label: '0.5-1.0μm', count: 0, activated: 0 },
    { min: 1.0, max: 2.0, label: '1.0-2.0μm', count: 0, activated: 0 },
    { min: 2.0, max: Infinity, label: '>2.0μm', count: 0, activated: 0 }
  ];
  
  particles.forEach(p => {
    const diameterUm = p.diameter * 1e6;
    for (const bin of bins) {
      if (diameterUm >= bin.min && diameterUm < bin.max) {
        bin.count++;
        if (p.isActivated) bin.activated++;
        break;
      }
    }
  });
  
  return {
    bins: bins.map(b => ({
      label: b.label,
      count: b.count,
      activated: b.activated,
      fraction: b.count > 0 ? b.activated / b.count : 0
    })),
    totalParticles: particles.length,
    activatedParticles: particles.filter(p => p.isActivated).length,
    meanDiameter: particles.length > 0 
      ? (particles.reduce((sum, p) => sum + p.diameter, 0) / particles.length) * 1e6
      : 0
  };
}

const microphysics = require('./microphysics');

module.exports = {
  calculateSupersaturation,
  calculateCriticalPointForSize,
  getCriticalSupersaturation,
  simulateActivation,
  generateParticles,
  generateDropletSpectrum,
  COMPOSITION_FACTORS,
  microphysics
};
