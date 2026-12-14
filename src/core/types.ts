export type SignalType =
  | 'audio'
  | 'cv-pitch'
  | 'cv-mod'
  | 'gate'
  | 'trigger'
  | 'clock'
  | 'midi'
  | 'utility';

export type Polarity =
  | 'unipolar-positive'
  | 'unipolar-negative'
  | 'bipolar'
  | 'digital'
  | 'audio'
  | 'passive';

export type JackDirection = 'input' | 'output' | 'bidirectional';

export type ControlType =
  | 'knob'
  | 'attenuverter'
  | 'switch'
  | 'button'
  | 'jumper'
  | 'menu'
  | 'touchplate';

export interface JackSpec {
  id: string;
  label: string;
  direction: JackDirection;
  signalTypes: SignalType[];
  polarity?: Polarity;
  voltageRange?: string;
  normalledFrom?: string;
  group?: string;
  description: string;
}

export interface ControlSpec {
  id: string;
  label: string;
  type: ControlType;
  range?: string;
  options?: string[];
  defaultValue?: string;
  description: string;
}

export interface NormalizationSpec {
  sourceJack: string;
  targetJack: string;
  brokenBy: string;
  note: string;
}

export interface ModuleSpec {
  schemaVersion: 1;
  id: string;
  name: string;
  manufacturer: string;
  category: string;
  hp?: number;
  revision: number;
  lastReviewed: string;
  sources: string[];
  summary: string;
  roleInSystem: string;
  jacks: JackSpec[];
  controls: ControlSpec[];
  normalizations: NormalizationSpec[];
  practicalNotes: string[];
}

export interface RackInstance {
  instanceId: string;
  moduleId: string;
  alias: string;
  active: boolean;
  order: number;
  roleNote?: string;
}

export interface RackConfig {
  schemaVersion: 1;
  name: string;
  description: string;
  instances: RackInstance[];
}

export interface EndpointRef {
  instanceId: string;
  jackId: string;
}

export interface PatchConnection {
  id: string;
  from: EndpointRef;
  to: EndpointRef;
  signalTypeOverride?: SignalType;
  note?: string;
}

export interface PatchControlState {
  instanceId: string;
  controlId: string;
  value: string;
  note?: string;
}

export type AdvisorySeverity = 'info' | 'tip' | 'caution';

export interface AdvisoryMessage {
  id: string;
  severity: AdvisorySeverity;
  code: string;
  title: string;
  detail: string;
  connectionId?: string;
  instanceId?: string;
}

export interface OrderedConnection extends PatchConnection {
  stage: 'midi-clock' | 'pitch-gate' | 'modulation' | 'audio' | 'utility';
  inferredSignalType: SignalType;
  stepNumber: number;
  explanation: string;
}

export interface BrokenNormalizationNotice {
  instanceId: string;
  moduleAlias: string;
  sourceJack: string;
  targetJack: string;
  brokenByJack: string;
  note: string;
}

export interface VerificationResult {
  orderedConnections: OrderedConnection[];
  advisories: AdvisoryMessage[];
  brokenNormalizations: BrokenNormalizationNotice[];
  summaryCounts: {
    totalConnections: number;
    byStage: Record<OrderedConnection['stage'], number>;
    cautions: number;
    tips: number;
  };
}

export interface PatchExplanation {
  overview: string;
  audioFlow: string[];
  pitchAndGateFlow: string[];
  modulationFlow: string[];
  controlNotes: string[];
  learningHighlights: string[];
}

export interface PatchDocument {
  schemaVersion: 1;
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  goal: string;
  personalNotes: string;
  activeInstanceIds: string[];
  connections: PatchConnection[];
  controlStates: PatchControlState[];
}

export interface AnalyzedPatch extends PatchDocument {
  verification: VerificationResult;
  explanation: PatchExplanation;
}
