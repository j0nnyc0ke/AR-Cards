// Procedural Web Audio API synthesizer composing a joyful Pixar-style
// "We Wish You a Merry Christmas" x "Happy Birthday to You" music-box medley & mashup!

export type MedleySection =
  | 'Intro Sparkle'
  | 'We Wish You a Merry Christmas'
  | 'Transatlantic Sleigh Bridge'
  | 'Happy Birthday to You'
  | 'Christmas & Birthday Mashup Finale';

interface NoteEvent {
  time: number; // beats
  midi: number;
  dur: number;  // beats
  vel: number;
  voice: 'celesta' | 'pad' | 'bass' | 'bellCounter';
}

const MIDI_TO_HZ = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Note helpers (in C Major / F Major warm festive music-box range)
const N: Record<string, number> = {
  C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58, B3: 59,
  C4: 60, D4: 62, E4: 64, F4: 65, Fs4: 66, G4: 67, A4: 69, Bb4: 70, B4: 71,
  C5: 72, D5: 74, E5: 76, F5: 77, Fs5: 78, G5: 79, A5: 81, Bb5: 82, B5: 83,
  C6: 84, D6: 86, E6: 88, F6: 89, G6: 91,
};

function buildMedleyScore(): {
  events: NoteEvent[];
  sleighBeats: number[];
  sections: Array<{ beat: number; label: MedleySection }>;
  totalBeats: number;
} {
  const events: NoteEvent[] = [];
  const sleighBeats: number[] = [];
  const sections: Array<{ beat: number; label: MedleySection }> = [];

  const add = (
    beat: number,
    midi: number,
    dur: number,
    vel = 0.7,
    voice: NoteEvent['voice'] = 'celesta'
  ) => {
    events.push({ time: beat, midi, dur, vel, voice });
  };

  const addChord = (beat: number, midis: number[], dur: number, vel = 0.22) => {
    midis.forEach((m) => add(beat, m, dur, vel, 'pad'));
    add(beat, midis[0] - 12, dur, vel * 1.15, 'bass');
  };

  let t = 0;

  // 1. Magical Twinkling Intro (6 beats)
  sections.push({ beat: t, label: 'Intro Sparkle' });
  const arp = [N.C5, N.E5, N.G5, N.B5, N.C6, N.E6, N.G6];
  arp.forEach((m, i) => add(t + i * 0.4, m, 1.8, 0.42 + i * 0.04, 'celesta'));
  addChord(t, [N.C4, N.E4, N.G4, N.B4], 5.5, 0.16);
  t += 6;

  // 2. "We Wish You a Merry Christmas" (24 beats, lively waltz 3/4 feel)
  sections.push({ beat: t, label: 'We Wish You a Merry Christmas' });
  const merryStart = t;
  // Pickup "We"
  add(t, N.C5, 0.9, 0.75);
  // "Wish you a mer-ry"
  add(t + 1, N.F5, 0.9, 0.85);
  add(t + 2, N.F5, 0.45, 0.65);
  add(t + 2.5, N.G5, 0.45, 0.68);
  add(t + 3, N.F5, 0.45, 0.65);
  add(t + 3.5, N.E5, 0.45, 0.62);
  addChord(t + 1, [N.F4, N.A4, N.C5], 2.9, 0.2);

  // "Christ-mas! We"
  add(t + 4, N.D5, 0.9, 0.82);
  add(t + 5, N.D5, 0.9, 0.72);
  add(t + 6, N.D5, 0.9, 0.72);
  addChord(t + 4, [N.Bb3, N.D4, N.F4], 2.9, 0.2);

  // "wish you a mer-ry Christ-mas! We"
  add(t + 7, N.G5, 0.9, 0.86);
  add(t + 8, N.G5, 0.45, 0.68);
  add(t + 8.5, N.A5, 0.45, 0.7);
  add(t + 9, N.G5, 0.45, 0.68);
  add(t + 9.5, N.F5, 0.45, 0.66);
  addChord(t + 7, [N.C4, N.E4, N.G4], 2.9, 0.2);

  add(t + 10, N.E5, 0.9, 0.8);
  add(t + 11, N.C5, 0.9, 0.72);
  add(t + 12, N.C5, 0.9, 0.72);
  addChord(t + 10, [N.A3, N.C4, N.E4], 2.9, 0.19);

  // "wish you a mer-ry Christ-mas"
  add(t + 13, N.A5, 0.9, 0.88);
  add(t + 14, N.A5, 0.45, 0.7);
  add(t + 14.5, N.Bb5, 0.45, 0.72);
  add(t + 15, N.A5, 0.45, 0.7);
  add(t + 15.5, N.G5, 0.45, 0.66);
  addChord(t + 13, [N.D4, N.F4, N.A4], 2.9, 0.21);

  // "and a hap-py"
  add(t + 16, N.F5, 0.9, 0.82);
  add(t + 17, N.D5, 0.9, 0.74);
  add(t + 18, N.C5, 0.45, 0.68);
  add(t + 18.5, N.C5, 0.45, 0.68);
  addChord(t + 16, [N.Bb3, N.D4, N.F4], 2.9, 0.2);

  // "New Year!"
  add(t + 19, N.D5, 0.9, 0.78);
  add(t + 20, N.G5, 0.9, 0.84);
  add(t + 21, N.E5, 0.9, 0.82);
  add(t + 22, N.F5, 2.2, 0.92);
  addChord(t + 19, [N.G3, N.C4, N.E4], 2.8, 0.21);
  addChord(t + 22, [N.F4, N.A4, N.C5], 2.8, 0.24);

  // Sleigh bells shimmer across Christmas phrase
  for (let b = merryStart; b < merryStart + 24; b += 1.5) {
    sleighBeats.push(b);
  }
  t += 25;

  // 3. Playful Transatlantic Bridge (Jingle-Bells rhythmic sparkle pivoting into Birthday!)
  sections.push({ beat: t, label: 'Transatlantic Sleigh Bridge' });
  const jingle = [N.A5, N.A5, N.A5, N.A5, N.A5, N.A5, N.A5, N.C6, N.F5, N.G5, N.A5];
  const jTimes = [0, 0.5, 1, 2, 2.5, 3, 4, 4.5, 5, 5.5, 6];
  jingle.forEach((m, i) => add(t + jTimes[i], m, 0.45, 0.55, 'bellCounter'));
  addChord(t, [N.F4, N.A4, N.C5], 3.8, 0.16);
  addChord(t + 4, [N.C4, N.E4, N.G4], 3.8, 0.18);
  for (let b = t; b < t + 8; b += 1) {
    sleighBeats.push(b);
  }
  t += 8;

  // 4. "Happy Birthday to You" (24 beats, warm celebratory waltz in F Major!)
  sections.push({ beat: t, label: 'Happy Birthday to You' });
  const bdStart = t;
  // "Hap-py Birth-day to you"
  add(t + 0, N.C5, 0.65, 0.72);
  add(t + 0.68, N.C5, 0.32, 0.62);
  add(t + 1, N.D5, 0.95, 0.84);
  add(t + 2, N.C5, 0.95, 0.82);
  add(t + 3, N.F5, 0.95, 0.88);
  add(t + 4, N.E5, 1.9, 0.84);
  addChord(t + 1, [N.F4, N.A4, N.C5], 2.8, 0.21);
  addChord(t + 4, [N.C4, N.E4, N.G4, N.Bb4], 2.4, 0.2);

  // "Hap-py Birth-day to you"
  add(t + 6, N.C5, 0.65, 0.72);
  add(t + 6.68, N.C5, 0.32, 0.62);
  add(t + 7, N.D5, 0.95, 0.84);
  add(t + 8, N.C5, 0.95, 0.82);
  add(t + 9, N.G5, 0.95, 0.9);
  add(t + 10, N.F5, 1.9, 0.88);
  addChord(t + 7, [N.C4, N.E4, N.G4, N.Bb4], 2.8, 0.2);
  addChord(t + 10, [N.F4, N.A4, N.C5], 2.4, 0.22);

  // "Hap-py Birth-day dear FIF-TY!" (soaring high F!)
  add(t + 12, N.C5, 0.65, 0.76);
  add(t + 12.68, N.C5, 0.32, 0.68);
  add(t + 13, N.C6, 0.95, 0.96);
  add(t + 14, N.A5, 0.95, 0.88);
  add(t + 15, N.F5, 0.95, 0.84);
  add(t + 16, N.E5, 0.95, 0.82);
  add(t + 17, N.D5, 1.5, 0.85);
  addChord(t + 13, [N.F4, N.A4, N.C5], 2.8, 0.22);
  addChord(t + 16, [N.Bb3, N.D4, N.F4], 2.8, 0.23);

  // "Hap-py Birth-day to you!"
  add(t + 18.5, N.Bb5, 0.62, 0.82);
  add(t + 19.15, N.Bb5, 0.32, 0.72);
  add(t + 19.5, N.A5, 0.95, 0.88);
  add(t + 20.5, N.F5, 0.95, 0.84);
  add(t + 21.5, N.G5, 0.95, 0.88);
  add(t + 22.5, N.F5, 2.2, 0.95);
  addChord(t + 19.5, [N.F4, N.A4, N.C5], 1.9, 0.21);
  addChord(t + 21.5, [N.C4, N.E4, N.G4], 1.0, 0.2);
  addChord(t + 22.5, [N.F4, N.A4, N.C5], 2.4, 0.25);

  for (let b = bdStart; b < bdStart + 24; b += 1.5) {
    sleighBeats.push(b);
  }
  t += 25.5;

  // 5. JOYFUL MASHUP FINALE: "We Wish You a Merry Christmas" & "Happy Birthday" in counterpoint!
  sections.push({ beat: t, label: 'Christmas & Birthday Mashup Finale' });
  const finStart = t;

  // Main high celesta plays Merry Christmas hook
  add(t + 0, N.C5, 0.85, 0.82);
  add(t + 1, N.F5, 0.85, 0.9);
  add(t + 2, N.F5, 0.42, 0.72);
  add(t + 2.5, N.G5, 0.42, 0.75);
  add(t + 3, N.F5, 0.42, 0.72);
  add(t + 3.5, N.E5, 0.42, 0.7);
  add(t + 4, N.D5, 0.9, 0.86);
  add(t + 5, N.G5, 0.9, 0.88);
  add(t + 6, N.A5, 0.9, 0.92);
  add(t + 7, N.Bb5, 0.9, 0.9);
  add(t + 8, N.A5, 0.9, 0.92);
  add(t + 9, N.G5, 0.9, 0.86);
  add(t + 10, N.F5, 3.6, 0.98);

  // Sparkling bell counter-melody weaves "Happy Birthday!" right underneath/over it!
  add(t + 0.5, N.A5, 0.55, 0.58, 'bellCounter');
  add(t + 1.0, N.C6, 0.8, 0.65, 'bellCounter');
  add(t + 2.0, N.A5, 0.8, 0.58, 'bellCounter');
  add(t + 3.0, N.D6, 0.85, 0.66, 'bellCounter');
  add(t + 4.0, N.Bb5, 0.9, 0.62, 'bellCounter');
  add(t + 5.5, N.C6, 0.65, 0.68, 'bellCounter');
  add(t + 6.5, N.D6, 0.75, 0.7, 'bellCounter');
  add(t + 7.5, N.E6, 0.75, 0.72, 'bellCounter');
  add(t + 9.0, N.C6, 0.9, 0.72, 'bellCounter');
  add(t + 10.0, N.F6, 3.8, 0.85, 'bellCounter');

  addChord(t + 1, [N.F4, N.A4, N.C5], 2.8, 0.24);
  addChord(t + 4, [N.Bb3, N.D4, N.F4], 2.8, 0.24);
  addChord(t + 7, [N.C4, N.E4, N.G4], 2.8, 0.24);
  addChord(t + 10, [N.F4, N.A4, N.C5, N.F5], 4.2, 0.28);

  // Grand sparkling music-box glissando tag!
  [N.F5, N.A5, N.C6, N.E6, N.F6].forEach((m, i) => {
    add(t + 10.3 + i * 0.2, m, 3.2, 0.55, 'celesta');
  });

  for (let b = finStart; b < finStart + 12; b += 1) {
    sleighBeats.push(b);
  }
  t += 15;

  return { events, sleighBeats, sections, totalBeats: t };
}

