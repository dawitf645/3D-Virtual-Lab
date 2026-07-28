export type Language = 'en' | 'am' | 'om';

export type SubjectCategory = 'physics' | 'chemistry' | 'biology';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  role: 'student' | 'teacher' | 'researcher';
  completedLabsCount: number;
}

export interface Experiment {
  id: string;
  category: SubjectCategory;
  titleKey: string;
  descriptionKey: string;
  iconName: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  featured?: boolean;
}

export interface DataPoint {
  id: string;
  timestamp: string;
  variableName: string;
  value: number;
  unit: string;
}

export interface SavedLabSession {
  id: string;
  experimentId: string;
  experimentTitle: string;
  date: string;
  notes: string;
  snapshots: string[];
  dataPoints: DataPoint[];
}

export interface QuizQuestion {
  id: string;
  question: Record<Language, string>;
  options: Record<Language, string[]>;
  correctAnswerIndex: number;
  explanation: Record<Language, string>;
}

// Physics Parameters
export interface CircuitParams {
  voltage: number; // Volts (0.5 to 24)
  resistance: number; // Ohms (1 to 200)
  switchClosed: boolean;
  wireColor: string;
}

export interface PendulumParams {
  length: number; // meters (0.5 to 5.0)
  mass: number; // kg (0.1 to 10)
  gravity: number; // m/s² (9.81 Earth, 1.62 Moon, 3.72 Mars, 24.79 Jupiter)
  angle: number; // degrees (5 to 60)
  isSimulating: boolean;
}

export interface OpticsParams {
  incidenceAngle: number; // degrees (0 to 85)
  refractiveIndex: number; // glass: 1.5, water: 1.33, diamond: 2.42
  laserColor: string;
  showNormals: boolean;
}

// Chemistry Parameters
export interface TitrationParams {
  baseAddedMl: number; // mL NaOH added (0 to 50)
  acidConcentration: number; // Molarity of HCl (0.05 to 1.0)
  baseConcentration: number; // Molarity of NaOH (0.1)
  indicator: 'phenolphthalein' | 'bromothymol' | 'universal';
  stirrerSpeed: number; // 0 to 100%
  dropRate: number; // drops per sec
  isTitrating: boolean;
}

export interface MoleculeParams {
  moleculeId: 'h2o' | 'ch4' | 'caffeine' | 'co2' | 'ethanol' | 'aspirin';
  displayMode: 'ballAndStick' | 'spaceFilling' | 'wireframe';
  explodeFactor: number; // 0 to 1
  rotationSpeed: number;
  selectedAtomId?: string;
}

export interface ThermalParams {
  reactionType: 'exothermic' | 'endothermic';
  reactantAmount: number; // grams
  catalystAdded: boolean;
  initialTemp: number; // Celsius
  currentTemp: number;
  isReacting: boolean;
}

// Biology Parameters
export interface CellParams {
  cellType: 'animal' | 'plant';
  explodeDistance: number; // 0 to 100
  selectedOrganelle?: string;
  showLabels: boolean;
  cutawayMode: boolean;
}

export interface HeartParams {
  bpm: number; // 40 to 180
  crossSection: boolean;
  bloodFlowVisible: boolean;
  isBeating: boolean;
  viewSection: 'all' | 'atrium' | 'ventricles' | 'valves';
}

export interface DNAParams {
  unzipProgress: number; // 0 to 100%
  basePairCount: number; // 10 to 30
  rotationSpeed: number;
  highlightBasePair?: 'AT' | 'GC';
}
