import { useRef, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react';
import { ClipboardPaste, ImagePlus, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import { SAMPLE_MESSAGES } from '../lib/scamAnalyzer';
import type { AllowedImageMime, OutputLanguage, SampleMessage, UploadedScreenshot } from '../types';

const ALLOWED_TYPES: AllowedImageMime[] = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SCREENSHOT_BYTES = 3 * 1024 * 1024;

interface MessageInputPanelProps {
  message: string;
  onChange: (value: string) => void;
  screenshot: UploadedScreenshot | null;
  onScreenshotChange: (file: UploadedScreenshot | null) => void;
  onScreenshotError: (error: string | null) => void;
  language: OutputLanguage;
  onLanguageChange: (lang: OutputLanguage) => void;
  onCheck: () => void;
  onSelectSample: (sample: SampleMessage) => void;
  onPaste: () => void;
  onClear: () => void;
  isAnalyzing: boolean;
  validationError: string | null;
  clipboardHint: string | null;
  activeSampleId: string | null;
  hasStaleResult: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MessageInputPanel({
  message,
  onChange,
  screenshot,
  onScreenshotChange,
  onScreenshotError,
  language,
  onLanguageChange,
  onCheck,
  onSelectSample,
  onPaste,
  onClear,
  isAnalyzing,
  validationError,
  clipboardHint,
  activeSampleId,
  hasStaleResult,
  textareaRef,
}: MessageInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      onCheck();
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset value so re-selecting the same file still triggers onChange.
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type as AllowedImageMime)) {
      onScreenshotError('Please upload a PNG, JPG, or WebP screenshot.');
      return;
    }

    if (file.size > MAX_SCREENSHOT_BYTES) {
      onScreenshotError('Screenshot is too large (maximum 3 MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        onScreenshotError('Could not read the selected image. Please try another file.');
        return;
      }
      const dataBase64 = dataUrl.slice(commaIndex + 1);
      onScreenshotError(null);
      onScreenshotChange({
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type as AllowedImageMime,
        dataBase64,
        previewUrl: dataUrl,
      });
    };
    reader.onerror = () => {
      onScreenshotError('Could not read the selected image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const charCount = message.length;

  return (
    <section
      aria-label="Suspicious message input"
      className="flex flex-col rounded-2xl border border-border-hairline bg-surface p-5 sm:p-6"
    >
      {/* Header Row + Hindi/English Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <label htmlFor="suspicious-message" className="text-sm font-semibold text-ink">
          {language === 'hi' ? 'जांच के लिए संदेश' : 'Message to inspect'}
        </label>

        <div
          role="group"
          aria-label="Result language"
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            aria-pressed={language === 'en'}
            className={`min-h-[32px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'en'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('hi')}
            aria-pressed={language === 'hi'}
            className={`min-h-[32px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'hi'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Paste / Upload / Clear Controls */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onPaste}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border-hairline bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-slate-300 hover:text-ink active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          Paste text
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-border-hairline bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-slate-300 hover:text-ink active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
          {screenshot ? 'Change screenshot' : 'Upload screenshot'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Upload suspicious message screenshot"
        />

        {(message.length > 0 || screenshot !== null) && (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-ink whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      <textarea
        ref={textareaRef}
        id="suspicious-message"
        value={message}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          language === 'hi'
            ? 'संदिग्ध SMS, ईमेल, WhatsApp संदेश पेस्ट करें या नीचे स्क्रीनशॉट अपलोड करें…'
            : 'Paste a suspicious SMS, email, WhatsApp, or DM — or upload a screenshot…'
        }
        rows={6}
        aria-invalid={Boolean(validationError)}
        aria-describedby={validationError ? 'message-error' : 'message-helper'}
        className="w-full flex-1 resize-y rounded-xl border border-border-hairline bg-surface-subtle p-4 text-[15px] leading-relaxed text-ink placeholder:text-ink-subtle transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-blue-100 sm:min-h-[175px]"
      />

      {/* Uploaded Screenshot Preview */}
      {screenshot && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-border-hairline bg-surface-subtle p-2.5">
          <img
            src={screenshot.previewUrl}
            alt="Uploaded screenshot preview"
            className="h-14 w-14 shrink-0 rounded-lg border border-border-hairline object-cover bg-surface"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">{screenshot.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-ink-subtle">
              <span>{formatFileSize(screenshot.sizeBytes)}</span>
              <span aria-hidden="true">·</span>
              <span>{screenshot.mimeType.replace('image/', '').toUpperCase()}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onScreenshotChange(null)}
            aria-label="Remove screenshot"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-slate-200/70 hover:text-scam-ink"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mt-2.5 flex min-h-[20px] items-center justify-between gap-3 text-xs">
        {validationError ? (
          <p id="message-error" role="alert" className="inline-flex items-center gap-1.5 font-medium text-scam-ink">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        ) : clipboardHint ? (
          <p id="message-helper" className="text-ink-muted">
            {clipboardHint}
          </p>
        ) : (
          <p id="message-helper" className="text-ink-subtle">
            {hasStaleResult
              ? 'Input changed — tap Check to update the score'
              : 'PNG, JPG, or WebP up to 3 MB · Ctrl+Enter to check'}
          </p>
        )}

        <span className="font-mono text-[11px] tabular-nums text-ink-subtle whitespace-nowrap shrink-0">
          {charCount} chars
        </span>
      </div>

      <button
        type="button"
        onClick={onCheck}
        disabled={isAnalyzing}
        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-[15px] font-semibold text-white transition-all hover:bg-primary-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isAnalyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{language === 'hi' ? 'जांच जारी है…' : 'Checking…'}</span>
          </>
        ) : (
          <span>{language === 'hi' ? 'जांचें (Check)' : 'Check'}</span>
        )}
      </button>

      {/* 4 Demo Sample Messages */}
      <div className="mt-5 border-t border-border-hairline pt-4">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-ink-subtle">
          <span className="font-medium text-ink-muted">
            {language === 'hi' ? 'डेमो संदेश आज़माएँ (4)' : 'Try a demo sample (4)'}
          </span>
          <span className="whitespace-nowrap shrink-0">
            {language === 'hi' ? 'एक टैप में जांचें' : 'One tap fills & checks'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {SAMPLE_MESSAGES.map((sample) => {
            const isSelected = activeSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                className={`flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors active:scale-[0.98] ${
                  isSelected
                    ? 'border-primary bg-blue-50/70 text-ink'
                    : 'border-border-hairline bg-surface-subtle text-ink hover:border-slate-300 hover:bg-slate-100/70'
                }`}
              >
                <span className="w-full truncate text-xs font-semibold text-ink">
                  {sample.label}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-subtle whitespace-nowrap">
                  <span>{sample.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{sample.expectedVerdict}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
