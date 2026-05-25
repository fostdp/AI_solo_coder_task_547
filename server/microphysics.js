const { COMPOSITION_FACTORS } = require('./kohlerTheory');

const CONSTANTS = {
  sigma: 0.072,
  M: 0.018015,
  R: 8.314,
  T: 293.15,
  rho: 1000,
  Mw: 0.018015
};

const LOG_BIN_CONFIG = {
  numBins: 30,
  minDiameter: 0.001e-6,
  maxDiameter: 100e-6,
  modes: {
    aitken: { name: '爱根核模态', min: 0.001e-6, max: 0.1e-6 },
    accumulation: { name: '积聚模态', min: 0.1e-6, max: 2.5e-6 },
    coarse: { name: '粗模态', min: 2.5e-6, max: 100e-6 }
  }
};

function createLogBins() {
  const bins = [];
  const logMin = Math.log10(LOG_BIN_CONFIG.minDiameter);
  const logMax = Math.log10(LOG_BIN_CONFIG.maxDiameter);
  const dLog = (logMax - logMin) / LOG_BIN_CONFIG.numBins;

  for (let i = 0; i < LOG_BIN_CONFIG.numBins; i++) {
    const binLogMin = logMin + i * dLog;
    const binLogMax = logMin + (i + 1) * dLog;
    const binMin = Math.pow(10, binLogMin);
    const binMax = Math.pow(10, binLogMax);
    const binMid = Math.pow(10, (binLogMin + binLogMax) / 2);

    let mode = 'unknown';
    if (binMid <= LOG_BIN_CONFIG.modes.aitken.max) {
      mode = 'aitken';
    } else if (binMid <= LOG_BIN_CONFIG.modes.accumulation.max) {
      mode = 'accumulation';
    } else {
      mode = 'coarse';
    }

    bins.push({
      index: i,
      binMin: binMin,
      binMax: binMax,
      binMid: binMid,
      binWidth: binMax - binMin,
      logMin: binLogMin,
      logMax: binLogMax,
      mode: mode,
      modeName: LOG_BIN_CONFIG.modes[mode]?.name || mode,
      numberConcentration: 0,
      activatedNumber: 0,
      activationRatio: 0
    });
  }
  return bins;
}

function createParticleSizeDistribution() {
  return {
    bins: createLogBins(),
    composition: 'NaCl',
    totalNumberConcentration: 0,
    isLogarithmic: true,
    modeSummary: {
      aitken: { numberConcentration: 0, activatedNumber: 0 },
      accumulation: { numberConcentration: 0, activatedNumber: 0 },
      coarse: { numberConcentration: 0, activatedNumber: 0 }
    }
  };
}

function findLogBinIndex(distribution, diameter) {
  for (let i = 0; i < distribution.bins.length; i++) {
    const bin = distribution.bins[i];
    if (diameter >= bin.binMin && diameter < bin.binMax) {
      return i;
    }
  }
  if (diameter < distribution.bins[0].binMin) return 0;
  return distribution.bins.length - 1;
}

function addParticleToBin(distribution, diameter, numberConcentration = 1) {
  const binIndex = findLogBinIndex(distribution, diameter);
  const bin = distribution.bins[binIndex];
  bin.numberConcentration += numberConcentration;
  distribution.totalNumberConcentration += numberConcentration;

  if (bin.mode && distribution.modeSummary[bin.mode]) {
    distribution.modeSummary[bin.mode].numberConcentration += numberConcentration;
  }
  return distribution;
}

function addSizeBin(distribution, diameter, numberConcentration, width = null) {
  return addParticleToBin(distribution, diameter, numberConcentration);
}

function addLogNormalDistribution(distribution, medianDiameter, sigma, totalNumber, numBins = 100) {
  const minD = medianDiameter / Math.pow(sigma, 3);
  const maxD = medianDiameter * Math.pow(sigma, 3);
  const logMin = Math.log10(minD);
  const logMax = Math.log10(maxD);
  const dLog = (logMax - logMin) / numBins;

  for (let i = 0; i < numBins; i++) {
    const logD = logMin + (i + 0.5) * dLog;
    const diameter = Math.pow(10, logD);
    const lnD = Math.log(diameter);
    const lnMed = Math.log(medianDiameter);
    const lnSigma = Math.log(sigma);
    
    const dLogDiameter = Math.log(10) * diameter * dLog;
    const numConcentration = (totalNumber / (Math.sqrt(2 * Math.PI) * lnSigma * diameter)) *
                             Math.exp(-0.5 * Math.pow((lnD - lnMed) / lnSigma, 2)) * dLogDiameter;

    if (numConcentration > 0.01) {
      addParticleToBin(distribution, diameter, numConcentration);
    }
  }
  return distribution;
}

function calculateCriticalSupersaturation(dryDiameter, composition) {
  const factor = COMPOSITION_FACTORS[composition] || COMPOSITION_FACTORS['NaCl'];
  if (!factor.soluble) {
    return Infinity;
  }

  const A = (4 * CONSTANTS.sigma * CONSTANTS.M) / 
            (CONSTANTS.R * CONSTANTS.T * CONSTANTS.rho);
  const dryVolume = (Math.PI * Math.pow(dryDiameter, 3)) / 6;
  const dryMass = dryVolume * factor.density;
  const n_s = dryMass / factor.molarMass;
  const effectiveI = factor.i * factor.vanThoff;
  const B = (effectiveI * n_s * CONSTANTS.Mw) / 
            ((4 * Math.PI / 3) * CONSTANTS.rho);

  return Math.pow(4 * Math.pow(A, 3) / (27 * B), 1/2);
}

