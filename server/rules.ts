export type Verdict = 'Safe' | 'Suspicious' | 'Likely Scam';

export interface RuleCheckResult {
  id:
    | 'shortened-or-lookalike-link'
    | 'otp-pin-password'
    | 'job-registration-fee'
    | 'urgency-words';
  label: string;
  matched: boolean;
  weight: number;
  points: number;
  matches: string[];
  reason: string;
}

export interface RuleEvaluation {
  ruleScore: number;
  checks: RuleCheckResult[];
  matchedRules: RuleCheckResult[];
}

export interface CombinedScoreResult {
  score: number;
  verdict: Verdict;
  aiScore: number;
  ruleScore: number;
  scoringNote: string;
}

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'shorturl.at',
  'goo.gl',
  'ow.ly',
  'rebrand.ly',
  'tiny.cc',
  'buff.ly',
  'bl.ink',
  's.id',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'zip',
  'buzz',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'work',
  'support',
  'security',
  'help',
  'rest',
  'quest',
  'icu',
]);

const BRAND_KEYWORDS = [
  'paypal',
  'amazon',
  'google',
  'apple',
  'microsoft',
  'netflix',
  'chase',
  'wellsfargo',
  'citibank',
  'bankofamerica',
  'hsbc',
  'barclays',
  'fedex',
  'ups',
  'usps',
  'dhl',
  'whatsapp',
  'telegram',
  'coinbase',
  'binance',
  'stripe',
  'irs',
  'gov',
];

const LEGIT_EXACT_DOMAINS = new Set([
  'paypal.com',
  'amazon.com',
  'google.com',
  'apple.com',
  'microsoft.com',
  'netflix.com',
  'chase.com',
  'wellsfargo.com',
  'citi.com',
  'bankofamerica.com',
  'hsbc.com',
  'barclays.co.uk',
  'fedex.com',
  'ups.com',
  'usps.com',
  'dhl.com',
  'whatsapp.com',
  'telegram.org',
  'coinbase.com',
  'binance.com',
  'stripe.com',
  'irs.gov',
]);

const LOOKALIKE_HOMOGRAPH_PATTERNS = [
  /\bpaypa1\b/i,
  /\bamaz0n\b/i,
  /\bg00gle\b/i,
  /\bapp1e\b/i,
  /\bmicros0ft\b/i,
  /\bnetfl1x\b/i,
  /\bb4nk\b/i,
  /\bfed3x\b/i,
  /\bch4se\b/i,
  /\bwhatsapp-[a-z0-9-]+\b/i,
];

function dedupeMatches(values: string[], limit = 5): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of values) {
    const cleaned = val.trim().replace(/[.,;:!?)'"]+$/g, '');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned.slice(0, 120));
    if (result.length >= limit) break;
  }
  return result;
}

