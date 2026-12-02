/**
 * Jazz Modular Web Audio Synthesizer & Swing Groove Engine
 * 採用爵士延伸和弦進行 (ii9 - V13 - Imaj9)、搖擺律動 (Triplet Swing)、
 * Fender Rhodes 電鋼琴音色、低音提琴撥弦 (Walking Bass) 與顫音琴 (Vibraphone)，
 * 徹底消除持續刺耳的鋸齒波雜音，讓多個桌面物品合奏時始終保持和諧的微醺爵士感。
 */
const SCALE_PRESETS = {
  minorPentatonic: {
    name: 'Midnight Blue Note (午夜藍調爵士)',
    // Cm11 -> Fm9 -> Dm7b5 -> G7b13
    chords: [
      {
        root: { name: 'C2', f: 65.41 },
        fifth: { name: 'G2', f: 98.00 },
        voicing: [
          { name: 'Bb3', f: 233.08 }, { name: 'D4', f: 293.66 }, { name: 'Eb4', f: 311.13 },
          { name: 'F4', f: 349.23 }, { name: 'G4', f: 392.00 }, { name: 'Bb4', f: 466.16 },
          { name: 'C5', f: 523.25 }, { name: 'D5', f: 587.33 }, { name: 'Eb5', f: 622.25 }
        ]
      },
      {
        root: { name: 'F2', f: 87.31 },
        fifth: { name: 'C3', f: 130.81 },
        voicing: [
          { name: 'Eb3', f: 155.56 }, { name: 'G3', f: 196.00 }, { name: 'Ab3', f: 207.65 },
          { name: 'C4', f: 261.63 }, { name: 'Eb4', f: 311.13 }, { name: 'G4', f: 392.00 },
          { name: 'Ab4', f: 415.30 }, { name: 'C5', f: 523.25 }, { name: 'D5', f: 587.33 }
        ]
      },
      {
        root: { name: 'D2', f: 73.42 },
        fifth: { name: 'Ab2', f: 103.83 },
        voicing: [
          { name: 'C3', f: 130.81 }, { name: 'F3', f: 174.61 }, { name: 'Ab3', f: 207.65 },
          { name: 'C4', f: 261.63 }, { name: 'D4', f: 293.66 }, { name: 'F4', f: 349.23 },
          { name: 'G4', f: 392.00 }, { name: 'Ab4', f: 415.30 }, { name: 'C5', f: 523.25 }
        ]
      },
      {
        root: { name: 'G2', f: 98.00 },
        fifth: { name: 'D3', f: 146.83 },
        voicing: [
          { name: 'F3', f: 174.61 }, { name: 'Ab3', f: 207.65 }, { name: 'B3', f: 246.94 },
          { name: 'Eb4', f: 311.13 }, { name: 'F4', f: 349.23 }, { name: 'Ab4', f: 415.30 },
          { name: 'B4', f: 493.88 }, { name: 'D5', f: 587.33 }, { name: 'Eb5', f: 622.25 }
        ]
      }
    ]
  },
  lydian: {
    name: 'Bill Evans Maj9 (印象派抒情爵士)',
    // Fmaj9(#11) -> Ebmaj9 -> Dbmaj9 -> Cmaj9
    chords: [
      {
        root: { name: 'F2', f: 87.31 },
        fifth: { name: 'C3', f: 130.81 },
        voicing: [
          { name: 'A3', f: 220.00 }, { name: 'C4', f: 261.63 }, { name: 'E4', f: 329.63 },
          { name: 'G4', f: 392.00 }, { name: 'A4', f: 440.00 }, { name: 'B4', f: 493.88 },
          { name: 'C5', f: 523.25 }, { name: 'E5', f: 659.25 }, { name: 'G5', f: 783.99 }
        ]
      },
      {
        root: { name: 'Eb2', f: 77.78 },
        fifth: { name: 'Bb2', f: 116.54 },
        voicing: [
          { name: 'G3', f: 196.00 }, { name: 'Bb3', f: 233.08 }, { name: 'D4', f: 293.66 },
          { name: 'F4', f: 349.23 }, { name: 'G4', f: 392.00 }, { name: 'A4', f: 440.00 },
          { name: 'Bb4', f: 466.16 }, { name: 'D5', f: 587.33 }, { name: 'F5', f: 698.46 }
        ]
      }
    ]
  },
  dorian: {
    name: 'So What Cool Jazz (酷派調式爵士)',
    // Dm11 -> Ebm11 (Miles Davis "So What" Voicing)
    chords: [
      {
        root: { name: 'D2', f: 73.42 },
        fifth: { name: 'A2', f: 110.00 },
        voicing: [
          { name: 'E3', f: 164.81 }, { name: 'A3', f: 220.00 }, { name: 'D4', f: 293.66 },
          { name: 'G4', f: 392.00 }, { name: 'B4', f: 493.88 }, { name: 'D5', f: 587.33 },
          { name: 'E5', f: 659.25 }, { name: 'G5', f: 783.99 }, { name: 'A5', f: 880.00 }
        ]
      },
      {
        root: { name: 'Eb2', f: 77.78 },
        fifth: { name: 'Bb2', f: 116.54 },
        voicing: [
          { name: 'F3', f: 174.61 }, { name: 'Bb3', f: 233.08 }, { name: 'Eb4', f: 311.13 },
          { name: 'Ab4', f: 415.30 }, { name: 'C5', f: 523.25 }, { name: 'Eb5', f: 622.25 },
          { name: 'F5', f: 698.46 }, { name: 'Ab5', f: 830.61 }, { name: 'Bb5', f: 932.33 }
        ]
      }
    ]
  },
  hirajoshi: {
    name: 'Tokyo Lo-Fi Lounge (東京微醺爵士)',
    // Am9 -> D13 -> Gmaj9 -> Cmaj9
    chords: [
      {
        root: { name: 'A2', f: 110.00 },
        fifth: { name: 'E3', f: 164.81 },
        voicing: [
          { name: 'G3', f: 196.00 }, { name: 'B3', f: 246.94 }, { name: 'C4', f: 261.63 },
          { name: 'E4', f: 329.63 }, { name: 'G4', f: 392.00 }, { name: 'B4', f: 493.88 },
          { name: 'D5', f: 587.33 }, { name: 'E5', f: 659.25 }, { name: 'G5', f: 783.99 }
        ]
      },
      {
        root: { name: 'D2', f: 73.42 },
        fifth: { name: 'A2', f: 110.00 },
        voicing: [
          { name: 'F#3', f: 185.00 }, { name: 'B3', f: 246.94 }, { name: 'C4', f: 261.63 },
          { name: 'E4', f: 329.63 }, { name: 'F#4', f: 369.99 }, { name: 'B4', f: 493.88 },
          { name: 'C5', f: 523.25 }, { name: 'E5', f: 659.25 }, { name: 'A5', f: 880.00 }
        ]
      },
      {
        root: { name: 'G2', f: 98.00 },
        fifth: { name: 'D3', f: 146.83 },
        voicing: [
          { name: 'F#3', f: 185.00 }, { name: 'A3', f: 220.00 }, { name: 'B3', f: 246.94 },
          { name: 'D4', f: 293.66 }, { name: 'F#4', f: 369.99 }, { name: 'A4', f: 440.00 },
          { name: 'B4', f: 493.88 }, { name: 'D5', f: 587.33 }, { name: 'F#5', f: 739.99 }
        ]
      }
    ]
  }
};

