import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GreetingCardStudio } from './components/GreetingCardStudio';
import { ArSceneViewport } from './components/ArSceneViewport';
import { MedleyAudioEngine, MedleySection } from './lib/medleyAudio';
import { buildCardArUrl, generateRandomCardCode } from './lib/cardQr';

type AppTab = 'animate' | 'card';

export default function App() {
  const initialParams = useMemo(() => {
    if (typeof window === 'undefined') {
      return { tab: 'animate' as AppTab, playRequested: false, code: generateRandomCardCode() };
    }
    const sp = new URLSearchParams(window.location.search);
    const viewParam = sp.get('view');
    const playParam = sp.get('p') === '1' || sp.get('play') === '1';
    const cardParam = sp.get('c') ?? sp.get('card');
    return {
      tab: viewParam === 'card' ? 'card' : ('animate' as AppTab),
      playRequested: playParam,
      code: cardParam && cardParam.length >= 3 ? cardParam : generateRandomCardCode(),
    };
  }, []);

  const [tab, setTab] = useState<AppTab>(initialParams.tab);
  const [cardCode, setCardCode] = useState<string>(initialParams.code);
  const [customHostUrl, setCustomHostUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [currentSection, setCurrentSection] = useState<MedleySection>('Intro Sparkle');
  const [showAutoplayPrompt, setShowAutoplayPrompt] = useState(initialParams.playRequested);

  const audioRef = useRef<MedleyAudioEngine | null>(null);
  const sceneFireworkRef = useRef<(() => void) | null>(null);

  const arUrl = useMemo(
    () => buildCardArUrl(cardCode, customHostUrl),
    [cardCode, customHostUrl]
  );

  useEffect(() => {
    const engine = new MedleyAudioEngine();
    engine.onSectionChange((sec) => setCurrentSection(sec));
    engine.onFireworkBeat(() => sceneFireworkRef.current?.());
    audioRef.current = engine;

    // Attempt autoplay automatically if scanned via QR (?play=1)
    if (initialParams.playRequested) {
      engine.play().then((started) => {
        if (started) {
          setIsPlaying(true);
          setShowAutoplayPrompt(false);
        } else {
          setShowAutoplayPrompt(true);
        }
      });
    }

    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, [initialParams.playRequested]);

  const registerSceneFirework = useCallback((fn: () => void) => {
    sceneFireworkRef.current = fn;
  }, []);

  const handleTogglePlay = async () => {
    const engine = audioRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      const ok = await engine.play();
      setIsPlaying(ok);
      if (ok) setShowAutoplayPrompt(false);
    }
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    if (v > 0 && muted) {
      setMuted(false);
      audioRef.current?.setMuted(false);
    }
    audioRef.current?.setVolume(v);
  };

  const handleFireworkTrigger = () => {
    audioRef.current?.playCheerChime();
  };

  const handleLaunchArAndPlay = async () => {
    setTab('animate');
    const engine = audioRef.current;
    if (engine && !isPlaying) {
      const ok = await engine.play();
      setIsPlaying(ok);
      if (ok) setShowAutoplayPrompt(false);
    }
    window.setTimeout(() => {
      sceneFireworkRef.current?.();
    }, 350);
  };

  const handleRegenerateQr = () => {
    setCardCode(generateRandomCardCode());
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0b1326] text-slate-100">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="no-print flex h-16 shrink-0 items-center justify-between gap-8 border-b border-white/10 bg-[#0b1326] px-5 md:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setTab('animate');
          }}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          Merry Birthday
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setTab('animate')}
            className={`cursor-pointer border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              tab === 'animate'
                ? 'border-amber-400 text-white'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            3D AR View
          </button>
          <button
            type="button"
            onClick={() => setTab('card')}
            className={`cursor-pointer border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
              tab === 'card'
                ? 'border-amber-400 text-white'
                : 'border-transparent text-slate-300 hover:text-white'
            }`}
          >
            Card &amp; QR Code
          </button>
        </nav>

        <div className="flex shrink-0 items-center">
          {tab === 'animate' ? (
            <button
              type="button"
              onClick={() => setTab('card')}
              className="cursor-pointer rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              Get QR Card
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLaunchArAndPlay}
              className="cursor-pointer rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              Watch It Animate
            </button>
          )}
        </div>
      </header>

      <main className="flex-1">
        {tab === 'animate' ? (
          <ArSceneViewport
            isPlaying={isPlaying}
            muted={muted}
            volume={volume}
            currentSection={currentSection}
            showAutoplayPrompt={showAutoplayPrompt}
            onTogglePlay={handleTogglePlay}
            onToggleMute={handleToggleMute}
            onVolumeChange={handleVolumeChange}
            onFireworkTrigger={handleFireworkTrigger}
            registerSceneFirework={registerSceneFirework}
          />
        ) : (
          <GreetingCardStudio
            cardCode={cardCode}
            arUrl={arUrl}
            customHostUrl={customHostUrl}
            onCustomHostUrlChange={setCustomHostUrl}
            onRegenerateQr={handleRegenerateQr}
            onLaunchArAndPlay={handleLaunchArAndPlay}
          />
        )}
      </main>
    </div>
  );
}
