import { useEffect, useState } from 'react';
import {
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
  downloadBackCardPng,
  downloadCompositeCardPdf,
  downloadCompositeCardPng,
  generateQrDataUrl,
} from '../lib/cardQr';

interface GreetingCardStudioProps {
  cardCode: string;
  arUrl: string;
  customHostUrl: string;
  onCustomHostUrlChange: (url: string) => void;
  onRegenerateQr: () => void;
  onLaunchArAndPlay: () => void;
}

type CardSide = 'front' | 'back' | 'both';

const SIZE_ORDER: QrSizePreset[] = ['large', 'xlarge', 'stamp'];

function SeedPaperBackPreview({ goldFrame }: { goldFrame: boolean }) {
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between bg-white px-[10%] py-[9%] text-center text-[#141414]"
      style={{ fontFamily: 'var(--font-sans)' }}
    >
      {/* Matching crisp hairline border */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[3.4%] ${
          goldFrame ? 'border-[3px] border-[#c8962e]' : 'border-[2px] border-[#1b1b1b]'
        }`}
      >
        {goldFrame && (
          <div className="absolute inset-[4px] border border-[#e6c268]" />
        )}
      </div>

      {/* Botanical wildflower sprout line drawing (matches front line-art style) */}
      <div className="flex flex-1 flex-col items-center justify-center">
        <svg
          viewBox="-130 -150 260 240"
          className="w-[48%] max-w-[200px] stroke-[#181818]"
          fill="none"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Soil mound */}
          <path d="M-110 68 Q0 36 110 68" />
          <circle cx="-68" cy="72" r="2.6" fill="#181818" />
          <circle cx="-34" cy="62" r="2.2" fill="#181818" />
          <circle cx="-8" cy="76" r="2.4" fill="#181818" />
          <circle cx="22" cy="61" r="2.8" fill="#181818" />
          <circle cx="52" cy="74" r="2.2" fill="#181818" />
          <circle cx="78" cy="69" r="2.0" fill="#181818" />

          {/* Main stem */}
          <path d="M0 50 C-4 5 10 -40 0 -92" />

          {/* Left leaf */}
          <path d="M2 6 C-42 4 -74 -22 -78 -56 C-36 -54 -8 -28 2 6" />
          <path d="M0 4 Q-34 -20 -64 -44" />

          {/* Right leaf */}
          <path d="M3 -18 C46 -22 76 -48 82 -82 C40 -78 12 -52 3 -18" />
          <path d="M3 -20 Q36 -44 68 -68" />

          {/* Wildflower petals */}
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

          {/* Little stars echoing front card artwork */}
          <path d="M-92 -116 L-89 -107 L-80 -104 L-89 -101 L-92 -92 L-95 -101 L-104 -104 L-95 -107 Z" />
          <path d="M96 -132 L99.5 -121.5 L110 -118 L99.5 -114.5 L96 -104 L92.5 -114.5 L82 -118 L92.5 -121.5 Z" />
          <path d="M72 -24 L74.2 -18.2 L80 -16 L74.2 -13.8 L72 -8 L69.8 -13.8 L64 -16 L69.8 -18.2 Z" />
          <path d="M-64 4 L-61.8 9.8 L-56 12 L-61.8 14.2 L-64 20 L-66.2 14.2 L-72 12 L-66.2 9.8 Z" />
        </svg>

        <h2 className="font-display mt-[4%] text-[clamp(1.35rem,3vw,2.15rem)] font-bold leading-[1.12] text-[#141414] [text-wrap:balance]">
          Plant me and
          <br />
          watch me grow
        </h2>

        <div aria-hidden="true" className="my-[5%] h-[1.5px] w-[42%] bg-[#262626]" />

        <p className="text-[clamp(0.55rem,0.95vw,0.68rem)] font-semibold tracking-[0.06em] text-[#1f1f1f]">
          THIS CARD IS PRINTED ON PLANTABLE SEED PAPER
        </p>

        <ol className="mt-[4%] space-y-[2.2%] text-[clamp(0.68rem,1.25vw,0.88rem)] leading-snug text-[#292929]">
          <li>1. Soak the paper in water until thoroughly moist.</li>
          <li>2. Cover lightly with ¼ inch of soil in a sunny spot.</li>
          <li>3. Keep damp daily and watch your flowers bloom.</li>
        </ol>
      </div>

      <p className="text-[clamp(0.52rem,0.9vw,0.68rem)] font-semibold tracking-[0.06em] text-[#404040]">
        MERRY 50th · LONDON TO NEW YORK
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
  const [side, setSide] = useState<CardSide>('front');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [goldFrame, setGoldFrame] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadingBack, setDownloadingBack] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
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

  const handleDownloadFront = async () => {
    setDownloading(true);
    try {
      await downloadCompositeCardPng(arUrl, cardCode, goldFrame, qrPreset);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadBack = async () => {
    setDownloadingBack(true);
    try {
      await downloadBackCardPng(cardCode, goldFrame);
    } finally {
      setDownloadingBack(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadCompositeCardPdf(arUrl, cardCode, goldFrame, qrPreset);
    } finally {
      setDownloadingPdf(false);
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

  const frontSheet = (
    <div
      className={`print-card-sheet relative w-full overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50 transition-all ${
        side === 'both' ? 'max-w-[380px]' : 'max-w-[520px]'
      } ${goldFrame ? 'ring-4 ring-amber-400/90 ring-offset-2 ring-offset-[#0d162c]' : ''}`}
      style={{ aspectRatio: '3 / 4' }}
    >
      {!artError ? (
        <img
          src={CARD_ARTWORK_PATH}
          alt="Merry 50th London to New York Greeting Card Front Artwork"
          referrerPolicy="no-referrer"
          onLoad={() => setArtLoaded(true)}
          onError={() => setArtError(true)}
          className="block h-full w-full select-none object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-slate-100 p-8 text-center text-slate-700">
          <div>
            <p className="font-display text-2xl font-bold">Merry 50th</p>
            <p className="mt-1 text-sm">London to New York Greeting Card</p>
          </div>
        </div>
      )}

      {goldFrame && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[2.3%] border-[3px] border-[#c8962e]"
        >
          <div className="absolute inset-[3px] border border-[#e6c268]" />
        </div>
      )}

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
              className="pointer-events-none absolute flex flex-col justify-end rounded-[6%] border-[2.5px] border-[#141414] bg-white pb-[2.8%] text-center shadow-[0_0_0_4px_#ffffff]"
            >
              <div className="pointer-events-none absolute inset-[2.5%] rounded-[4%] border border-dashed border-[#2b2b2b]" />
              <span className="relative z-10 text-[clamp(0.42rem,0.9vw,0.62rem)] font-bold leading-[1.15] tracking-wide text-[#141414]">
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

  const backSheet = (
    <div
      className={`print-card-sheet print-card-page-break relative w-full overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50 transition-all ${
        side === 'both' ? 'max-w-[380px]' : 'max-w-[520px]'
      } ${goldFrame ? 'ring-4 ring-amber-400/90 ring-offset-2 ring-offset-[#0d162c]' : ''}`}
      style={{ aspectRatio: '3 / 4' }}
    >
      <SeedPaperBackPreview goldFrame={goldFrame} />
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-64px)] w-full bg-[#0d162c] px-4 py-8 md:px-8 lg:px-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left: Card Preview (Front / Back / Side-by-Side) */}
        <div className="flex flex-col items-center gap-5 lg:col-span-7">
          {/* Interactive side switcher */}
          <div className="no-print flex items-center gap-1 rounded-lg bg-white/8 p-1">
            {(
              [
                { id: 'front', label: 'Front' },
                { id: 'back', label: 'Back (Seed Paper)' },
                { id: 'both', label: 'Side by Side' },
              ] as Array<{ id: CardSide; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSide(opt.id)}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  side === opt.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            className={`print-card-container flex w-full items-start justify-center gap-5 ${
              side === 'both' ? 'flex-col items-center sm:flex-row' : ''
            }`}
          >
            {/* Always render both pages in print mode; toggle screen visibility cleanly */}
            <div className={side === 'back' ? 'hidden print:flex print:justify-center' : 'flex w-full justify-center'}>
              {frontSheet}
            </div>
            <div className={side === 'front' ? 'hidden print:flex print:justify-center' : 'flex w-full justify-center'}>
              {backSheet}
            </div>
          </div>
        </div>

        {/* Right: Seed-paper QR controls + 2-page PDF / PNG / Print */}
        <div className="no-print flex flex-col gap-6 lg:col-span-5 lg:pt-2">
          <div>
            <p className="text-xs font-medium tracking-wide text-amber-300">
              Seed-Paper Ready · Front &amp; Back
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-white [text-wrap:balance]">
              Larger QR Code &amp; Plantable Card Back
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Tuned for speckled seed paper using high (30%) error correction, crisp pure
              black ink, and a bold quiet zone so phone cameras still scan effortlessly.
              Page 2 prints the matching back reading “Plant me and watch me grow”.
            </p>
          </div>

          {/* QR Size Selector for Speckled Seed Paper */}
          <div className="space-y-2.5 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white">QR Code Size on 5×7 in Card</span>
              <span className="font-mono text-amber-300 tabular-nums">
                {activePreset.printedInches} square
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

          <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf || !qrDataUrl}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
            >
              <FileDown className="h-4 w-4 shrink-0" />
              {downloadingPdf
                ? 'Generating 2-Page PDF...'
                : 'Download 2-Page PDF (Front & Back)'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownloadFront}
                disabled={downloading || !qrDataUrl}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/14 disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                {downloading ? 'Saving...' : 'Front PNG'}
              </button>
              <button
                type="button"
                onClick={handleDownloadBack}
                disabled={downloadingBack}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-medium text-white transition-colors hover:bg-white/14 disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                {downloadingBack ? 'Saving...' : 'Back PNG'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <Printer className="h-4 w-4 shrink-0" />
                Print Both Sides
              </button>
              <button
                type="button"
                onClick={onLaunchArAndPlay}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                Preview Scan
              </button>
            </div>
          </div>

          <div className="space-y-4 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">Gold Foil Print Border</p>
                <p className="text-xs text-slate-400">
                  Add a subtle double gold frame on both front and back
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={goldFrame}
                onClick={() => setGoldFrame((g) => !g)}
                className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${
                  goldFrame ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block h-5 w-5 translate-y-1 rounded-full bg-slate-950 transition-transform ${
                    goldFrame ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="custom-host-url"
                  className="block text-xs font-medium text-slate-300"
                >
                  Hosted URL (optional — paste your live public link)
                </label>
                <input
                  id="custom-host-url"
                  type="url"
                  value={customHostUrl}
                  onChange={(e) => onCustomHostUrlChange(e.target.value)}
                  placeholder="https://your-card.netlify.app"
                  className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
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
          </div>

          <div className="flex items-start gap-3 border-t border-white/10 pt-4 text-xs leading-relaxed text-slate-400">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              For best results on speckled seed paper, keep the default{' '}
              <strong className="text-slate-200">Seed Paper Large</strong> (or{' '}
              <strong className="text-slate-200">Extra Large</strong>) size and print at
              100% scale on 5 × 7 inch stock.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