export class MedleyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isPlaying = false;
  private volume = 0.72;
  private muted = false;
  private tempoBpm = 128;
  private score = buildMedleyScore();
  private loopTimer: number | null = null;
  private nextLoopStart = 0;
  private activeNodes: Set<AudioNode> = new Set();
  private sectionCallback: ((section: MedleySection) => void) | null = null;
  private fireworkBeatCallback: (() => void) | null = null;
  private sectionTimers: number[] = [];

  public onSectionChange(cb: (section: MedleySection) => void) {
    this.sectionCallback = cb;
  }

  public onFireworkBeat(cb: () => void) {
    this.fireworkBeatCallback = cb;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Build soft filtered noise buffer for sleigh bells
      const len = this.ctx.sampleRate * 0.14;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private scheduleNote(ev: NoteEvent, startTime: number, secPerBeat: number) {
    if (!this.ctx || !this.masterGain) return;
    const freq = MIDI_TO_HZ(ev.midi);
    const dur = ev.dur * secPerBeat;

    if (ev.voice === 'celesta' || ev.voice === 'bellCounter') {
      // Warm Pixar music-box celesta (fundamental + delicate shimmer harmonic)
      const osc = this.ctx.createOscillator();
      const over = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = ev.voice === 'bellCounter' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      over.type = 'sine';
      over.frequency.value = freq * (ev.voice === 'bellCounter' ? 3 : 2);

      const overGain = this.ctx.createGain();
      overGain.gain.value = ev.voice === 'bellCounter' ? 0.18 : 0.25;

      const peak = ev.vel * (ev.voice === 'bellCounter' ? 0.14 : 0.22);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(0.18, dur * 1.35));

      osc.connect(gain);
      over.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      over.start(startTime);
      const stopAt = startTime + Math.max(0.22, dur * 1.45);
      osc.stop(stopAt);
      over.stop(stopAt);
      this.activeNodes.add(osc);
      this.activeNodes.add(over);
      osc.onended = () => {
        this.activeNodes.delete(osc);
        this.activeNodes.delete(over);
      };
    } else if (ev.voice === 'pad' || ev.voice === 'bass') {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = ev.voice === 'bass' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = ev.voice === 'bass' ? 520 : 1200;

      const peak = ev.vel * (ev.voice === 'bass' ? 0.18 : 0.12);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.08);
      gain.gain.setValueAtTime(peak * 0.85, startTime + dur * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.18);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + dur + 0.25);
      this.activeNodes.add(osc);
      osc.onended = () => this.activeNodes.delete(osc);
    }
  }

  private scheduleSleighBell(startTime: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 6800 + Math.random() * 1400;
    filter.Q.value = 4.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.045, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
  }

  private scheduleLoop(startAt: number) {
    if (!this.isPlaying || !this.ctx) return;
    const secPerBeat = 60 / this.tempoBpm;

    this.score.events.forEach((ev) => {
      this.scheduleNote(ev, startAt + ev.time * secPerBeat, secPerBeat);
    });

    this.score.sleighBeats.forEach((b) => {
      this.scheduleSleighBell(startAt + b * secPerBeat);
    });

    // Clear previous UI section timers
    this.sectionTimers.forEach((id) => window.clearTimeout(id));
    this.sectionTimers = [];

    const nowMs = this.ctx.currentTime * 1000;
    this.score.sections.forEach((sec) => {
      const delay = Math.max(0, (startAt + sec.beat * secPerBeat) * 1000 - nowMs);
      const id = window.setTimeout(() => {
        if (this.isPlaying) {
          this.sectionCallback?.(sec.label);
          if (sec.label === 'Christmas & Birthday Mashup Finale') {
            this.fireworkBeatCallback?.();
          }
        }
      }, delay);
      this.sectionTimers.push(id);
    });

    const loopDurationSec = this.score.totalBeats * secPerBeat;
    this.nextLoopStart = startAt + loopDurationSec;
    this.loopTimer = window.setTimeout(() => {
      if (this.isPlaying && this.ctx) {
        this.scheduleLoop(Math.max(this.ctx.currentTime + 0.05, this.nextLoopStart));
      }
    }, Math.max(200, (loopDurationSec - 0.35) * 1000));
  }

  public async play(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state !== 'running') return false;
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.scheduleLoop(ctx.currentTime + 0.06);
    return true;
  }

  public stop() {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    this.sectionTimers.forEach((id) => window.clearTimeout(id));
    this.sectionTimers = [];
    this.activeNodes.forEach((n) => {
      try {
        (n as OscillatorNode).stop?.();
        n.disconnect();
      } catch {
        // ignore already stopped nodes
      }
    });
    this.activeNodes.clear();
  }

  public playCheerChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + 0.02;
    [N.C6, N.E6, N.G6].forEach((m, i) => {
      this.scheduleNote({ time: 0, midi: m, dur: 0.7, vel: 0.65, voice: 'celesta' }, now + i * 0.08, 0.45);
    });
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && !this.muted && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public dispose() {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
