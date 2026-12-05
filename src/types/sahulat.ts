export type PakistaniCity =
  | 'Lahore'
  | 'Karachi'
  | 'Islamabad'
  | 'Rawalpindi'
  | 'Faisalabad'
  | 'Multan'
  | 'Peshawar'
  | 'Quetta';

export type DiscoProvider =
  | 'LESCO'
  | 'K-Electric'
  | 'IESCO'
  | 'MEPCO'
  | 'FESCO'
  | 'GEPCO'
  | 'PESCO'
  | 'HESCO'
  | 'QESCO';

export type AppView = 'agent' | 'bills' | 'civic' | 'saved';

export interface BillSlabLine {
  label: string;
  units: number;
  ratePkr: number;
  amountPkr: number;
}

export interface ElectricityBillResult {
  kind: 'bill_analysis';
  title: string;
  disco: string;
  units: number;
  isProtected: boolean;
  isFiler: boolean;
  slabs: BillSlabLine[];
  baseEnergyCost: number;
  fcSurcharge: number;
  fixedCharges: number;
  electricityDuty: number;
  ptvFee: number;
  gstAmount: number;
  incomeTax: number;
  totalBillPkr: number;
  effectiveRatePerUnit: number;
  thresholdAlert: string;
  potentialSavingsPkr: number;
  potentialTargetUnits: number | null;
  dailyUnitAllowance: number;
}

export interface SolarBackupResult {
  kind: 'solar_plan';
  title: string;
  city: string;
  peakLoadWatts: number;
  dailyLoadKwh: number;
  recommendedInverterKw: number;
  panelCount585W: number;
  solarCapacityKw: number;
  batteryBankSpec: string;
  estimatedCostRangePkr: string;
  monthlyGenerationKwh: number;
  estimatedMonthlySavingsPkr: number;
  estimatedPaybackYears: number;
  notes: string[];
}

export interface CivicStepItem {
  id: string;
  stepNumber: number;
  task: string;
  detail: string;
  completed: boolean;
}

export interface CivicChecklistResult {
  kind: 'civic_checklist';
  title: string;
  authority: string;
  city: string;
  officialPortal: string;
  feeSummaryPkr: string;
  processingTime: string;
  requiredDocuments: string[];
  steps: CivicStepItem[];
}

export interface FormalLetterResult {
  kind: 'formal_letter';
  title: string;
  recipient: string;
  department: string;
  language: 'English' | 'Urdu' | 'Roman Urdu';
  subject: string;
  body: string;
  submissionChannel: string;
}

export interface BudgetAllocationLine {
  category: string;
  amountPkr: number;
  sharePercent: number;
  note: string;
}

export interface HouseholdBudgetResult {
  kind: 'budget_plan';
  title: string;
  city: string;
  householdSize: number;
  monthlyIncomePkr: number;
  totalPlannedPkr: number;
  surplusOrDeficitPkr: number;
  allocations: BudgetAllocationLine[];
  recommendations: string[];
}

export type AgentArtifact =
  | ElectricityBillResult
  | SolarBackupResult
  | CivicChecklistResult
  | FormalLetterResult
  | HouseholdBudgetResult;

export interface ToolTrace {
  id: string;
  name: string;
  summary: string;
  status: 'done' | 'running';
  args?: Record<string, unknown>;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  attachmentName?: string;
  toolTraces?: ToolTrace[];
  artifacts?: AgentArtifact[];
  sources?: GroundingSource[];
  isStreaming?: boolean;
  statusText?: string;
  error?: boolean;
}

export interface SavedCase {
  id: string;
  savedAt: string;
  city: PakistaniCity;
  artifact: AgentArtifact;
}
