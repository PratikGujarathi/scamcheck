import type { FlagSeverity, RuleCheckResult, SampleMessage, SignalCategory, TextSegment } from '../types';

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: 'bank-kyc',
    label: 'Bank KYC',
    channel: 'SMS',
    expectedVerdict: 'Likely Scam',
    text: 'URGENT: Your SBI/bank account KYC has expired today. Your debit card will be suspended within 2 hours unless you update at http://bit.ly/kyc-verify-now and reply with your 6-digit OTP code immediately.',
  },
  {
    id: 'parcel-fee',
    label: 'Delivery Text',
    channel: 'SMS',
    expectedVerdict: 'Likely Scam',
    text: 'Final Notice: Your package #IN-88412 could not be delivered due to an incomplete address. Pay the Rs 49 redelivery fee today at http://paypa1-parcel-verify.xyz/hold or the parcel will be returned immediately.',
  },
  {
    id: 'job-offer',
    label: 'Job Offer',
    channel: 'WhatsApp',
    expectedVerdict: 'Suspicious',
    text: 'Hi! We found your resume online. Earn Rs 5,000/day working remote with no experience needed. Message our HR manager on Telegram today and pay a Rs 500 refundable registration fee ASAP to confirm your onboarding slot.',
  },
  {
    id: 'clinic-reminder',
    label: 'Appointment',
    channel: 'SMS',
    expectedVerdict: 'Safe',
    text: 'Reminder from Oakridge Clinic: Your consultation with Dr. Mehta is confirmed for Thursday at 10:30 AM. Call our reception directly at (022) 2345-8910 if you need to reschedule. No advance payment is required.',
  },
];

const SEVERITY_RANK: Record<FlagSeverity, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function ruleSeverity(ruleId: RuleCheckResult['id']): FlagSeverity {
  if (ruleId === 'otp-pin-password' || ruleId === 'shortened-or-lookalike-link') {
    return 'high';
  }
  return 'medium';
}

interface HighlightMatch {
  startIndex: number;
  endIndex: number;
  severity: FlagSeverity;
  label: string;
}

/**
 * Highlights exact rule-matched snippets returned by the server inside the
 * analyzed message preview so users see precisely which phrases triggered rules.
 */
export function buildRuleHighlights(text: string, ruleChecks: RuleCheckResult[]): TextSegment[] {
  const lowerText = text.toLowerCase();
  const rawMatches: HighlightMatch[] = [];

  for (const rule of ruleChecks) {
    if (!rule.matched) continue;
    const severity = ruleSeverity(rule.id);

    for (const snippet of rule.matches) {
      const target = snippet.trim();
      if (!target) continue;
      const lowerTarget = target.toLowerCase();

      let searchFrom = 0;
      while (searchFrom < lowerText.length) {
        const index = lowerText.indexOf(lowerTarget, searchFrom);
        if (index === -1) break;
        rawMatches.push({
          startIndex: index,
          endIndex: index + target.length,
          severity,
          label: rule.label,
        });
        searchFrom = index + Math.max(1, target.length);
      }
    }
  }

  const sorted = [...rawMatches].sort((a, b) => {
    if (SEVERITY_RANK[b.severity] !== SEVERITY_RANK[a.severity]) {
      return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    }
    const lenDiff = b.endIndex - b.startIndex - (a.endIndex - a.startIndex);
    if (lenDiff !== 0) return lenDiff;
    return a.startIndex - b.startIndex;
  });

  const accepted: HighlightMatch[] = [];
  for (const candidate of sorted) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.startIndex < existing.endIndex && candidate.endIndex > existing.startIndex
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  accepted.sort((a, b) => a.startIndex - b.startIndex);

  if (accepted.length === 0) {
    return [{ text }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const item of accepted) {
    if (item.startIndex > cursor) {
      segments.push({ text: text.slice(cursor, item.startIndex) });
    }
    segments.push({
      text: text.slice(item.startIndex, item.endIndex),
      highlightId: `${item.label}-${item.startIndex}`,
      severity: item.severity,
      label: item.label,
    });
    cursor = item.endIndex;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}

export const SIGNAL_GUIDE: Array<{
  category: SignalCategory;
  description: string;
  example: string;
}> = [
  {
    category: 'Urgency',
    description: 'Artificial countdowns or threats designed to rush you into acting.',
    example: '“Suspended within 2 hours”',
  },
  {
    category: 'Credentials',
    description: 'Unexpected requests for one-time codes, PINs, or account logins.',
    example: '“Reply with your 6-digit OTP”',
  },
  {
    category: 'Links',
    description: 'Shortened or look-alike domains hiding the true destination.',
    example: '“bit.ly/kyc-verify-now”',
  },
  {
    category: 'Payments',
    description: 'Upfront job registration fees, gift cards, or surprise redelivery charges.',
    example: '“Rs 500 refundable registration fee”',
  },
  {
    category: 'Impersonation',
    description: 'Posing as a bank, courier, or recruiter moving chat off-platform.',
    example: '“Message our HR on Telegram”',
  },
  {
    category: 'Too Good to Be True',
    description: 'Unsolicited offers guaranteeing big payouts with no effort required.',
    example: '“Earn Rs 5,000/day remote”',
  },
];
