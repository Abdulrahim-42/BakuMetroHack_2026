/**
 * BAKU METRO DIGITAL TWIN - OMEGA ARCHITECTURE ENGINE
 * Hyper-Advanced Crowd Dynamics & Regenerative Braking Physics
 */

export const PHYSICS_CONSTANTS = {
  TRAIN_MASS: 235000, // kg (81-765 series)
  V_MAX: 16.67,       // m/s
  REGEN_EFFICIENCY: 0.8,
  SYNC_THRESHOLD_SECONDS: 20,
  PM_STABLE_RANGE: [1.3, 1.6],
  ESC_DELAY: {
    deep: 90,    // seconds for deep stations (Icherisheher, etc.)
    shallow: 30  // seconds for shallow stations
  }
};

// Sector Mapping for Electrical Substation Groups
export const ELECTRICAL_SECTORS = [
  { id: "sector_1", stations: ["icherisheher", "sahil", "28_may"] },
  { id: "sector_2", stations: ["genclik", "narimanov", "ulduz"] },
  { id: "sector_3", stations: ["koroglu", "qara_qarayev", "neftciler"] },
  { id: "sector_4", stations: ["xalqlar_dostlugu", "ehmedli", "hezi_aslanov"] },
  { id: "sector_5", stations: ["dernegul", "azadliq_prospekti", "nesimi"] },
  { id: "sector_6", stations: ["memar_ecemi", "20_yanvar", "insaatcilar"] },
  { id: "sector_7", stations: ["elmler_akademiyasi", "nizami"] }
];

export class MetroPhysicsEngine {
  constructor(stations = []) {
    this.stations = {};
    stations.forEach(id => {
      this.stations[id] = {
        population: 0,
        turnstileBuffer: [], // Queue for inflow delay
        uniqueMacs: 0,
        pm: 1.45,
        isCritical: false,
        lastOutflow: 0,
        energyState: 'idling', // idling, braking, accelerating
        energyBuffer: 0
      };
    });
    this.totalRegenSaved = 0;
    this.totalGridDrawn = 0;
  }

  update(tickRateSeconds, snapshotData, trainPositions) {
    const events = [];

    Object.keys(this.stations).forEach(id => {
      const s = this.stations[id];
      const data = snapshotData[id] || {};
      const capacity = data.platform_capacity || 2000;

      // 1.1 Inflow with Escalator Delay
      const currentTurnstile = data.entries || 0;
      s.turnstileBuffer.push({ t: Date.now(), val: currentTurnstile });
      
      const delay = (id === 'icherisheher' || id === '28_may') ? PHYSICS_CONSTANTS.ESC_DELAY.deep : PHYSICS_CONSTANTS.ESC_DELAY.shallow;
      const delayedEntries = s.turnstileBuffer.find(b => b.t <= Date.now() - delay * 1000)?.val || 0;

      // 1.2 Kalman Filter / WiFi PM Logic
      // Mocking MAC randomization behavior
      const mockUniqueMacs = Math.max(1, delayedEntries / (1.2 + Math.random() * 0.4));
      s.pm = delayedEntries / mockUniqueMacs;

      let estimatedInflow = 0;
      if (s.pm > 2.5) {
        // WiFi Anomaly - rely on Turnstiles
        estimatedInflow = delayedEntries * 0.9;
        s.isCritical = true;
      } else {
        estimatedInflow = (0.7 * delayedEntries) + (0.3 * (mockUniqueMacs * s.pm));
        s.isCritical = false;
      }

      // 1.3 Flow Conservation
      // Outflow is triggered by trains (simplified for engine)
      const isTrainDeparting = trainPositions.some(t => t.stationId === id && t.state === 'departing');
      let outflow = 0;
      if (isTrainDeparting) {
        outflow = Math.min(s.population, 200); // Max 200 people per train departure
        s.lastOutflow = outflow;
      }

      s.population = Math.max(0, s.population + estimatedInflow * tickRateSeconds - outflow);
      
      // Override Logic
      if (s.population > 0.85 * capacity) {
        events.push({ type: 'CRITICAL_DENSITY_OVERRIDE', stationId: id });
      }
    });

    // 2.0 Kinetic Energy Sync
    this.processEnergySync(trainPositions, events);

    return {
      stations: this.stations,
      totalRegenSaved: this.totalRegenSaved,
      totalGridDrawn: this.totalGridDrawn,
      events
    };
  }

  processEnergySync(trainPositions, events) {
    // Sector-based energy transfer
    ELECTRICAL_SECTORS.forEach(sector => {
      const brakingTrain = trainPositions.find(t => sector.stations.includes(t.stationId) && t.state === 'braking');
      const acceleratingTrain = trainPositions.find(t => sector.stations.includes(t.stationId) && t.state === 'accelerating');

      if (brakingTrain && acceleratingTrain) {
        const energyAvailable = (0.5 * PHYSICS_CONSTANTS.TRAIN_MASS * (PHYSICS_CONSTANTS.V_MAX ** 2)) * PHYSICS_CONSTANTS.REGEN_EFFICIENCY;
        this.totalRegenSaved += energyAvailable / 1000000; // Convert to MJ -> MW-s equivalent
        
        events.push({
          type: 'SYNC_EVENT',
          from: brakingTrain.stationId,
          to: acceleratingTrain.stationId,
          energy: energyAvailable
        });
      }
    });
  }
}