class ModularSynthEngine {
  constructor() {
    this.ctx = null;
    this.active = false;
    this.scaleKey = 'minorPentatonic';
    this.bpm = 86; // 舒適慵懶的爵士搖擺速度
    this.stepIndex = 0;
    this.barCount = 0;
    this.chordIndex = 0;
    this.nextStepTimeMs = 0;

    this.voices = new Map(); // 僅為 PAD 節點保留溫潤 Rhodes 鋪底
    this.reverbMixVal = 0.42;
    this.delayMixVal = 0.26;
    this.droneLevelVal = 0.12;
    this.swingAmount = 0.35; // 爵士三連音 Swing 比例 (由原 FM 滑桿控制)

    this.analyser = null;
    this.freqData = null;
    this.timeData = null;

    this.mediaDest = null;
    this.recorder = null;
    this.recordedChunks = [];
    this.isRecording = false;
  }

  init() {
    if (this.active) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Master Bus -> Warm Lowpass -> Compressor -> Analyser -> Destination
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.78;

    // 爵士溫暖母帶濾波器 (濾除超過 5.5kHz 的數位毛刺感)
    const masterWarmth = this.ctx.createBiquadFilter();
    masterWarmth.type = 'lowpass';
    masterWarmth.frequency.value = 5200;

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 6;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeData = new Uint8Array(this.analyser.fftSize);

    this.mediaDest = this.ctx.createMediaStreamDestination();

    this.masterGain.connect(masterWarmth);
    masterWarmth.connect(comp);
    comp.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    comp.connect(this.mediaDest);

    // 1. Jazz Club 溫暖空間殘響 (Convolver Reverb)
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this.buildImpulseResponse(2.4, 3.2);
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = this.reverbMixVal;
    this.convolver.connect(this.reverbGain);
    this.reverbGain.connect(this.masterGain);

    // 2. 柔和磁帶回音 (Tape Delay)
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.value = (60 / this.bpm) * 0.75;
    this.delayFb = this.ctx.createGain();
    this.delayFb.gain.value = 0.32;
    const tapeFilter = this.ctx.createBiquadFilter();
    tapeFilter.type = 'lowpass';
    tapeFilter.frequency.value = 1200;

    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = this.delayMixVal;

    this.delayNode.connect(tapeFilter);
    tapeFilter.connect(this.delayFb);
    this.delayFb.connect(this.delayNode);
    tapeFilter.connect(this.delayWet);
    this.delayWet.connect(this.masterGain);
    this.delayWet.connect(this.convolver);

    // 3. 溫潤 Rhodes 低頻根音襯底 (取代原本刺耳鋸齒波 Drone)
    this.initWarmSubPad();
    this.active = true;
  }

