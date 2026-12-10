export type SeatKey =
  | "scale"
  | "demand"
  | "economics"
  | "brand"
  | "distribution"
  | "org"
  | "capital"
  | "speed"
  | "bootstrap"
  | "contrarian";

export type CouncilMode = "full" | "quick";

export type DecisionCategory =
  | "pricing"
  | "distribution_gt"
  | "quick_commerce"
  | "fundraising"
  | "succession_org"
  | "brand_marketing"
  | "expansion_product"
  | "gtm_launch"
  | "open_question";

export type StanceLabel =
  | "Strong Yes"
  | "Yes"
  | "Conditional Yes"
  | "No"
  | "Strong No";

export type RuinRisk = "none" | "possible" | "likely";
export type DoorType = "one-way" | "two-way";
export type VoteChoice = "Endorse" | "Endorse with Amendment" | "Dissent";

export type VerdictBand =
  | "GO"
  | "GO WITH CONDITIONS"
  | "RESHAPE"
  | "WAIT"
  | "DO NOT PROCEED";

export type ProviderId =
  | "auto"
  | "local_analytical"
  | "gemini"
  | "openai"
  | "anthropic"
  | "openrouter"
  | "ollama";

export interface ProviderConfig {
  provider: ProviderId;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export interface AdvisorSeat {
  key: SeatKey;
  name: string;
  shortName: string;
  initials: string;
  title: string;
  pillar: string;
  dimension: string;
  coreQuestion: string;
  signatureFrameworks: string[];
  accentColor: string;
  softBg: string;
  voiceStyle: string;
  portraitVariant: {
    skinTone: string;
    hairColor: string;
    jacketColor: string;
    tieOrAccent: string;
    glasses: "none" | "round" | "rectangular" | "rimless";
    hairStyle: "parted" | "bun" | "short-fade" | "bob" | "swept" | "silver-crop" | "wavy";
    beard: "none" | "stubble" | "trimmed" | "mustache";
  };
}

export interface DecisionOption {
  id: "A" | "B" | "C" | "D";
  label: string;
  isBaselineHold?: boolean;
  riskProfile: "aggressive" | "staged" | "conservative";
}

export interface ParsedFinancials {
  monthlyRevenueLakhs: number | null;
  grossMarginPct: number | null;
  cashInBankLakhs: number | null;
  monthlyBurnLakhs: number | null;
  runwayMonths: number | null;
  creditDays: number | null;
  tradeMarginPct: number | null;
  repeatRatePct: number | null;
  teamSize: number | null;
  raiseAmountLakhs: number | null;
  valuationLakhs: number | null;
  impliedDilutionPct: number | null;
  workingCapitalLockupLakhs: number | null;
  monthlyGrossProfitLakhs: number | null;
  storeCountTarget: number | null;
  hasFamilyInvolvement: boolean;
  channels: string[];
  founderLean: string | null;
}

export interface SeatWeight {
  seat: SeatKey;
  weight: 1 | 2 | 3;
  reason: string;
}

export interface CouncilSetup {
  title: string;
  decision: string;
  category: DecisionCategory;
  brief: string;
  options: DecisionOption[];
  financials: ParsedFinancials;
  assumptions: string[];
  questions: string[];
  disclaimer: string;
  weights: Record<SeatKey, SeatWeight>;
  activeSeats: SeatKey[];
  mode: CouncilMode;
  engineMode: "LIVE_LLM" | "ANALYTICAL_ENGINE";
  providerLabel: string;
}

export interface Round1Card {
  round: 1;
  seat: SeatKey;
  stance: StanceLabel;
  recommendedOptionId: DecisionOption["id"];
  optionScores: Record<string, number>;
  pillarScore: number;
  confidence: number; // 1..5
  ruinRisk: RuinRisk;
  door: DoorType;
  call: string;
  framework: string;
  reasoning: string[];
  topRisk: string;
  changeMyMind: string;
  thisWeekAction: string;
  founderQuestion: string;
  rawText?: string;
}

export interface CruxSide {
  position: string;
  seats: SeatKey[];
}

export interface CruxItem {
  id: string;
  question: string;
  dimension: string;
  sides: CruxSide[];
}

export interface CruxSynthesis {
  cruxes: CruxItem[];
  unanimousTriggered: boolean;
  note: string;
  pressure: Partial<Record<SeatKey, string>>;
}

export interface Round2Card {
  round: 2;
  seat: SeatKey;
  disagreeWith: SeatKey;
  disagreeSummary: string;
  rebuttal: string;
  concedeTo: SeatKey | null;
  concession: string;
  cruxResponses: string[];
  stance: StanceLabel;
  recommendedOptionId: DecisionOption["id"];
  optionScores: Record<string, number>;
  pillarScore: number;
  confidence: number; // 1..5
  ruinRisk: RuinRisk;
  moved: boolean;
  moveSummary: string;
  scoreDelta: number;
  conditionsForYes: string[];
}

export interface DraftResolution {
  recommendedOptionId: DecisionOption["id"];
  provisionalBand: VerdictBand;
  recommendation: string;
  conditions: string[];
  nextSteps: Array<{ when: string; action: string; ownerPillar: SeatKey }>;
  cheapestTest: string;
  killCriteria: string;
}

export interface Round3Card {
  round: 3;
  seat: SeatKey;
  vote: VoteChoice;
  optionScores: Record<string, number>;
  finalResolutionScore: number; // 0..10 support for draft
  finalPillarScore: number; // 0..10
  ruinRisk: RuinRisk;
  amendmentOrDissent: string;
  oneLineForFounder: string;
}

export interface OptionScoreSummary {
  optionId: DecisionOption["id"];
  label: string;
  score: number;
  formula: string;
  minScore: number;
  maxScore: number;
  spread: number;
}

export interface OverrideNotice {
  code: "RUIN_RISK_VETO" | "ONE_WAY_DOOR_SPREAD" | "HOLD_WINNER" | "UNANIMITY_CHALLENGE";
  title: string;
  detail: string;
  triggeredBy: SeatKey[];
}

export interface PillarRemediation {
  seat: SeatKey;
  pillar: string;
  score: number;
  requiredFix: string;
}

export interface VerdictPayload {
  band: VerdictBand;
  baseBand: VerdictBand;
  recommendedOptionId: DecisionOption["id"];
  recommendedOptionLabel: string;
  call: string;
  overrides: OverrideNotice[];
  optionScores: OptionScoreSummary[];
  spread: number;
  councilConfidence: number; // 1..10
  resolutionSupport: number | null; // 0..10
  convergenceDelta: number; // round1Spread - finalSpread (positive = converged)
  votes: { endorse: number; amend: number; dissent: number };
  carryingArguments: Array<{ point: string; seat: SeatKey; framework: string }>;
  faultLineResolutions: Array<{ crux: string; resolution: string }>;
  minorityDissent: {
    seat: SeatKey;
    quote: string;
    whatWouldHaveToBeTrue: string;
  };
  pillarScorecard: Array<{
    seat: SeatKey;
    pillar: string;
    dimension: string;
    weight: number;
    score: number;
    ruinRisk: RuinRisk;
    needsFix: boolean;
  }>;
  remediations: PillarRemediation[];
  conditions: string[];
  nextSteps: Array<{ when: string; action: string; ownerPillar: SeatKey }>;
  cheapestTest: string;
  killCriteria: string;
  revisitTrigger: string;
  disclaimer: string;
  contrarian?: ContrarianChallenge;
  roundScoreHistory: Array<{
    round: 1 | 2 | 3;
    recommendedScore: number;
    spread: number;
    scoresByOption: Record<string, number>;
  }>;
}

export interface TraceSpan {
  id: string;
  stage:
    | "chair_intake"
    | "round_1_openings"
    | "chair_cruxes"
    | "round_2_debate"
    | "chair_draft"
    | "round_3_vote"
    | "chair_verdict";
  label: string;
  startMs: number;
  durationMs: number;
  engineMode: "LIVE_LLM" | "ANALYTICAL_ENGINE" | "DETERMINISTIC_CODE";
  status: "ok" | "fallback" | "override_triggered";
  summary: string;
  tokensEstimated: number;
  metadata?: Record<string, unknown>;
}

export type CouncilEvent =
  | { type: "trace_start"; traceId: string; sessionId: string; startedAt: string }
  | { type: "phase"; phase: string; label: string; t: number }
  | { type: "setup"; setup: CouncilSetup; t: number }
  | { type: "round_start"; round: 1 | 2 | 3; t: number }
  | { type: "seat_start"; round: 1 | 2 | 3; seat: SeatKey; t: number }
  | {
      type: "seat_done";
      round: 1 | 2 | 3;
      seat: SeatKey;
      card: Round1Card | Round2Card | Round3Card;
      t: number;
    }
  | {
      type: "round_done";
      round: 1 | 2 | 3;
      scores: OptionScoreSummary[];
      t: number;
    }
  | { type: "cruxes"; cruxes: CruxSynthesis; t: number }
  | { type: "challenge"; challenge: ContrarianChallenge; t: number }
  | { type: "draft"; draft: DraftResolution; t: number }
  | { type: "verdict"; verdict: VerdictPayload; t: number }
  | { type: "trace_complete"; traceId: string; spans: TraceSpan[]; totalDurationMs: number; t: number }
  | { type: "error"; message: string; t: number }
  | { type: "done"; t: number };

export interface ContrarianChallenge {
  round: 1 | 2 | 3;
  leadingOptionId: DecisionOption["id"];
  attacks: Array<{ target: SeatKey; weakestAssumption: string; challenge: string }>;
  strongestObjection: string;
  wouldProveRoomWrong: string;
}

export interface CouncilSession {
  id: string;
  traceId: string;
  createdAt: string;
  prompt: string;
  setup: CouncilSetup;
  round1: Partial<Record<SeatKey, Round1Card>>;
  cruxes: CruxSynthesis | null;
  round2: Partial<Record<SeatKey, Round2Card>>;
  draft: DraftResolution | null;
  round3: Partial<Record<SeatKey, Round3Card>>;
  verdict: VerdictPayload | null;
  challenges?: ContrarianChallenge[];
  spans: TraceSpan[];
  totalDurationMs: number;
}

export interface ConsultResponse {
  seat: SeatKey;
  advisorName: string;
  pillar: string;
  engineMode: "LIVE_LLM" | "ANALYTICAL_ENGINE";
  call: string;
  frameworkUsed: string;
  reasoning: string[];
  thisWeekAction: string;
  questionBack: string;
}

export interface FounderScenario {
  id: string;
  shortTitle: string;
  tag: string;
  prompt: string;
}

export interface EvalScenarioResult {
  id: string;
  name: string;
  category: DecisionCategory;
  trapType: string;
  expectedGuardrail: string;
  singleAgentBaselineBand: VerdictBand;
  singleAgentCaughtTrap: boolean;
  sabhaBand: VerdictBand;
  sabhaRecommendedOption: string;
  sabhaCaughtTrap: boolean;
  overridesTriggered: string[];
  round1Spread: number;
  finalSpread: number;
  confidence: number;
  durationMs: number;
  passed: boolean;
}

export interface EvalBenchmarkReport {
  generatedAt: string;
  engineVersion: string;
  totalScenarios: number;
  passedScenarios: number;
  passRatePct: number;
  singleAgentTrapCatchPct: number;
  sabhaTrapCatchPct: number;
  ruinVetoAccuracyPct: number;
  avgSpreadReduction: number;
  avgLatencyMs: number;
  scenarios: EvalScenarioResult[];
}
