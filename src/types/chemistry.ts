export type ExperimentId =
  | 'neutralization'
  | 'metal_acid'
  | 'precipitation'
  | 'combustion'
  | 'haber_bosch'
  | 'catalytic_decomposition'
  | 'custom_sandbox';

export interface MoleculeSpecies {
  id: string;
  name: string;
  formula: string;
  color: string;
  radius: number; // in angstroms / relative visual unit
  atoms: { symbol: string; offset: [number, number, number]; color: string; size: number }[];
  bonds: [number, number][]; // pairs of atom indices
  charge?: number;
  mass: number;
}

export interface ParticleState {
  id: string;
  speciesId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  active: boolean;
  spawnTime: number;
  reactionFlash?: number; // timestamp of recent reaction
}

export interface ReactionDefinition {
  id: ExperimentId;
  name: string;
  category: '산·염기 중화' | '기체 발생 / 산화·환원' | '침전 생성' | '연소 반응' | '화학 평형' | '촉매 분해' | '자유 탐구';
  equation: string;
  wordEquation: string;
  reactants: { speciesId: string; count: number; name: string }[];
  products: { speciesId: string; count: number; name: string }[];
  catalystSpeciesId?: string;
  catalystName?: string;
  activationEnergyStandard: number; // kJ/mol, e.g. 75
  activationEnergyCatalyst: number; // kJ/mol, e.g. 25
  deltaH: number; // negative for exothermic, positive for endothermic (kJ/mol)
  initialTemperature: number; // °C
  initialConcentration: number; // M
  initialPressure: number; // atm
  reagentsToAddTitle?: string;
  dropperReagent?: {
    name: string;
    formula: string;
    speciesId: string;
    color: string;
    description: string;
  };
  macroDescription: {
    colorStart: string; // e.g. #ef4444 (acid red BTB)
    colorMid?: string; // e.g. #22c55e (neutral green)
    colorEnd: string; // e.g. #3b82f6 (alkaline blue)
    hasBubbles: boolean;
    bubbleType?: 'H2' | 'O2' | 'CO2' | 'None';
    hasPrecipitate: boolean;
    precipitateName?: string;
    precipitateColor?: string;
    indicatorName?: string;
    syringeType?: 'gas_syringe' | 'balloon' | 'none';
  };
  theorySummary: {
    keyConcept: string;
    microExplanation: string;
    macroExplanation: string;
    equationDetail: string;
  };
}

export interface SimulationMetrics {
  temperature: number; // °C
  concentration: number; // M
  pressure: number; // atm
  catalystActive: boolean;
  stirrerSpeed: number; // 0 to 100
  reactionProgress: number; // 0 to 1 (0% to 100%)
  reactionRate: number; // rate of effective collision
  totalCollisions: number;
  effectiveCollisions: number;
  currentPh: number; // 0 to 14
  volumeMl: number; // beaker volume
  precipitateMassG: number;
  gasVolumeMl: number;
  dropsAdded: number;
  maxDrops: number;
  isCompleted: boolean;
  timeElapsedSeconds: number;
}

export interface Quest {
  id: string;
  title: string;
  experimentId: ExperimentId;
  description: string;
  targetObjective: string;
  badge: string;
  points: number;
  checkCompletion: (metrics: SimulationMetrics, experimentId: ExperimentId) => boolean;
  hint: string;
}

export interface ChemicalElementInfo {
  symbol: string;
  name: string;
  atomicNumber: number;
  category: 'nonmetal' | 'alkali' | 'alkaline_earth' | 'transition' | 'halogen' | 'noble_gas';
  molarMass: number;
  color: string;
  commonIon?: string;
}
