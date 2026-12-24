import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Music,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CameraPreset,
  LightingMood,
  LondonNycScene,
} from '../scene/LondonNycScene';
import { MedleySection } from '../lib/medleyAudio';

interface ArSceneViewportProps {
  isPlaying: boolean;
  muted: boolean;
  volume: number;
  currentSection: MedleySection;
  showAutoplayPrompt: boolean;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onFireworkTrigger: () => void;
  registerSceneFirework: (fn: () => void) => void;
}

const MOODS: Array<{ id: LightingMood; label: string }> = [
  { id: 'twilight', label: 'Twilight' },
  { id: 'starry', label: 'Christmas Night' },
  { id: 'morning', label: 'Morning' },
];

const CAMERAS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'hero', label: 'Card View' },
  { id: 'cockpit', label: 'Bunnies' },
  { id: 'london', label: 'London' },
  { id: 'liberty', label: 'New York' },
  { id: 'orbit', label: 'Orbit' },
];

export function ArSceneViewport({
  isPlaying,
  muted,
  volume,
  currentSection,
  showAutoplayPrompt,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
  onFireworkTrigger,
  registerSceneFirework,
}: ArSceneViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<LondonNycScene | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [mood, setMood] = useState<LightingMood>('twilight');
  const [camera, setCamera] = useState<CameraPreset>('hero');
  const [arActive, setArActive] = useState(false);
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [arNotice, setArNotice] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  // Initialize Three.js scene once in dedicated mount ref
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new LondonNycScene(el, (lost) => setContextLost(lost));
    sceneRef.current = engine;
    registerSceneFirework(() => engine.triggerCheerAndFireworks());

    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, [registerSceneFirework]);

  // Keyboard shortcut 'H' to collapse/expand bottom control dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLInputElement)) {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const handleMood = (m: LightingMood) => {
    setMood(m);
    sceneRef.current?.setLightingMood(m);
  };

  const handleCamera = (c: CameraPreset) => {
    setCamera(c);
    sceneRef.current?.setCameraPreset(c);
  };

  const handleCheer = () => {
    sceneRef.current?.triggerCheerAndFireworks();
    onFireworkTrigger();
  };

  const handleToggleAr = async () => {
    setArNotice(null);
    if (arActive) {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      setHasCameraStream(false);
      if (videoRef.current) videoRef.current.srcObject = null;
      setArActive(false);
      sceneRef.current?.setArMode(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setArNotice('Camera AR is unavailable on this browser. Showing transparent tabletop view.');
      setHasCameraStream(false);
      setArActive(true);
      sceneRef.current?.setArMode(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setHasCameraStream(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setArActive(true);
      sceneRef.current?.setArMode(true);
    } catch {
      setArNotice('Camera access declined. Showing AR floating preview mode instead.');
      setHasCameraStream(false);
      setArActive(true);
      sceneRef.current?.setArMode(true);
    }
  };

  return (
    <div className="relative h-[calc(100vh-64px)] w-full overflow-hidden bg-[#0b1326]">
      {/* Live Camera Passthrough Layer (visible behind transparent WebGL when AR mode is active) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
          arActive ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Subtle room backdrop fallback if camera stream unavailable in AR mode */}
      {arActive && !hasCameraStream && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,_#24355a_0%,_#0d1526_70%)]"
        />
      )}

      {/* Isolated Three.js WebGL Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1326]/90 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-slate-900 p-6 text-white">
            <h2 className="font-display text-xl font-bold">3D View Paused</h2>
            <p className="mt-2 text-sm text-slate-300">
              Graphics context was reset. Reload or return to the card view to continue.
            </p>
          </div>
        </div>
      )}

      {/* Discreet AR Camera Notice */}
      {arNotice && (
        <div className="pointer-events-auto absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-lg border border-amber-300/30 bg-[#0d162c]/95 px-4 py-2 text-xs text-amber-100 shadow-lg">
          {arNotice}
        </div>
      )}

      {/* QR Scan Autoplay Unlock Banner (only when browser blocked autoplay after scanning ?play=1) */}
      {showAutoplayPrompt && !isPlaying && (
        <div className="pointer-events-auto absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => {
              onTogglePlay();
              sceneRef.current?.triggerCheerAndFireworks();
            }}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-300/60 bg-[#0b1326]/95 px-6 py-4 text-left text-white shadow-2xl shadow-black/60 transition-transform hover:scale-[1.03]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950">
              <Play className="h-5 w-5 fill-current pl-0.5" />
            </span>
            <span>
              <span className="font-display block text-base font-bold">
                Tap to Play Medley &amp; Fireworks
              </span>
              <span className="block text-xs text-slate-300">
                Merry Christmas &amp; Happy Birthday Mashup
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Top-Left Subtle Now Playing Caption (no pills, no backdrop-filter over WebGL) */}
      {isPlaying && (
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-lg bg-[#0b1326]/80 px-3 py-1.5 text-xs text-amber-200 border border-white/10">
          <Music className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{currentSection}</span>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (solid/rgba backing, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex w-full max-w-[min(940px,94vw)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="pointer-events-auto mb-1.5 flex cursor-pointer items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#0b1326]/90 px-3.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:text-white whitespace-nowrap"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Show Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2.5 rounded-xl border border-white/15 bg-[#0b1326]/92 px-4 py-3 shadow-2xl shadow-black/50">
            {/* Audio Medley Controls */}
            <div className="flex items-center gap-2 pr-2 sm:border-r sm:border-white/12">
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" /> Pause Medley
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" /> Play Medley
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                aria-label="Medley volume"
                className="medley-slider hidden w-16 sm:block"
              />
            </div>

            {/* Camera Views */}
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
              {CAMERAS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCamera(c.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    camera === c.id
                      ? 'bg-white/18 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Lighting Moods */}
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleMood(m.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mood === m.id
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Actions: Fireworks/Roll & AR Camera Passthrough */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCheer}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/15 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Barrel Roll &amp; Fireworks
              </button>
              <button
                type="button"
                onClick={handleToggleAr}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  arActive
                    ? 'border-amber-400/70 bg-amber-400/20 text-amber-200'
                    : 'border-white/15 bg-white/8 text-white hover:bg-white/15'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                {arActive ? 'Exit AR Camera' : 'AR Camera'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
