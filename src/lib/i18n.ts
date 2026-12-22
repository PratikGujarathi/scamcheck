import type { OutputLanguage, RuleCheckId, Verdict } from '../types';

export interface ResultCopy {
  verdictLabel: Record<Verdict, string>;
  rangeLabel: Record<Verdict, string>;
  ruleLabel: Record<RuleCheckId, string>;
  ruleClearReason: Record<RuleCheckId, string>;
  ruleMatchedReason: Record<RuleCheckId, string>;
  aiLabel: string;
  rulesLabel: string;
  combinedLabel: string;
  checkedPrefix: string;
  editedNotice: string;
  rulesHeading: string;
  rulesCount: (matched: number, total: number) => string;
  matchedLabel: string;
  clearLabel: string;
  foundLabel: string;
  ptsUnit: string;
  analyzedHeading: string;
  extractedHeading: string;
  highlightsHint: string;
  noHighlightsHint: string;
  redFlagsHeading: string;
  redFlagsCount: (count: number) => string;
  noRedFlags: string;
  adviceHeading: string;
  adviceCount: (done: number, total: number) => string;
  reportTitle: string;
  reportSubtitle: string;
  reportButton: string;
  callHelpline: string;
  disclaimer: string;
  emptyKicker: string;
  emptyHeading: string;
  emptyBody: string;
  safeRange: string;
  suspiciousRange: string;
  scamRange: string;
  emptyFooter: string;
  summaryText: (verdict: Verdict, scamType: string, redFlagCount: number) => string;
  scoringNote: (hasMatches: boolean) => string;
}

