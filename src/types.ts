export type Verdict = 'Safe' | 'Suspicious' | 'Likely Scam';
export type OutputLanguage = 'en' | 'hi';
export type AllowedImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

export type FlagSeverity = 'low' | 'medium' | 'high';

export type SignalCategory =
  | 'Urgency'
  | 'Credentials'
  | 'Links'
  | 'Payments'
  | 'Impersonation'
  | 'Too Good to Be True';

export type RuleCheckId =
  | 'shortened-or-lookalike-link'
  | 'otp-pin-password'
  | 'job-registration-fee'
  | 'urgency-words';

export interface RuleCheckResult {
  id: RuleCheckId;
  label: string;
  matched: boolean;
  weight: number;
  points: number;
  matches: string[];
  reason: string;
}

export interface UploadedScreenshot {
  name: string;
  sizeBytes: number;
  mimeType: AllowedImageMime;
  dataBase64: string;
  previewUrl: string;
}

export interface SampleMessage {
  id: string;
  label: string;
  channel: string;
  expectedVerdict: Verdict;
  text: string;
}

export interface TextSegment {
  text: string;
  highlightId?: string;
  severity?: FlagSeverity;
  label?: string;
}

export interface AdviceItem {
  id: string;
  text: string;
}

export interface AnalyzeApiResponse {
  score: number;
  verdict: Verdict;
  scam_type: string;
  red_flags: string[];
  advice: string[];
  language: OutputLanguage;
  extracted_text: string;
  ai_score: number;
  rule_score: number;
  scoring_note: string;
  matched_rules: RuleCheckResult[];
  rule_checks: RuleCheckResult[];
}

export interface AnalysisResult {
  score: number;
  verdict: Verdict;
  scamType: string;
  summary: string;
  analyzedText: string;
  extractedText: string;
  hasScreenshot: boolean;
  analyzedAt: string;
  language: OutputLanguage;
  redFlags: string[];
  advice: AdviceItem[];
  highlightedSegments: TextSegment[];
  aiScore: number;
  ruleScore: number;
  scoringNote: string;
  ruleChecks: RuleCheckResult[];
  matchedRuleCount: number;
}