  buildImpulseResponse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = rate * duration;
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
        // 低通平滑讓殘響呈現木質爵士俱樂部質感
        last = last * 0.7 + white * 0.3;
        data[i] = last;
      }
    }
    return buf;
  }

  initWarmSubPad() {
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneGain = this.ctx.createGain();

    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.value = 65.41;
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 98.00;

    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.value = 180;

    this.droneGain.gain.value = this.droneLevelVal * 0.6;

    this.droneOsc1.connect(this.droneFilter);
    this.droneOsc2.connect(this.droneFilter);
    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.droneOsc1.start();
    this.droneOsc2.start();
  }

  getCurrentChord() {
    const preset = SCALE_PRESETS[this.scaleKey] || SCALE_PRESETS.minorPentatonic;
    return preset.chords[this.chordIndex % preset.chords.length];
  }

  /**
   * 僅為 PAD (色紙/方塊) 建立溫柔的 Rhodes 電鋼琴和弦長音，並附帶 Tremolo 顫音
   * 其餘角色 (BASS / ARP / FM) 改由 Swing 爵士節拍器觸發有顆粒感的撥弦與敲擊，不再持續嘶鳴！
   */
  createPadVoice() {
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const tremoloGain = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';

    // Rhodes 經典立體顫音 (Tremolo LFO)
    lfo.type = 'sine';
    lfo.frequency.value = 4.2;
    lfoGain.gain.value = 0.18;
    tremoloGain.gain.value = 0.82;
    lfo.connect(lfoGain);
    lfoGain.connect(tremoloGain.gain);

    filter.type = 'lowpass';
    filter.frequency.value = 650;
    filter.Q.value = 1.2;

    gain.gain.setValueAtTime(0.0001, now);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(tremoloGain);
    tremoloGain.connect(panner);
    panner.connect(gain);

    gain.connect(this.masterGain);
    gain.connect(this.convolver);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    return { osc1, osc2, lfo, filter, panner, gain };
  }

  sync(nodes, connections, timestampMs) {
    if (!this.active || !this.ctx) return { bass: 0, high: 0, clockBeat: false };
    const now = this.ctx.currentTime;
    const chord = this.getCurrentChord();
    const voicing = chord.voicing;

    // 更新底層柔和根音與五度音
    this.droneOsc1.frequency.setTargetAtTime(chord.root.f, now, 0.25);
    this.droneOsc2.frequency.setTargetAtTime(chord.fifth.f, now, 0.25);

    const padNodes = nodes.filter((n) => n.role === 'PAD');
    const padIds = new Set(padNodes.map((n) => n.id));

    // 清理不再是 PAD 的持續音聲部
    for (const [id, v] of this.voices.entries()) {
      if (!padIds.has(id)) {
        v.gain.gain.setTargetAtTime(0.0001, now, 0.25);
        setTimeout(() => {
          try {
            v.osc1.stop();
            v.osc2.stop();
            v.lfo.stop();
            v.gain.disconnect();
          } catch (e) {}
          this.voices.delete(id);
        }, 350);
      }
    }

    // 為所有節點對齊當前爵士延伸和弦音名與頻率
    for (const n of nodes) {
      const idx = Math.max(0, Math.min(voicing.length - 1, Math.floor(n.normX * voicing.length)));
      const noteObj = voicing[idx];

      if (n.role === 'BASS') {
        // 馬克杯 (BASS) 鎖定和弦低音根音與五度音
        const isFifth = n.normX > 0.55;
        n.freq = isFifth ? chord.fifth.f : chord.root.f;
        n.noteName = isFifth ? chord.fifth.name : chord.root.name;
      } else {
        n.freq = noteObj.f;
        n.noteName = noteObj.name;
      }

      // 只有 PAD 節點發出柔和持續的 Rhodes 和弦鋪底
      if (n.role === 'PAD') {
        let v = this.voices.get(n.id);
        if (!v) {
          v = this.createPadVoice();
          this.voices.set(n.id, v);
        }
        const normAngle = (n.angle + Math.PI / 2) / Math.PI;
        // 搭配三度/五度雙音形成溫暖電鋼琴雙音
        const thirdIdx = Math.min(voicing.length - 1, idx + 2);
        v.osc1.frequency.setTargetAtTime(n.freq, now, 0.12);
        v.osc2.frequency.setTargetAtTime(voicing[thirdIdx].f * 0.5, now, 0.12);
        v.lfo.frequency.setTargetAtTime(2.5 + normAngle * 5.0, now, 0.1);
        v.filter.frequency.setTargetAtTime(420 + (1.0 - n.normY) * 900, now, 0.15);
        v.gain.gain.setTargetAtTime(0.065, now, 0.2);
        v.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, (n.normX - 0.5) * 1.4)), now, 0.1);
      }
    }

    // --- 爵士搖擺步進音序器 (Swing 8th / 16th Groove Clock) ---
    const baseStepMs = (60 / this.bpm / 4) * 1000;
    let clockBeat = false;

    if (this.nextStepTimeMs === 0) {
      this.nextStepTimeMs = timestampMs;
    }

    if (timestampMs >= this.nextStepTimeMs) {
      clockBeat = true;
      this.triggerJazzGrooveStep(nodes, connections, this.stepIndex);

      // 計算下一拍時間：奇數拍延後產生經典 Jazz Swing 搖擺感
      const isOffBeat = this.stepIndex % 2 === 1;
      const swingFactor = isOffBeat ? 1.0 - this.swingAmount : 1.0 + this.swingAmount;
      this.nextStepTimeMs = timestampMs + baseStepMs * swingFactor;

      this.stepIndex = (this.stepIndex + 1) % 16;
      if (this.stepIndex === 0) {
        this.barCount++;
        // 每 2 小節自動推進至下一個爵士和弦 (ii9 -> V13 -> Imaj9)
        if (this.barCount % 2 === 0) {
          this.chordIndex++;
        }
      }
    }

    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    let bassSum = 0;
    for (let i = 0; i < 10; i++) bassSum += this.freqData[i];
    let highSum = 0;
    for (let i = 30; i < 70; i++) highSum += this.freqData[i];

    return {
      bass: bassSum / (10 * 255),
      high: highSum / (40 * 255),
      clockBeat,
    };
  }

  /**
   * 爵士四重奏編曲器：各司其職，有留白呼吸感，絕不雜亂搶拍
   */
  triggerJazzGrooveStep(nodes, connections, step) {
    if (!this.active || nodes.length === 0) return;
    const chord = this.getCurrentChord();
    const voicing = chord.voicing;

    const bassNodes = nodes.filter((n) => n.role === 'BASS');
    const arpNodes = nodes.filter((n) => n.role === 'ARP');
    const fmNodes = nodes.filter((n) => n.role === 'FM');

    // 1. 低音提琴 Walking Bass (在每拍正拍 0, 4, 8, 12 沉穩撥弦，加上第 14 拍搖擺切分裝飾音)
    if (bassNodes.length > 0 && (step % 4 === 0 || step === 14)) {
      const bNode = bassNodes[(step / 4) % bassNodes.length | 0];
      const walkFreqs = [
        chord.root.f,
        chord.fifth.f,
        chord.root.f * 1.189, // 小三度經過音
        chord.fifth.f * 0.89,  // 導音趨近
      ];
      const freq = step === 14 ? chord.fifth.f : walkFreqs[(step / 4) % 4 | 0];
      this.playUprightBass(freq, bNode.normX);
    }

    // 2. Jazz Ride Cymbal / 銅鈸刷音律動 (當場上有 FM 稜鏡小物，或有節點連線時輕柔伴奏)
    if ((fmNodes.length > 0 || connections.length > 0) && (step % 4 === 0 || step % 4 === 2 || step === 7 || step === 15)) {
      const isDing = step % 4 === 0;
      this.playJazzBrushRide(isDing ? 0.045 : 0.025, isDing ? 0.18 : 0.09);
    }

    // 3. 文具筆 (ARP) -> Fender Rhodes / 顫音琴即興獨奏 (具留白呼吸感，旋轉筆身改變音色明亮度與琶音跨度)
    if (arpNodes.length > 0) {
      // 挑選爵士律動切分拍點 (避免每個 16 分音符塞滿造成雜亂)
      const jazzRhythmSteps = [0, 3, 6, 8, 11, 14];
      if (jazzRhythmSteps.includes(step)) {
        const aNode = arpNodes[step % arpNodes.length];
        const normAngle = (aNode.angle + Math.PI / 2) / Math.PI;
        const baseIdx = Math.floor(aNode.normX * (voicing.length - 3));
        const offset = Math.floor(normAngle * 3);
        const note = voicing[Math.max(0, Math.min(voicing.length - 1, baseIdx + ((step + offset) % 3)))];
        aNode.freq = note.f;
        aNode.noteName = note.name;
        this.playRhodesKeys(note.f, aNode.normX, 1.0 - aNode.normY, normAngle);
      }
    }

    // 4. 當兩物品靠近產生電纜連線時：在第 2, 10 拍觸發清澈的 Vibraphone 爵士鐵琴共鳴音
    if (connections.length > 0 && (step === 2 || step === 10)) {
      const link = connections[(step / 2) % connections.length | 0];
      const target = step === 2 ? link.a : link.b;
      this.playVibraphoneBell(target.freq, target.normX, link.closeness);
    }
  }

  /**
   * 木貝斯撥弦合成 (Acoustic Upright Bass Pluck)
   */
  playUprightBass(freq, normX) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();

    osc.type = 'triangle';
    sub.type = 'sine';
    // 撥弦瞬間微幅音高滑落模擬真實粗弦張力
    osc.frequency.setValueAtTime(freq * 1.03, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.035);
    sub.frequency.setValueAtTime(freq, now);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(520, now);
    flt.frequency.exponentialRampToValueAtTime(140, now + 0.35);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    pan.pan.value = (normX - 0.5) * 0.7;

    osc.connect(flt);
    sub.connect(flt);
    flt.connect(env);
    env.connect(pan);
    pan.connect(this.masterGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.58);
    sub.stop(now + 0.58);
  }

  /**
   * Fender Rhodes 溫暖爵士電鋼琴單音 (Warm Electric Piano Tine)
   */
  playRhodesKeys(freq, normX, brightness, normAngle) {
    const now = this.ctx.currentTime;
    const carrier = this.ctx.createOscillator();
    const tine = this.ctx.createOscillator();
    const tineGain = this.ctx.createGain();
    const flt = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    // Rhodes 音叉清脆高次諧波 (僅在敲擊瞬間出現，隨即衰減為純淨溫暖正弦波)
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * (2.0 + Math.round(normAngle * 2)), now);

    tineGain.gain.setValueAtTime(freq * (0.4 + brightness * 0.8), now);
    tineGain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    tine.connect(tineGain);
    tineGain.connect(carrier.frequency);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(900 + brightness * 1600, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.75);

    pan.pan.value = Math.max(-1, Math.min(1, (normX - 0.5) * 1.3));

    carrier.connect(flt);
    flt.connect(env);
    env.connect(pan);
    pan.connect(this.masterGain);
    pan.connect(this.delayNode);
    pan.connect(this.convolver);

    carrier.start(now);
    tine.start(now);
    carrier.stop(now + 0.8);
    tine.stop(now + 0.8);
  }

  /**
   * 爵士鐵琴共鳴音 (Jazz Vibraphone Chord Tone)
   */
  playVibraphoneBell(freq, normX, closeness) {
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 4.0, now); // 鐵琴泛音比 1:4

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.03 * closeness, now);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.08 * (0.5 + closeness * 0.5), now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 1.1);

    pan.pan.value = Math.max(-1, Math.min(1, (normX - 0.5) * 1.4));

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(pan);
    pan.connect(this.convolver);
    pan.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.15);
    osc2.stop(now + 1.15);
  }

  /**
   * 爵士鼓刷與銅鈸輕敲 (Soft Jazz Brush / Ride Cymbal)
   */
  playJazzBrushRide(vol, decay) {
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * decay);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(6800, now);
    bandpass.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);

    noise.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.convolver);

    noise.start(now);
  }

  // --- 參數控制介面 ---
  setMasterVolume(v) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(parseFloat(v), this.ctx.currentTime, 0.04);
    }
  }

  setReverbMix(v) {
    this.reverbMixVal = parseFloat(v);
    if (this.reverbGain && this.ctx) {
      this.reverbGain.gain.setTargetAtTime(this.reverbMixVal, this.ctx.currentTime, 0.05);
    }
  }

  setDelayMix(v) {
    this.delayMixVal = parseFloat(v);
    if (this.delayWet && this.ctx) {
      this.delayWet.gain.setTargetAtTime(this.delayMixVal, this.ctx.currentTime, 0.05);
    }
  }

  setDroneLevel(v) {
    this.droneLevelVal = parseFloat(v);
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(this.droneLevelVal * 0.6, this.ctx.currentTime, 0.05);
    }
  }

  setFmDepth(v) {
    // 映射為爵士搖擺感 (Swing Ratio: 0% ~ 48%)
    this.swingAmount = (parseFloat(v) / 120) * 0.45;
  }

  setBpm(bpm) {
    this.bpm = parseInt(bpm, 10) || 86;
    if (this.delayNode && this.ctx) {
      this.delayNode.delayTime.setTargetAtTime((60 / this.bpm) * 0.75, this.ctx.currentTime, 0.08);
    }
  }

  setScale(key) {
    if (SCALE_PRESETS[key]) {
      this.scaleKey = key;
      this.chordIndex = 0;
    }
  }

  toggleRecording() {
    if (!this.active || !this.mediaDest) return false;
    if (!this.isRecording) {
      this.recordedChunks = [];
      this.recorder = new MediaRecorder(this.mediaDest.stream);
      this.recorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };
      this.recorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `webcam-jazz-synth-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
      };
      this.recorder.start();
      this.isRecording = true;
      return true;
    } else {
      this.recorder.stop();
      this.isRecording = false;
      return false;
    }
  }
}

window.ModularSynthEngine = ModularSynthEngine;
