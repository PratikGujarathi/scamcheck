import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { HowItWorks } from './components/HowItWorks';
import { MessageInputPanel } from './components/MessageInputPanel';
import { ResultCard } from './components/ResultCard';
import { TopBar } from './components/TopBar';
import { RESULT_COPY } from './lib/i18n';
import { buildRuleHighlights, SAMPLE_MESSAGES } from './lib/scamAnalyzer';
import type {
  AnalysisResult,
  AnalyzeApiResponse,
  OutputLanguage,
  RuleCheckResult,
  SampleMessage,
  UploadedScreenshot,
  Verdict,
} from './types';

function makeInputKey(text: string, screenshot: UploadedScreenshot | null): string {
  const imgKey = screenshot
    ? `${screenshot.name}:${screenshot.sizeBytes}:${screenshot.dataBase64.slice(0, 24)}`
    : 'no-image';
  return `${text.trim()}||${imgKey}`;
}

export default function App() {
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<UploadedScreenshot | null>(null);
  const [language, setLanguage] = useState<OutputLanguage>('en');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'ready' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);
  const [checkedAdviceIds, setCheckedAdviceIds] = useState<string[]>([]);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultCardRef = useRef<HTMLElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const resultCacheRef = useRef<{
    inputKey: string;
    en?: AnalysisResult;
    hi?: AnalysisResult;
  } | null>(null);
  const lastCheckedRef = useRef<{
    text: string;
    screenshot: UploadedScreenshot | null;
    inputKey: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const runAnalysis = async (
    textToCheck: string,
    imageToCheck: UploadedScreenshot | null,
    targetLanguage: OutputLanguage,
    scrollOnMobile = true
  ) => {
    const trimmed = textToCheck.trim();
    if (!trimmed && !imageToCheck) {
      setValidationError(
        targetLanguage === 'hi'
          ? 'कृपया जांचने से पहले संदेश पेस्ट करें या स्क्रीनशॉट अपलोड करें।'
          : 'Paste a message or upload a screenshot before checking.'
      );
      textareaRef.current?.focus();
      return;
    }

    const inputKey = makeInputKey(trimmed, imageToCheck);
    const cached =
      resultCacheRef.current?.inputKey === inputKey
        ? resultCacheRef.current[targetLanguage]
        : undefined;

    if (cached) {
      setResult(cached);
      setStatus('ready');
      setErrorMessage(null);
      setCheckedAdviceIds([]);
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setValidationError(null);
    setClipboardHint(null);
    setErrorMessage(null);
    setCheckedAdviceIds([]);
    setStatus('analyzing');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: targetLanguage,
          image: imageToCheck
            ? {
                mimeType: imageToCheck.mimeType,
                dataBase64: imageToCheck.dataBase64,
              }
            : undefined,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | (Partial<AnalyzeApiResponse> & { error?: string })
        | null;

      if (!response.ok) {
        const messageFromServer =
          payload && typeof payload.error === 'string' && payload.error.trim().length > 0
            ? payload.error
            : 'Unable to analyze this message right now. Please try again.';
        setResult(null);
        setErrorMessage(messageFromServer);
        setStatus('error');
        return;
      }

      if (
        !payload ||
        typeof payload.score !== 'number' ||
        typeof payload.verdict !== 'string' ||
        typeof payload.scam_type !== 'string' ||
        !Array.isArray(payload.red_flags) ||
        !Array.isArray(payload.advice)
      ) {
        setResult(null);
        setErrorMessage('Received an unexpected response from the server. Please try again.');
        setStatus('error');
        return;
      }

      const verdict: Verdict =
        payload.verdict === 'Safe' ||
        payload.verdict === 'Suspicious' ||
        payload.verdict === 'Likely Scam'
          ? payload.verdict
          : payload.score >= 70
            ? 'Likely Scam'
            : payload.score >= 35
              ? 'Suspicious'
              : 'Safe';

      const ruleChecks: RuleCheckResult[] = Array.isArray(payload.rule_checks)
        ? payload.rule_checks
        : [];
      const matchedRuleCount = ruleChecks.filter((rule) => rule.matched).length;
      const aiScore = typeof payload.ai_score === 'number' ? payload.ai_score : payload.score;
      const ruleScore = typeof payload.rule_score === 'number' ? payload.rule_score : 0;
      const extractedText = typeof payload.extracted_text === 'string' ? payload.extracted_text : '';

      const previewSource = [trimmed, extractedText].filter((part) => part.length > 0).join('\n\n');
      const copy = RESULT_COPY[targetLanguage];
      const now = new Date();
      const analyzedAt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const nextResult: AnalysisResult = {
        score: payload.score,
        verdict,
        scamType: payload.scam_type,
        summary: copy.summaryText(verdict, payload.scam_type, payload.red_flags.length),
        analyzedText: trimmed,
        extractedText,
        hasScreenshot: Boolean(imageToCheck),
        analyzedAt,
        language: targetLanguage,
        redFlags: payload.red_flags,
        advice: payload.advice.map((text, index) => ({
          id: `${targetLanguage}-advice-${index}`,
          text,
        })),
        highlightedSegments: previewSource ? buildRuleHighlights(previewSource, ruleChecks) : [],
        aiScore,
        ruleScore,
        scoringNote: copy.scoringNote(matchedRuleCount > 0),
        ruleChecks,
        matchedRuleCount,
      };

      lastCheckedRef.current = { text: trimmed, screenshot: imageToCheck, inputKey };
      if (resultCacheRef.current?.inputKey === inputKey) {
        resultCacheRef.current[targetLanguage] = nextResult;
      } else {
        resultCacheRef.current = { inputKey, [targetLanguage]: nextResult };
      }

      setResult(nextResult);
      setStatus('ready');

      if (scrollOnMobile && window.innerWidth < 1024 && resultCardRef.current) {
        resultCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setResult(null);
      setErrorMessage(
        'Network error while contacting the server. Check your connection and try again.'
      );
      setStatus('error');
    }
  };

  const handleLanguageChange = (nextLang: OutputLanguage) => {
    setLanguage(nextLang);
    // If a result is already displayed, instantly switch using cache or re-query in the chosen language.
    if (result && lastCheckedRef.current) {
      void runAnalysis(
        lastCheckedRef.current.text,
        lastCheckedRef.current.screenshot,
        nextLang,
        false
      );
    }
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
    setValidationError(null);
    setClipboardHint(null);
    const matchingSample = SAMPLE_MESSAGES.find((sample) => sample.text === value);
    setActiveSampleId(matchingSample?.id ?? null);
  };

  const handleScreenshotChange = (nextImage: UploadedScreenshot | null) => {
    setScreenshot(nextImage);
    setValidationError(null);
    if (nextImage) {
      setClipboardHint(null);
    }
  };

  const handleSelectSample = (sample: SampleMessage) => {
    setMessage(sample.text);
    setScreenshot(null);
    setActiveSampleId(sample.id);
    setValidationError(null);
    setClipboardHint(null);
    void runAnalysis(sample.text, null, language);
  };

  const handlePaste = async () => {
    setValidationError(null);
    try {
      if (!navigator.clipboard?.readText) {
        throw new Error('Clipboard unavailable');
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardHint('Clipboard is empty — paste manually into the box.');
        textareaRef.current?.focus();
        return;
      }
      handleMessageChange(text);
      setClipboardHint('Pasted from clipboard.');
    } catch {
      setClipboardHint('Press Ctrl+V / Cmd+V (or long-press) inside the box to paste.');
      textareaRef.current?.focus();
    }
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    resultCacheRef.current = null;
    lastCheckedRef.current = null;
    setMessage('');
    setScreenshot(null);
    setResult(null);
    setStatus('idle');
    setErrorMessage(null);
    setActiveSampleId(null);
    setCheckedAdviceIds([]);
    setValidationError(null);
    setClipboardHint(null);
    textareaRef.current?.focus();
  };

  const handleToggleAdvice = (adviceId: string) => {
    setCheckedAdviceIds((prev) =>
      prev.includes(adviceId) ? prev.filter((id) => id !== adviceId) : [...prev, adviceId]
    );
  };

  const currentKey = makeInputKey(message, screenshot);
  const hasStaleResult =
    result !== null &&
    (message.trim().length > 0 || screenshot !== null) &&
    lastCheckedRef.current !== null &&
    currentKey !== lastCheckedRef.current.inputKey;

  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <TopBar onNewCheck={handleClear} />

      <main
        id="checker"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-7 sm:px-6 sm:pt-10 lg:px-8"
      >
        <div className="mb-7 max-w-2xl sm:mb-8">
          <h1
            className="text-3xl font-bold tracking-tight text-ink sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {language === 'hi'
              ? 'कुछ ही सेकंड में संदिग्ध संदेश जांचें।'
              : 'Check a suspicious message in seconds.'}
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted sm:text-base">
            {language === 'hi'
              ? 'संदेश पेस्ट करें या स्क्रीनशॉट अपलोड करें और 0–100 जोखिम स्कोर, नियम जांच, चेतावनी संकेत और अगले कदम देखें।'
              : 'Paste a text or upload a screenshot to get a combined AI + rule-based risk score, verdict, red flags, and next steps.'}
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <MessageInputPanel
              message={message}
              onChange={handleMessageChange}
              screenshot={screenshot}
              onScreenshotChange={handleScreenshotChange}
              onScreenshotError={setValidationError}
              language={language}
              onLanguageChange={handleLanguageChange}
              onCheck={() => void runAnalysis(message, screenshot, language)}
              onSelectSample={handleSelectSample}
              onPaste={handlePaste}
              onClear={handleClear}
              isAnalyzing={status === 'analyzing'}
              validationError={validationError}
              clipboardHint={clipboardHint}
              activeSampleId={activeSampleId}
              hasStaleResult={hasStaleResult}
              textareaRef={textareaRef}
            />
          </div>

          <div className="scroll-mt-20 lg:col-span-7">
            <ResultCard
              result={result}
              status={status}
              errorMessage={errorMessage}
              language={language}
              onLanguageChange={handleLanguageChange}
              onRetry={() => void runAnalysis(message, screenshot, language)}
              checkedAdviceIds={checkedAdviceIds}
              onToggleAdvice={handleToggleAdvice}
              hasStaleResult={hasStaleResult}
              cardRef={resultCardRef}
            />
          </div>
        </div>

        <HowItWorks />
      </main>

      <footer className="border-t border-border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            <span className="font-medium text-ink-muted">ScamCheck</span>
            <span aria-hidden="true"> · </span>
            Results are an automated estimate, not a guarantee.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href="https://cybercrime.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline whitespace-nowrap"
            >
              Report fraud: cybercrime.gov.in
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="tel:1930"
              className="font-mono font-medium tabular-nums text-ink-muted hover:text-ink whitespace-nowrap"
            >
              Helpline 1930
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