function calculateActivation(distribution, supersaturation) {
  const result = {
    totalActivatedNumber: 0,
    totalActivatedFraction: 0,
    bins: [],
    modeSummary: {
      aitken: { numberConcentration: 0, activatedNumber: 0, activationFraction: 0 },
      accumulation: { numberConcentration: 0, activatedNumber: 0, activationFraction: 0 },
      coarse: { numberConcentration: 0, activatedNumber: 0, activationFraction: 0 }
    }
  };

  distribution.bins.forEach(bin => {
    const binMid = bin.binMid || bin.diameter;
    const criticalS = calculateCriticalSupersaturation(binMid, distribution.composition);
    const isActivated = supersaturation >= criticalS;
    const activatedNumber = isActivated ? bin.numberConcentration : 0;
    const activationRatio = bin.numberConcentration > 0 
      ? activatedNumber / bin.numberConcentration 
      : 0;

    result.totalActivatedNumber += activatedNumber;
    
    const binResult = {
      index: bin.index,
      binMin: bin.binMin,
      binMax: bin.binMax,
      binMid: binMid,
      mode: bin.mode,
      modeName: bin.modeName,
      numberConcentration: bin.numberConcentration,
      criticalSupersaturation: criticalS,
      activatedNumber: activatedNumber,
      activationRatio: activationRatio,
      isActivated: isActivated
    };
    result.bins.push(binResult);

    if (bin.mode && result.modeSummary[bin.mode]) {
      result.modeSummary[bin.mode].numberConcentration += bin.numberConcentration;
      result.modeSummary[bin.mode].activatedNumber += activatedNumber;
    }
  });

  result.totalActivatedFraction = distribution.totalNumberConcentration > 0 
    ? result.totalActivatedNumber / distribution.totalNumberConcentration 
    : 0;

  Object.keys(result.modeSummary).forEach(mode => {
    const summary = result.modeSummary[mode];
    summary.activationFraction = summary.numberConcentration > 0 
      ? summary.activatedNumber / summary.numberConcentration 
      : 0;
  });

  return result;
}

function calculateActivationSpectrum(distribution, supersaturationArray) {
  return supersaturationArray.map(s => {
    const activation = calculateActivation(distribution, s);
    return {
      supersaturation: s,
      activatedNumber: activation.totalActivatedNumber,
      activatedFraction: activation.totalActivatedFraction,
      bins: activation.bins
    };
  });
}

function getActivationThreshold(distribution, targetFraction = 0.5) {
  const sortedBins = [...distribution.bins].sort((a, b) => a.diameter - b.diameter);
  let cumulativeNumber = 0;
  
  for (const bin of sortedBins) {
    cumulativeNumber += bin.numberConcentration;
    if (cumulativeNumber / distribution.totalNumberConcentration >= targetFraction) {
      return {
        diameter: bin.diameter,
        criticalSupersaturation: calculateCriticalSupersaturation(bin.diameter, distribution.composition),
        cumulativeFraction: cumulativeNumber / distribution.totalNumberConcentration
      };
    }
  }
  
  return {
    diameter: sortedBins[sortedBins.length - 1].diameter,
    criticalSupersaturation: calculateCriticalSupersaturation(
      sortedBins[sortedBins.length - 1].diameter, 
      distribution.composition
    ),
    cumulativeFraction: 1.0
  };
}

function activationMicrophysicsModule(supersaturation, particleSizeDistribution) {
  const activation = calculateActivation(particleSizeDistribution, supersaturation);
  
  const threshold50 = getActivationThreshold(particleSizeDistribution, 0.5);
  const threshold90 = getActivationThreshold(particleSizeDistribution, 0.9);

  const factor = COMPOSITION_FACTORS[particleSizeDistribution.composition];
  const isInsoluble = factor && !factor.soluble;

  return {
    timestamp: Date.now(),
    supersaturation: supersaturation,
    composition: particleSizeDistribution.composition,
    isInsoluble: isInsoluble || false,
    isLogarithmic: particleSizeDistribution.isLogarithmic || false,
    
    totalNumberConcentration: particleSizeDistribution.totalNumberConcentration,
    activatedNumberConcentration: activation.totalActivatedNumber,
    activationFraction: activation.totalActivatedFraction,
    
    criticalDiameter50: isInsoluble ? Infinity : threshold50.diameter * 1e6,
    criticalSupersaturation50: isInsoluble ? Infinity : threshold50.criticalSupersaturation * 100,
    criticalDiameter90: isInsoluble ? Infinity : threshold90.diameter * 1e6,
    criticalSupersaturation90: isInsoluble ? Infinity : threshold90.criticalSupersaturation * 100,
    
    modeSummary: activation.modeSummary,
    
    binDetails: activation.bins.map(b => ({
      index: b.index,
      binMinUm: b.binMin ? b.binMin * 1e6 : undefined,
      binMaxUm: b.binMax ? b.binMax * 1e6 : undefined,
      binMidUm: b.binMid ? b.binMid * 1e6 : undefined,
      mode: b.mode,
      modeName: b.modeName,
      numberConcentration: b.numberConcentration,
      criticalSupersaturationPercent: isInsoluble ? Infinity : b.criticalSupersaturation * 100,
      activatedNumber: b.activatedNumber,
      activationRatio: b.activationRatio,
      isActivated: b.isActivated
    }))
  };
}

module.exports = {
  LOG_BIN_CONFIG,
  createLogBins,
  createParticleSizeDistribution,
  findLogBinIndex,
  addParticleToBin,
  addSizeBin,
  addLogNormalDistribution,
  calculateCriticalSupersaturation,
  calculateActivation,
  calculateActivationSpectrum,
  getActivationThreshold,
  activationMicrophysicsModule
};