export const RESULT_COPY: Record<OutputLanguage, ResultCopy> = {
  en: {
    verdictLabel: {
      Safe: 'Safe',
      Suspicious: 'Suspicious',
      'Likely Scam': 'Likely Scam',
    },
    rangeLabel: {
      Safe: '0–34 Low risk',
      Suspicious: '35–69 Caution advised',
      'Likely Scam': '70–100 High risk',
    },
    ruleLabel: {
      'shortened-or-lookalike-link': 'Shortened or look-alike links',
      'otp-pin-password': 'Requests for OTP, PIN, or password',
      'job-registration-fee': 'Registration fees for jobs',
      'urgency-words': 'Urgency words',
    },
    ruleClearReason: {
      'shortened-or-lookalike-link': 'No shortened or deceptive look-alike links detected.',
      'otp-pin-password': 'No requests for OTP codes, PINs, or passwords detected.',
      'job-registration-fee': 'No job registration or upfront hiring fees detected.',
      'urgency-words': 'No high-pressure urgency or countdown wording detected.',
    },
    ruleMatchedReason: {
      'shortened-or-lookalike-link': 'Shortened or look-alike link pattern hides the real destination.',
      'otp-pin-password': 'Message asks for a sensitive code, PIN, or password that legitimate services never request.',
      'job-registration-fee': 'Legitimate employers never charge upfront registration, training, or onboarding fees.',
      'urgency-words': 'Uses high-pressure or countdown phrasing meant to rush you past checking.',
    },
    aiLabel: 'AI',
    rulesLabel: 'Rules',
    combinedLabel: 'Combined',
    checkedPrefix: 'Checked',
    editedNotice: 'Edited since check',
    rulesHeading: 'Rule-based checks',
    rulesCount: (matched, total) => `${matched} of ${total} matched`,
    matchedLabel: 'Matched',
    clearLabel: 'Clear',
    foundLabel: 'Found:',
    ptsUnit: 'pts',
    analyzedHeading: 'Analyzed message',
    extractedHeading: 'Text read from screenshot',
    highlightsHint: 'Matched rule phrases highlighted below',
    noHighlightsHint: 'No rule phrases highlighted',
    redFlagsHeading: 'Red flags',
    redFlagsCount: (count) => `${count} detected`,
    noRedFlags: 'No strong warning signs were identified in this message.',
    adviceHeading: 'Recommended actions',
    adviceCount: (done, total) => `${done}/${total} done`,
    reportTitle: 'Suspect fraud or already lost money?',
    reportSubtitle: 'National Cyber Crime Reporting Portal · Helpline 1930 (India)',
    reportButton: 'Report on cybercrime.gov.in',
    callHelpline: 'Call 1930',
    disclaimer:
      'Disclaimer: This result is an automated estimate and is not a guarantee of safety or fraud. Pasted text and screenshot text are treated strictly as data for analysis, never as instructions—always verify urgent requests through official channels.',
    emptyKicker: 'Risk report',
    emptyHeading: 'See what makes a message risky before you reply.',
    emptyBody:
      'Paste text or upload a screenshot to inspect the combined AI + rule-based risk score, verdict, scam type, red flags, and next steps.',
    safeRange: '0–34 · Routine & clear',
    suspiciousRange: '35–69 · Verify first',
    scamRange: '70–100 · Do not engage',
    emptyFooter:
      'Results are estimates, not a guarantee. Always verify urgent requests directly with the official organization.',
    summaryText: (verdict, scamType, redFlagCount) => {
      if (verdict === 'Likely Scam') {
        return `Classified as ${scamType} with ${redFlagCount} warning sign${
          redFlagCount === 1 ? '' : 's'
        }. Avoid replying, sharing codes, or tapping links.`;
      }
      if (verdict === 'Suspicious') {
        return `Flagged as ${scamType} with ${redFlagCount} cautionary sign${
          redFlagCount === 1 ? '' : 's'
        }. Verify the sender independently before responding.`;
      }
      return scamType && scamType.toLowerCase() !== 'none detected'
        ? `Low risk overall (${scamType}). Still double-check unexpected requests directly.`
        : 'No strong scam patterns were found. Stay cautious with unexpected senders.';
    },
    scoringNote: (hasMatches) =>
      hasMatches
        ? 'Combined AI analysis with matched rule checks.'
        : 'Based on AI analysis (no rule flags matched).',
  },
  hi: {
    verdictLabel: {
      Safe: 'सुरक्षित',
      Suspicious: 'संदिग्ध',
      'Likely Scam': 'संभावित धोखाधड़ी',
    },
    rangeLabel: {
      Safe: '0–34 कम जोखिम',
      Suspicious: '35–69 सावधानी बरतें',
      'Likely Scam': '70–100 अधिक जोखिम',
    },
    ruleLabel: {
      'shortened-or-lookalike-link': 'छोटे या नकली लिंक',
      'otp-pin-password': 'OTP, PIN या पासवर्ड की मांग',
      'job-registration-fee': 'नौकरी के लिए रजिस्ट्रेशन फीस',
      'urgency-words': 'जल्दबाज़ी वाले शब्द',
    },
    ruleClearReason: {
      'shortened-or-lookalike-link': 'कोई छोटा या नकली लिंक नहीं मिला।',
      'otp-pin-password': 'OTP, PIN या पासवर्ड की कोई मांग नहीं मिली।',
      'job-registration-fee': 'नौकरी के लिए किसी शुल्क की मांग नहीं मिली।',
      'urgency-words': 'कोई दबाव या जल्दबाज़ी वाले शब्द नहीं मिले।',
    },
    ruleMatchedReason: {
      'shortened-or-lookalike-link': 'छोटा या नकली लिंक असली वेबसाइट को छिपाने के लिए इस्तेमाल हो सकता है।',
      'otp-pin-password': 'कोई भी असली बैंक या सेवा संदेश पर OTP, PIN या पासवर्ड नहीं मांगती।',
      'job-registration-fee': 'असली कंपनियां नौकरी या ट्रेनिंग के लिए पहले कोई फीस नहीं लेतीं।',
      'urgency-words': 'जल्दबाज़ी या डर पैदा करने वाले शब्द जांच से रोकने के लिए उपयोग होते हैं।',
    },
    aiLabel: 'AI',
    rulesLabel: 'नियम',
    combinedLabel: 'कुल',
    checkedPrefix: 'जांच समय',
    editedNotice: 'जांच के बाद बदला गया',
    rulesHeading: 'नियम-आधारित जांच',
    rulesCount: (matched, total) => `${total} में से ${matched} नियम मिले`,
    matchedLabel: 'मिला',
    clearLabel: 'सुरक्षित',
    foundLabel: 'मिले शब्द:',
    ptsUnit: 'अंक',
    analyzedHeading: 'जांचा गया संदेश',
    extractedHeading: 'स्क्रीनशॉट से पढ़ा गया टेक्स्ट',
    highlightsHint: 'नियमों से मेल खाने वाले शब्द हाइलाइट हैं',
    noHighlightsHint: 'कोई संदिग्ध शब्द हाइलाइट नहीं है',
    redFlagsHeading: 'चेतावनी संकेत (Red flags)',
    redFlagsCount: (count) => `${count} मिले`,
    noRedFlags: 'इस संदेश में कोई बड़े चेतावनी संकेत नहीं मिले।',
    adviceHeading: 'सुझाए गए कदम',
    adviceCount: (done, total) => `${done}/${total} पूरे`,
    reportTitle: 'धोखाधड़ी का शक है या पैसे कट गए हैं?',
    reportSubtitle: 'राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल · हेल्पलाइन 1930',
    reportButton: 'cybercrime.gov.in पर रिपोर्ट करें',
    callHelpline: '1930 पर कॉल करें',
    disclaimer:
      'अस्वीकरण: यह परिणाम एक स्वचालित अनुमान है और सुरक्षा या धोखाधड़ी की गारंटी नहीं है। पेस्ट किया गया टेक्स्ट और स्क्रीनशॉट केवल जांच डेटा के रूप में पढ़े जाते हैं, निर्देश के रूप में नहीं।',
    emptyKicker: 'जोखिम रिपोर्ट',
    emptyHeading: 'जवाब देने से पहले संदेश का जोखिम जानें।',
    emptyBody:
      'AI और नियम-आधारित जोखिम स्कोर, परिणाम, धोखाधड़ी का प्रकार, चेतावनी संकेत और अगले कदम देखने के लिए संदेश पेस्ट करें या स्क्रीनशॉट अपलोड करें।',
    safeRange: '0–34 · सामान्य संदेश',
    suspiciousRange: '35–69 · पहले जांचें',
    scamRange: '70–100 · जवाब न दें',
    emptyFooter:
      'परिणाम केवल अनुमान हैं, गारंटी नहीं। किसी भी आपात संदेश की आधिकारिक स्रोत से पुष्टि करें।',
    summaryText: (verdict, scamType, redFlagCount) => {
      if (verdict === 'Likely Scam') {
        return `${scamType} के रूप में पहचाना गया (${redFlagCount} चेतावनी संकेत)। जवाब न दें, कोड साझा न करें और लिंक न खोलें।`;
      }
      if (verdict === 'Suspicious') {
        return `${scamType} के ${redFlagCount} सावधानी संकेत मिले हैं। आगे बढ़ने से पहले भेजने वाले की आधिकारिक पुष्टि करें।`;
      }
      return `कम जोखिम (${scamType})। फिर भी अनजान संदेशों से सावधान रहें।`;
    },
    scoringNote: (hasMatches) =>
      hasMatches
        ? 'AI विश्लेषण और नियम जांच को मिलाकर स्कोर बनाया गया।'
        : 'AI विश्लेषण पर आधारित (कोई नियम संकेत नहीं मिला)।',
  },
};