function getHostnameCandidate(rawUrl: string): string | null {
  try {
    const withScheme = /^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`;
    const parsed = new URL(withScheme);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

function isIpv4Host(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isLookalikeHost(hostname: string): string | null {
  if (SHORTENER_HOSTS.has(hostname)) {
    return `shortened link (${hostname})`;
  }
  if (isIpv4Host(hostname)) {
    return 'raw IP address link';
  }
  if (hostname.includes('xn--')) {
    return 'look-alike encoded domain';
  }

  for (const pattern of LOOKALIKE_HOMOGRAPH_PATTERNS) {
    if (pattern.test(hostname)) {
      return `look-alike brand spelling (${hostname})`;
    }
  }

  const labels = hostname.split('.');
  const tld = labels[labels.length - 1] ?? '';
  const rootDomain = labels.length >= 2 ? `${labels[labels.length - 2]}.${tld}` : hostname;

  const isKnownOfficial = LEGIT_EXACT_DOMAINS.has(rootDomain);
  if (!isKnownOfficial) {
    const matchesBrand = BRAND_KEYWORDS.some((brand) => hostname.includes(brand));
    if (matchesBrand && (hostname.includes('-') || SUSPICIOUS_TLDS.has(tld) || labels.length >= 3)) {
      return `look-alike domain mimicking a known brand (${hostname})`;
    }
    if (SUSPICIOUS_TLDS.has(tld) && /(login|verify|secure|update|account|pay|parcel|bank|claim)/i.test(hostname)) {
      return `high-risk domain ending (.${tld})`;
    }
  }

  return null;
}

function checkLinks(text: string): RuleCheckResult {
  // Simple linear-time scan for URLs and bare domain-like tokens.
  const urlPattern = /\b(?:https?:\/\/|www\.)[^\s<>"']{3,200}|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\/(?:[^\s<>"']{0,120})/gi;
  const rawTokens = text.match(urlPattern) ?? [];

  const matchedSnippets: string[] = [];
  const reasons = new Set<string>();

  for (const token of rawTokens) {
    const cleaned = token.replace(/[.,;:!?)'"]+$/g, '');
    const host = getHostnameCandidate(cleaned);
    if (!host) continue;
    const hit = isLookalikeHost(host);
    if (hit) {
      matchedSnippets.push(cleaned);
      reasons.add(hit);
    }
  }

  const matches = dedupeMatches(matchedSnippets);
  const matched = matches.length > 0;
  const weight = 25;

  return {
    id: 'shortened-or-lookalike-link',
    label: 'Shortened or look-alike links',
    matched,
    weight,
    points: matched ? weight : 0,
    matches,
    reason: matched
      ? `Found suspicious link pattern: ${Array.from(reasons).slice(0, 2).join(', ')}.`
      : 'No shortened or deceptive look-alike links detected.',
  };
}

function checkCredentials(text: string): RuleCheckResult {
  // Detect genuine defensive warnings (e.g. "Do NOT share this OTP with anyone").
  const defensiveOtpWarning =
    /\b(?:do\s+not|don't|never|avoid)\s+(?:share|give|disclose|forward|tell|reveal)\s+(?:this|your|the)?\s*(?:\d+-digit\s*)?(?:otp|code|pin|passcode|password)\b|\b(?:otp|pin|code)\s+is\s+(?:not\s+to\s+be\s+shared|confidential)\b/gi;
  const textWithoutDefensiveWarnings = text.replace(defensiveOtpWarning, ' ');

  const credentialPattern =
    /\b(?:6-digit\s*otp|9-digit\s*code|otp(?:\s*code)?|one[- ]time\s*(?:code|passcode|password)|verification\s*code|2fa\s*code|mfa\s*code|upi\s*pin|pin(?:\s*number|\s*code)?|atm\s*pin|password|passcode|cvv|security\s*code|login\s*credentials)\b/gi;
  const requestCuePattern =
    /\b(?:send|reply|share|enter|give|provide|confirm|verify|text|tell|type|submit|forward|read\s+back|disclose)\b/i;

  const hits: string[] = [];
  let match: RegExpExecArray | null;
  credentialPattern.lastIndex = 0;
  while ((match = credentialPattern.exec(textWithoutDefensiveWarnings)) !== null) {
    if (match[0]) hits.push(match[0]);
  }

  const hasRequestContext = requestCuePattern.test(textWithoutDefensiveWarnings);
  const isTransactionalOtpNotice =
    /\b\d{4,8}\s+is\s+your\s+(?:otp|verification\s+code|one[- ]time\s+password)\b/i.test(text) &&
    defensiveOtpWarning.test(text);
  // Reset lastIndex after .test()
  defensiveOtpWarning.lastIndex = 0;

  const directSensitiveRequest =
    !isTransactionalOtpNotice &&
    /\b(?:upi\s*pin|cvv|atm\s*pin|6-digit\s*otp|9-digit\s*code|one[- ]time\s*(?:code|passcode|password))\b/i.test(
      textWithoutDefensiveWarnings
    ) &&
    !/\bvalid\s+for\s+\d+\s*(?:min|minute|minutes|sec|seconds)\b/i.test(text);

  const matched =
    !isTransactionalOtpNotice && ((hits.length > 0 && hasRequestContext) || directSensitiveRequest);
  const matches = matched ? dedupeMatches(hits) : [];
  const weight = 30;

  return {
    id: 'otp-pin-password',
    label: 'Requests for OTP, PIN, or password',
    matched,
    weight,
    points: matched ? weight : 0,
    matches,
    reason: matched
      ? 'Message asks for a sensitive code, PIN, or password that legitimate services never request.'
      : 'No requests for OTP codes, PINs, or passwords detected.',
  };
}

function checkJobRegistrationFee(text: string): RuleCheckResult {
  const explicitJobFeePattern =
    /\b(?:job|hiring|employment|interview|onboarding|training|work[- ]from[- ]home|remote\s*work|data\s*entry|recruiter|starter\s*kit)\b[^.!?\n]{0,80}\b(?:registration\s*fee|application\s*fee|processing\s*fee|training\s*fee|onboarding\s*fee|security\s*deposit|refundable\s*deposit|upfront\s*fee|deposit|pay\s+\$[\d,]+)\b|\b(?:registration\s*fee|training\s*fee|onboarding\s*fee|starter\s*kit\s*fee|application\s*fee)\b/gi;

  const directMatches: string[] = [];
  let match: RegExpExecArray | null;
  explicitJobFeePattern.lastIndex = 0;
  while ((match = explicitJobFeePattern.exec(text)) !== null) {
    if (match[0]) directMatches.push(match[0]);
  }

  // Fallback cross-sentence check when job context and fee phrasing appear separately.
  if (directMatches.length === 0) {
    const hasJobContext =
      /\b(?:job|hiring|hire|resume|recruiter|interview|work[- ]from[- ]home|part[- ]time|full[- ]time|salary|daily\s*payout|earn\s+(?:\$|rs\.?\s*)[\d,]+)\b/i.test(
        text
      );
    const feeMatches = text.match(
      /\b(?:registration\s*fee|joining\s*fee|onboarding\s*fee|training\s*fee|application\s*fee|refundable\s*deposit|upfront\s*payment|security\s*deposit|pay\s+to\s+(?:join|start|apply))\b/gi
    );
    if (hasJobContext && feeMatches && feeMatches.length > 0) {
      directMatches.push(...feeMatches);
    }
  }

  const matches = dedupeMatches(directMatches);
  const matched = matches.length > 0;
  const weight = 28;

  return {
    id: 'job-registration-fee',
    label: 'Registration fees for jobs',
    matched,
    weight,
    points: matched ? weight : 0,
    matches,
    reason: matched
      ? 'Legitimate employers never charge upfront registration, training, or onboarding fees.'
      : 'No job registration or upfront hiring fees detected.',
  };
}

function checkUrgencyWords(text: string): RuleCheckResult {
  // Ignore defensive bank helpline boilerplate like "Not you? Call your bank helpline immediately."
  const defensiveHelplinePattern =
    /\b(?:not\s+you\??|if\s+not\s+(?:done|initiated|authorized|requested)\s+by\s+you[,:]?)\s*(?:please\s+)?(?:call|contact|report(?:\s+to)?)\s+(?:your\s+bank|helpline|customer\s+care)[^.!?\n]*/gi;
  const cleanedText = text.replace(defensiveHelplinePattern, ' ');

  const urgencyPattern =
    /\b(?:urgent(?:ly)?|immediately|right\s+away|act\s+now|final\s+notice|last\s+chance|asap|time[- ]sensitive|don't\s+delay|expires?\s+(?:today|tonight|soon)|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?|days?)|before\s+it'?s\s+too\s+late|account\s+(?:will\s+be\s+)?(?:suspended|locked|closed|frozen)|card\s+will\s+be\s+(?:suspended|blocked|deactivated)|power\s+will\s+be\s+disconnected|disconnected\s+tonight|avoid\s+disconnection|returned\s+immediately|limited\s+(?:time|seats)|tonight)\b/gi;

  const hits: string[] = [];
  let match: RegExpExecArray | null;
  urgencyPattern.lastIndex = 0;
  while ((match = urgencyPattern.exec(cleanedText)) !== null) {
    if (match[0]) hits.push(match[0]);
  }

  // Avoid flagging a solitary casual "tonight" in everyday messages unless paired with a threat/action cue.
  const filteredHits =
    hits.length === 1 && hits[0].toLowerCase() === 'tonight' ? [] : hits;

  const matches = dedupeMatches(filteredHits, 6);
  const matched = matches.length > 0;
  const weight = 15;

  return {
    id: 'urgency-words',
    label: 'Urgency words',
    matched,
    weight,
    points: matched ? weight : 0,
    matches,
    reason: matched
      ? 'Uses high-pressure or countdown phrasing meant to rush you past checking.'
      : 'No high-pressure urgency or countdown wording detected.',
  };
}

export function evaluateRuleChecks(message: string): RuleEvaluation {
  const checks: RuleCheckResult[] = [
    checkLinks(message),
    checkCredentials(message),
    checkJobRegistrationFee(message),
    checkUrgencyWords(message),
  ];

  const matchedRules = checks.filter((rule) => rule.matched);
  const totalPoints = matchedRules.reduce((sum, rule) => sum + rule.points, 0);
  const ruleScore = Math.min(100, totalPoints);

  return {
    ruleScore,
    checks,
    matchedRules,
  };
}

export function scoreToVerdict(score: number): Verdict {
  if (score >= 70) return 'Likely Scam';
  if (score >= 35) return 'Suspicious';
  return 'Safe';
}

export function combineScores(
  aiScore: number,
  evaluation: RuleEvaluation
): CombinedScoreResult {
  const clampedAi = Math.max(0, Math.min(100, Math.round(aiScore)));
  const clampedRules = Math.max(0, Math.min(100, Math.round(evaluation.ruleScore)));
  const matchCount = evaluation.matchedRules.length;

  if (matchCount === 0) {
    return {
      score: clampedAi,
      verdict: scoreToVerdict(clampedAi),
      aiScore: clampedAi,
      ruleScore: 0,
      scoringNote: 'Based on AI analysis (no rule flags matched).',
    };
  }

  const blended = Math.round(clampedAi * 0.6 + clampedRules * 0.4);
  // Safety floor ensures strong deterministic signals cannot be completely erased by a fooled AI score.
  let safetyFloor = 0;
  if (matchCount >= 3 || clampedRules >= 70) {
    safetyFloor = 72;
  } else if (clampedRules >= 50) {
    safetyFloor = 60;
  } else if (clampedRules >= 25) {
    safetyFloor = 35;
  }

  const score = Math.max(0, Math.min(100, Math.max(clampedAi, blended, safetyFloor)));
  const appliedFloor = score === safetyFloor && safetyFloor > Math.max(clampedAi, blended);

  return {
    score,
    verdict: scoreToVerdict(score),
    aiScore: clampedAi,
    ruleScore: clampedRules,
    scoringNote: appliedFloor
      ? 'Elevated by multiple matched rule checks.'
      : 'Combined AI analysis with matched rule checks.',
  };
}
