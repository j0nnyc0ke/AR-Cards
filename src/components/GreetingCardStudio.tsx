import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  CARD_ARTWORK_PATH,
  CARD_SIZE,
  QR_PRESETS,
  QrSizePreset,
  downloadA4SpreadPng,
  downloadBackCardPng,
  downloadCompositeCardPdf,
  downloadCompositeCardPng,
  generateQrDataUrl,
  getQrHostWarning,
} from '../lib/cardQr';

interface GreetingCardStudioProps {
  cardCode: string;
  arUrl: string;
  customHostUrl: string;
  onCustomHostUrlChange: (url: string) => void;
  onRegenerateQr: () => void;
  onLaunchArAndPlay: () => void;
}

type CardViewMode = 'spread' | 'front' | 'back';

const SIZE_ORDER: QrSizePreset[] = ['large', 'xlarge', 'stamp'];

function SeedPaperBackPreview() {
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between bg-white px-[10%] py-[9%] text-center text-[#141414]"
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      {/* Botanical wildflower sprout line drawing (borderless, matches front line-art style) */}
      <div className="flex flex-1 flex-col items-center justify-center">
        <svg
          viewBox="-130 -150 260 240"
          className="w-[48%] max-w-[180px] stroke-[#181818]"
          fill="none"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M-110 68 Q0 36 110 68" />
          <circle cx="-68" cy="72" r="2.6" fill="#181818" />
          <circle cx="-34" cy="62" r="2.2" fill="#181818" />
          <circle cx="-8" cy="76" r="2.4" fill="#181818" />
          <circle cx="22" cy="61" r="2.8" fill="#181818" />
          <circle cx="52" cy="74" r="2.2" fill="#181818" />
          <circle cx="78" cy="69" r="2.0" fill="#181818" />
          <path d="M0 50 C-4 5 10 -40 0 -92" />
          <path d="M2 6 C-42 4 -74 -22 -78 -56 C-36 -54 -8 -28 2 6" />
          <path d="M0 4 Q-34 -20 -64 -44" />
          <path d="M3 -18 C46 -22 76 -48 82 -82 C40 -78 12 -52 3 -18" />
          <path d="M3 -20 Q36 -44 68 -68" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-24"
              rx="11"
              ry="20"
              transform={`translate(0 -102) rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="-102" r="10" fill="#ffffff" />
          <circle cx="0" cy="-102" r="4" fill="#181818" />
          <path d="M-92 -116 L-89 -107 L-80 -104 L-89 -101 L-92 -92 L-95 -101 L-104 -104 L-95 -107 Z" />
          <path d="M96 -132 L99.5 -121.5 L110 -118 L99.5 -114.5 L96 -104 L92.5 -114.5 L82 -118 L92.5 -121.5 Z" />
          <path d="M72 -24 L74.2 -18.2 L80 -16 L74.2 -13.8 L72 -8 L69.8 -13.8 L64 -16 L69.8 -18.2 Z" />
          <path d="M-64 4 L-61.8 9.8 L-56 12 L-61.8 14.2 L-64 20 L-66.2 14.2 L-72 12 L-66.2 9.8 Z" />
        </svg>

        <h2 className="font-display mt-[4%] text-[clamp(0.85rem,1.9vw,1.65rem)] font-bold leading-[1.12] text-[#141414] [text-wrap:balance]">
          Plant me and
          <br />
          watch me grow
        </h2>

        <div aria-hidden="true" className="my-[4.5%] h-[1.5px] w-[42%] bg-[#262626]" />

        <p className="text-[clamp(0.22rem,0.34vw,0.32rem)] font-semibold tracking-[0.06em] text-[#1f1f1f]">
          THIS CARD IS PRINTED ON PLANTABLE SEED PAPER
        </p>

        <ol className="mt-[2.2%] space-y-[1%] text-[clamp(0.26rem,0.42vw,0.39rem)] leading-snug text-[#292929]">
          <li>1. Soak the paper in water until thoroughly moist.</li>
          <li>2. Cover lightly with ¼ inch of soil in a sunny spot.</li>
          <li>3. Keep damp daily and watch your flowers bloom.</li>
        </ol>
      </div>

      <p className="text-[clamp(0.35rem,0.58vw,0.56rem)] font-semibold tracking-[0.06em] text-[#404040]">
        MERRY BIRTHDAY · LONDON TO NEW YORK
      </p>
    </div>
  );
}

export function GreetingCardStudio({
  cardCode,
  arUrl,
  customHostUrl,
  onCustomHostUrlChange,
  onRegenerateQr,
  onLaunchArAndPlay,
}: GreetingCardStudioProps) {
  const [qrPreset, setQrPreset] = useState<QrSizePreset>('large');
  const [viewMode, setViewMode] = useState<CardViewMode>('spread');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingSpreadPng, setDownloadingSpreadPng] = useState(false);
  const [downloadingFront, setDownloadingFront] = useState(false);
  const [downloadingBack, setDownloadingBack] = useState(false);
  const [artLoaded, setArtLoaded] = useState(false);
  const [artError, setArtError] = useState(false);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(arUrl, 640, qrPreset === 'stamp' ? 'M' : 'H')
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [arUrl, qrPreset]);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadCompositeCardPdf(arUrl, cardCode, false, qrPreset);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadSpreadPng = async () => {
    setDownloadingSpreadPng(true);
    try {
      await downloadA4SpreadPng(arUrl, cardCode, qrPreset);
    } finally {
      setDownloadingSpreadPng(false);
    }
  };

  const handleDownloadFront = async () => {
    setDownloadingFront(true);
    try {
      await downloadCompositeCardPng(arUrl, cardCode, false, qrPreset);
    } finally {
      setDownloadingFront(false);
    }
  };

  const handleDownloadBack = async () => {
    setDownloadingBack(true);
    try {
      await downloadBackCardPng(cardCode, false);
    } finally {
      setDownloadingBack(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(arUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback noop if clipboard denied in sandbox
    }
  };

  const activePreset = QR_PRESETS[qrPreset];
  const hostWarning = getQrHostWarning(arUrl);

  const focusHostedUrlInput = () => {
    const el = document.getElementById('custom-host-url') as HTMLInputElement | null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  const frontContent = (
    <div
      className="relative h-full w-full overflow-hidden bg-white"
      style={{ aspectRatio: '3 / 4' }}
    >
      {!artError ? (
        <img
          src={CARD_ARTWORK_PATH}
          alt="Merry Birthday London to New York Greeting Card Front Artwork"
          referrerPolicy="no-referrer"
          onLoad={() => setArtLoaded(true)}
          onError={() => setArtError(true)}
          className="block h-full w-full select-none object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-slate-100 p-8 text-center text-slate-700">
          <div>
            <p className="font-display text-2xl font-bold">Merry Birthday</p>
            <p className="mt-1 text-sm">London to New York Greeting Card</p>
          </div>
        </div>
      )}

      {/* Clean white edge masks remove the original outer black ink frame */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3.52%] bg-white" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3.52%] bg-white" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[4.69%] bg-white" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[4.82%] bg-white" />

      {/* Tiny charming caption in the bottom-left white space */}
      <span
        className="pointer-events-none absolute z-10 text-[clamp(0.32rem,0.68vw,0.58rem)] font-medium leading-none text-[#333333] whitespace-nowrap"
        style={{ left: '5.47%', bottom: '1.6%' }}
      >
        colour me in 🙂
      </span>

      {/* Enlarged Seed-Paper Postage Stamp Backdrop + High-Contrast QR */}
      {qrDataUrl && (artLoaded || artError) && (
        <>
          {activePreset.drawBackdrop && (
            <div
              aria-hidden="true"
              style={{
                left: `${(activePreset.badge.x / CARD_SIZE.width) * 100}%`,
                top: `${(activePreset.badge.y / CARD_SIZE.height) * 100}%`,
                width: `${(activePreset.badge.w / CARD_SIZE.width) * 100}%`,
                height: `${(activePreset.badge.h / CARD_SIZE.height) * 100}%`,
              }}
              className="pointer-events-none absolute flex flex-col justify-end rounded-[6%] border-[2px] border-[#141414] bg-white pb-[2.6%] text-center shadow-[0_0_0_3px_#ffffff]"
            >
              <div className="pointer-events-none absolute inset-[2.5%] rounded-[4%] border border-dashed border-[#2b2b2b]" />
              <span className="relative z-10 text-[clamp(0.26rem,0.55vw,0.48rem)] font-bold leading-[1.15] tracking-wide text-[#141414]">
                SCAN TO WATCH
                <br />
                IT ANIMATE!
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onLaunchArAndPlay}
            title="Click or scan with a phone camera to open the animated 3D AR card & medley"
            style={{
              left: `${(activePreset.qr.x / CARD_SIZE.width) * 100}%`,
              top: `${(activePreset.qr.y / CARD_SIZE.height) * 100}%`,
              width: `${(activePreset.qr.size / CARD_SIZE.width) * 100}%`,
              height: `${(activePreset.qr.size / CARD_SIZE.height) * 100}%`,
            }}
            className="group absolute z-10 flex cursor-pointer items-center justify-center bg-white transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-amber-500"
          >
            <img
              src={qrDataUrl}
              alt="Scannable QR code linking to the animated 3D AR greeting card"
              className="h-full w-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </button>
        </>
      )}
    </div>
  );

  // True A4 Landscape Spread sheet (Back LEFT, Front RIGHT) — always used for printing!
  const a4SpreadSheet = (
    <div
      className="print-a4-spread relative grid w-full max-w-[780px] grid-cols-2 overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50"
      style={{ aspectRatio: '297 / 210' }}
    >
      {/* Subtle fold line guide on screen only + tiny print ticks at outer top/bottom edges */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none absolute inset-y-0 left-1/2 z-20 -translate-x-1/2 border-l border-dashed border-slate-300"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 z-20 h-[2.14%] -translate-x-1/2 border-l border-slate-300"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 z-20 h-[2.14%] -translate-x-1/2 border-l border-slate-300"
      />

      {/* LEFT A5 HALF: Back page ("Plant me and watch me grow") */}
      <div className="relative flex h-full w-full items-center justify-center px-[2.7%] py-[5.4%]">
        <span className="no-print pointer-events-none absolute left-3 top-2 z-20 text-[10px] font-medium tracking-wide text-slate-400">
          Back (A5 Left)
        </span>
        <div className="w-full" style={{ aspectRatio: '3 / 4' }}>
          <SeedPaperBackPreview />
        </div>
      </div>

      {/* RIGHT A5 HALF: Front page ("Merry Birthday", "colour me in 🙂", QR code) */}
      <div className="relative flex h-full w-full items-center justify-center px-[2.7%] py-[5.4%]">
        <span className="no-print pointer-events-none absolute right-3 top-2 z-20 text-[10px] font-medium tracking-wide text-slate-400">
          Front (A5 Right)
        </span>
        <div className="w-full" style={{ aspectRatio: '3 / 4' }}>
          {frontContent}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-64px)] w-full bg-[#0d162c] px-4 py-8 md:px-8 lg:px-10">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left: A4 Landscape Spread Preview (Back on Left, Front on Right) */}
        <div className="flex flex-col items-center gap-5 lg:col-span-8">
          <div className="no-print flex items-center gap-1 rounded-lg bg-white/8 p-1">
            {(
              [
                { id: 'spread', label: 'A4 Spread (Back | Front)' },
                { id: 'back', label: 'Zoom Back' },
                { id: 'front', label: 'Zoom Front' },
              ] as Array<{ id: CardViewMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Print always prints the full A4 landscape spread */}
          <div className="print-spread-wrapper flex w-full flex-col items-center">
            <div className={viewMode === 'spread' ? 'flex w-full justify-center' : 'hidden print:flex print:w-full print:justify-center'}>
              {a4SpreadSheet}
            </div>

            {viewMode === 'front' && (
              <div className="no-print w-full max-w-[460px] overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50">
                {frontContent}
              </div>
            )}

            {viewMode === 'back' && (
              <div
                className="no-print w-full max-w-[460px] overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50"
                style={{ aspectRatio: '3 / 4' }}
              >
                <SeedPaperBackPreview />
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls for A4 -> A5 Seed-Paper Print & QR */}
        <div className="no-print flex flex-col gap-6 lg:col-span-4 lg:pt-1">
          <div>
            <p className="text-xs font-medium tracking-wide text-amber-300">
              A4 Landscape Spread → Folded A5 Card
            </p>
            <h1 className="font-display mt-2 text-2xl font-bold leading-tight text-white [text-wrap:balance] md:text-3xl">
              Back on Left, Front on Right
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Formatted on a single A4 landscape sheet (297 × 210 mm) with printer-safe
              margins and tiny top/bottom fold ticks. Print at 100% scale, fold down the
              center, and you have a borderless A5 seed-paper card.
            </p>
          </div>

          {/* QR Size Selector */}
          <div className="space-y-2.5 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white">QR Code Size on A5 Front</span>
              <span className="font-mono text-amber-300 tabular-nums">
                {activePreset.printedInches}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-white/6 p-1">
              {SIZE_ORDER.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setQrPreset(key)}
                  className={`cursor-pointer rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    qrPreset === key
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {QR_PRESETS[key].label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">{activePreset.description}</p>
          </div>

          {/* Private Preview / Google Login Warning */}
          {hostWarning && (
            <div
              role="alert"
              className={`flex flex-col gap-2 rounded-lg border px-3.5 py-3 text-xs leading-relaxed ${
                hostWarning.severity === 'error'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-100'
                  : 'border-sky-400/35 bg-sky-500/10 text-sky-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    hostWarning.severity === 'error' ? 'text-amber-300' : 'text-sky-300'
                  }`}
                />
                <div className="space-y-1">
                  <p className="font-semibold text-white">{hostWarning.title}</p>
                  <p className="text-[11px] leading-relaxed opacity-90">{hostWarning.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={focusHostedUrlInput}
                className="self-start cursor-pointer pl-6 text-[11px] font-semibold text-amber-300 underline underline-offset-2 transition-colors hover:text-amber-200"
              >
                Paste a public Hosted URL →
              </button>
            </div>
          )}

          {/* Downloads & Print */}
          <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf || !qrDataUrl}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
            >
              <FileDown className="h-4 w-4 shrink-0" />
              {downloadingPdf ? 'Generating A4 Spread PDF...' : 'Download A4 Spread PDF'}
            </button>

            <button
              type="button"
              onClick={handleDownloadSpreadPng}
              disabled={downloadingSpreadPng || !qrDataUrl}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/14 disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" />
              {downloadingSpreadPng ? 'Saving 300 DPI PNG...' : 'Download A4 Spread PNG'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5 shrink-0" />
                Print A4 Spread
              </button>
              <button
                type="button"
                onClick={onLaunchArAndPlay}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                Preview Scan
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handleDownloadBack}
                disabled={downloadingBack}
                className="cursor-pointer text-xs font-medium text-slate-300 transition-colors hover:text-amber-300"
              >
                {downloadingBack ? 'Saving Back...' : 'Save Back PNG only'}
              </button>
              <button
                type="button"
                onClick={handleDownloadFront}
                disabled={downloadingFront || !qrDataUrl}
                className="cursor-pointer text-xs font-medium text-slate-300 transition-colors hover:text-amber-300"
              >
                {downloadingFront ? 'Saving Front...' : 'Save Front PNG only'}
              </button>
            </div>
          </div>

          {/* Hosted Link & QR ID */}
          <div className="space-y-2.5 border-t border-white/10 pt-5">
            <div className="space-y-1.5">
              <label
                htmlFor="custom-host-url"
                className="block text-xs font-medium text-slate-300"
              >
                Hosted URL (paste your public link — avoids Google login)
              </label>
              <input
                id="custom-host-url"
                type="url"
                value={customHostUrl}
                onChange={(e) => onCustomHostUrlChange(e.target.value)}
                placeholder="https://your-name.github.io/merry-50th/"
                className={`w-full rounded-lg border bg-black/30 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none ${
                  hostWarning?.severity === 'error'
                    ? 'border-amber-400/60 focus:border-amber-300'
                    : 'border-white/15 focus:border-amber-400'
                }`}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Active QR Card ID</span>
              <span className="font-mono text-slate-200 tabular-nums">{cardCode}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-300">
                {arUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 cursor-pointer rounded px-2 py-1 text-xs font-medium text-amber-300 transition-colors hover:bg-white/10"
              >
                {copied ? (
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" /> Copied
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={onRegenerateQr}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-amber-300"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate new random QR link
            </button>
          </div>

          <div className="flex items-start gap-3 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              Print the PDF on A4 landscape at <strong className="text-slate-200">100% / Actual Size</strong>{' '}
              (do not “Fit to page”), then fold cleanly along the tiny center ticks.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
