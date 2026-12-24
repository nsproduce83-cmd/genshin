/**
 * Web Audio API マルチレイヤー環境音シンセサイザー
 * 各トラックをステレオ展開・固有イベント音・動的フィルターで明確に差別化し、
 * 迫力と自然さを両立させている。
 */

export type SynthHandle = {
  stop: () => void;
};

type NoiseKind = "white" | "pink" | "brown";

// 長めのステレオ独立ノイズバッファを生成（ループの継ぎ目を感じにくくする）
function createStereoNoiseBuffer(
  ctx: AudioContext,
  kind: NoiseKind,
  durationSeconds = 7
): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSeconds);
  const buffer = ctx.createBuffer(2, len, sr);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);

    if (kind === "white") {
      for (let i = 0; i < len; i++) {
        out[i] = Math.random() * 2 - 1;
      }
    } else if (kind === "pink") {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.12;
        b6 = w * 0.115926;
      }
    } else {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.024 * w) / 1.024;
        out[i] = Math.max(-1, Math.min(1, last * 3.4));
      }
    }

    // ループ終端のプチノイズ防止のため最初と最後をクロスフェード
    const fadeSamples = Math.min(2048, Math.floor(len * 0.02));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      out[i] = out[i] * t + out[len - fadeSamples + i] * (1 - t);
    }
  }

  return buffer;
}

function createPanner(ctx: AudioContext, pan: number): StereoPannerNode {
  const p = ctx.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  return p;
}

export function startSynthTrack(
  ctx: AudioContext,
  trackId: string,
  destination: AudioNode
): SynthHandle {
  const cleanups: Array<() => void> = [];
  let active = true;

  const registerSource = (src: AudioScheduledSourceNode) => {
    src.start();
    cleanups.push(() => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    });
  };

  const scheduleLoop = (
    minMs: number,
    maxMs: number,
    fn: () => void
  ) => {
    let timerId: number | null = null;
    const tick = () => {
      if (!active) return;
      const delay = minMs + Math.random() * (maxMs - minMs);
      timerId = window.setTimeout(() => {
        if (!active) return;
        if (ctx.state === "running") {
          fn();
        }
        tick();
      }, delay);
    };
    tick();
    cleanups.push(() => {
      if (timerId !== null) window.clearTimeout(timerId);
    });
  };

  // =========================================================================
  // 1. 夜の雨音 (rain): 立体的な雨脚 + 軒先・窓に弾ける雨粒
  // =========================================================================
  if (trackId === "rain") {
    const baseSrc = ctx.createBufferSource();
    baseSrc.buffer = createStereoNoiseBuffer(ctx, "pink", 7);
    baseSrc.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 260;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3400;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 750;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    const baseGain = ctx.createGain();
    baseGain.gain.value = 0.72;

    baseSrc.connect(hp);
    hp.connect(lp);
    lp.connect(baseGain);
    baseGain.connect(destination);
    registerSource(baseSrc);
    registerSource(lfo);

    // 細かな雨粒が地面・窓に当たる音（左右ランダムパン）
    const dropNoise = createStereoNoiseBuffer(ctx, "white", 0.04);
    scheduleLoop(35, 165, () => {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = dropNoise;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + Math.random() * 3400;
      bp.Q.value = 3.2;

      const env = ctx.createGain();
      const peak = 0.08 + Math.random() * 0.16;
      const dur = 0.012 + Math.random() * 0.022;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const panner = createPanner(ctx, (Math.random() - 0.5) * 1.6);
      src.connect(bp);
      bp.connect(env);
      env.connect(panner);
      panner.connect(destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    });
  }

  // =========================================================================
  // 2. 焚き火 (fire): 迫力ある低域の炎 + 鮮明な薪のパチパチ・バチッ音
  // =========================================================================
  else if (trackId === "fire") {
    // 炎の低域うねり
    const rumble = ctx.createBufferSource();
    rumble.buffer = createStereoNoiseBuffer(ctx, "brown", 7);
    rumble.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 280;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.7;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 95;
    lfo.connect(lfoDepth);
    lfoDepth.connect(lp.frequency);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.95;

    rumble.connect(lp);
    lp.connect(rumbleGain);
    rumbleGain.connect(destination);
    registerSource(rumble);
    registerSource(lfo);

    // 炎の「ゴーッ」という中域の息遣い
    const flame = ctx.createBufferSource();
    flame.buffer = createStereoNoiseBuffer(ctx, "pink", 6);
    flame.loop = true;

    const flameBp = ctx.createBiquadFilter();
    flameBp.type = "bandpass";
    flameBp.frequency.value = 480;
    flameBp.Q.value = 1.2;

    const flameGain = ctx.createGain();
    flameGain.gain.value = 0.24;

    flame.connect(flameBp);
    flameBp.connect(flameGain);
    flameGain.connect(destination);
    registerSource(flame);

    // 薪がパチパチ爆ぜる音（小パチ＋ときどき迫力あるバチッ）
    const crackleBuf = createStereoNoiseBuffer(ctx, "white", 0.06);
    scheduleLoop(70, 340, () => {
      const now = ctx.currentTime;
      const isBigPop = Math.random() < 0.22;

      const src = ctx.createBufferSource();
      src.buffer = crackleBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = isBigPop
        ? 1100 + Math.random() * 1400
        : 2200 + Math.random() * 3200;
      bp.Q.value = isBigPop ? 1.8 : 3.5;

      const env = ctx.createGain();
      const peak = isBigPop
        ? 0.42 + Math.random() * 0.28
        : 0.14 + Math.random() * 0.18;
      const dur = isBigPop ? 0.032 + Math.random() * 0.025 : 0.012 + Math.random() * 0.014;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.0015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const panner = createPanner(ctx, (Math.random() - 0.5) * 1.1);
      src.connect(bp);
      bp.connect(env);
      env.connect(panner);
      panner.connect(destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    });
  }

  // =========================================================================
  // 3. 川のせせらぎ (stream): 軽やかな清流 + チョロチョロ跳ねる気泡チャープ
  // =========================================================================
  else if (trackId === "stream") {
    const flow = ctx.createBufferSource();
    flow.buffer = createStereoNoiseBuffer(ctx, "pink", 7);
    flow.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 520;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3800;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.28;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 550;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    const flowGain = ctx.createGain();
    flowGain.gain.value = 0.62;

    flow.connect(hp);
    hp.connect(lp);
    lp.connect(flowGain);
    flowGain.connect(destination);
    registerSource(flow);
    registerSource(lfo);

    // 清流の象徴：小石の間で鳴る「チョロチョロ・ピチャピチャ」水泡音
    scheduleLoop(35, 130, () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const startFreq = 480 + Math.random() * 780;
      const endFreq = startFreq * (1.45 + Math.random() * 0.6);
      const dur = 0.028 + Math.random() * 0.048;

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      const env = ctx.createGain();
      const peak = 0.06 + Math.random() * 0.09;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + dur * 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const panner = createPanner(ctx, (Math.random() - 0.5) * 1.5);
      osc.connect(env);
      env.connect(panner);
      panner.connect(destination);

      osc.start(now);
      osc.stop(now + dur + 0.01);
    });
  }

  // =========================================================================
  // 4. 温泉に入ってる時 (onsen): 掛け流しの湯音 + 湯船の揺れ + 浴場に響く雫
  // =========================================================================
  else if (trackId === "onsen") {
    // 掛け流しで注がれる温かいお湯のベース（少し右寄りから注ぐ立体感）
    const pour = ctx.createBufferSource();
    pour.buffer = createStereoNoiseBuffer(ctx, "pink", 7);
    pour.loop = true;

    const pourBp = ctx.createBiquadFilter();
    pourBp.type = "bandpass";
    pourBp.frequency.value = 920;
    pourBp.Q.value = 0.85;

    const pourLfo = ctx.createOscillator();
    pourLfo.frequency.value = 0.45;
    const pourLfoGain = ctx.createGain();
    pourLfoGain.gain.value = 180;
    pourLfo.connect(pourLfoGain);
    pourLfoGain.connect(pourBp.frequency);

    const pourGain = ctx.createGain();
    pourGain.gain.value = 0.68;

    const pourPan = createPanner(ctx, 0.25);
    pour.connect(pourBp);
    pourBp.connect(pourGain);
    pourGain.connect(pourPan);
    pourPan.connect(destination);
    registerSource(pour);
    registerSource(pourLfo);

    // 浴場のこもった暖かい低域空間
    const room = ctx.createBufferSource();
    room.buffer = createStereoNoiseBuffer(ctx, "brown", 7);
    room.loop = true;
    const roomLp = ctx.createBiquadFilter();
    roomLp.type = "lowpass";
    roomLp.frequency.value = 320;
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.35;
    room.connect(roomLp);
    roomLp.connect(roomGain);
    roomGain.connect(destination);
    registerSource(room);

    // 湯船のちゃぷちゃぷ＆注ぎ口のドボドボ泡
    scheduleLoop(140, 460, () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const f0 = 220 + Math.random() * 240;
      const dur = 0.055 + Math.random() * 0.075;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, now + dur);

      const env = ctx.createGain();
      const peak = 0.09 + Math.random() * 0.08;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + dur * 0.4);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const panner = createPanner(ctx, 0.1 + (Math.random() - 0.5) * 1.2);
      osc.connect(env);
      env.connect(panner);
      panner.connect(destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    });

    // ときどき天井や岩から落ちる「ポチャン…」という響く雫（温泉らしさ全開）
    scheduleLoop(1400, 3800, () => {
      const now = ctx.currentTime;
      const pan = (Math.random() - 0.5) * 1.4;
      const baseF = 580 + Math.random() * 340;

      // 本体＋2回の小さな残響エコーで浴場の響きを演出
      [0, 0.13, 0.27].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        const t = now + offset;
        const dur = 0.095;
        osc.frequency.setValueAtTime(baseF * 0.72, t);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.65, t + dur);

        const env = ctx.createGain();
        const peak = (0.14 / (idx + 1)) * (idx === 0 ? 1 : 0.45);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(peak, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        const panner = createPanner(ctx, pan * (idx === 0 ? 1 : -0.4));
        osc.connect(env);
        env.connect(panner);
        panner.connect(destination);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      });
    });
  }

  // =========================================================================
  // 5. 深海に潜った時 (deepsea): 重厚な水圧ローエンド + 気泡ボコボコ + 遠鳴き
  // =========================================================================
  else if (trackId === "deepsea") {
    // 水圧を感じる超低域のうねり
    const pressure = ctx.createBufferSource();
    pressure.buffer = createStereoNoiseBuffer(ctx, "brown", 8);
    pressure.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 145;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 50;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    const pGain = ctx.createGain();
    pGain.gain.value = 1.15;

    pressure.connect(lp);
    lp.connect(pGain);
    pGain.connect(destination);
    registerSource(pressure);
    registerSource(lfo);

    // 神秘的な水中ドローン（2本の低音サイン波のゆるやかなうなり）
    [55, 55.35].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      const panner = createPanner(ctx, i === 0 ? -0.35 : 0.35);
      osc.connect(g);
      g.connect(panner);
      panner.connect(destination);
      registerSource(osc);
    });

    // 耳元を立ち昇る水中気泡（ボコボコッ…ポコッ）
    scheduleLoop(750, 2400, () => {
      const now = ctx.currentTime;
      const count = 2 + Math.floor(Math.random() * 4);
      const basePan = (Math.random() - 0.5) * 1.2;

      for (let i = 0; i < count; i++) {
        const t = now + i * (0.07 + Math.random() * 0.08);
        const osc = ctx.createOscillator();
        osc.type = "sine";
        const f0 = 130 + Math.random() * 140;
        const dur = 0.08 + Math.random() * 0.07;

        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.exponentialRampToValueAtTime(f0 * 2.4, t + dur);

        const lpBub = ctx.createBiquadFilter();
        lpBub.type = "lowpass";
        lpBub.frequency.value = 620;

        const env = ctx.createGain();
        const peak = 0.16 + Math.random() * 0.1;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(peak, t + dur * 0.35);
        env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        const panner = createPanner(ctx, basePan + (Math.random() - 0.5) * 0.25);
        osc.connect(lpBub);
        lpBub.connect(env);
        env.connect(panner);
        panner.connect(destination);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      }
    });
  }

  // =========================================================================
  // 6. 静かな波の音 (waves): 迫力ある押し波 + 砕ける泡 + 引き波の明確な周期
  // =========================================================================
  else if (trackId === "waves") {
    // ベース潮騒
    const bed = ctx.createBufferSource();
    bed.buffer = createStereoNoiseBuffer(ctx, "brown", 7);
    bed.loop = true;
    const bedLp = ctx.createBiquadFilter();
    bedLp.type = "lowpass";
    bedLp.frequency.value = 260;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.38;
    bed.connect(bedLp);
    bedLp.connect(bedGain);
    bedGain.connect(destination);
    registerSource(bed);

    // 明確な波の押し引きイベント（約7〜10秒ごとにザザーッ→シュワワ）
    const waveBuf = createStereoNoiseBuffer(ctx, "pink", 10);
    const triggerWave = () => {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = waveBuf;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      const swell = 2.6 + Math.random() * 1.2;
      const recede = 4.2 + Math.random() * 1.5;
      const total = swell + recede;

      // 波が砕ける瞬間に高域の泡が一気に開く
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.exponentialRampToValueAtTime(2800, now + swell);
      lp.frequency.exponentialRampToValueAtTime(240, now + total);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.92, now + swell * 0.92);
      env.gain.exponentialRampToValueAtTime(0.01, now + total);

      // 左から右へゆるやかに広がる波打ち際
      const panner = ctx.createStereoPanner();
      const dir = Math.random() < 0.5 ? -1 : 1;
      panner.pan.setValueAtTime(dir * 0.35, now);
      panner.pan.linearRampToValueAtTime(-dir * 0.35, now + total);

      src.connect(lp);
      lp.connect(env);
      env.connect(panner);
      panner.connect(destination);

      src.start(now);
      src.stop(now + total + 0.05);
    };

    // 開始直後に1波目をすぐ鳴らす
    if (ctx.state === "running") {
      triggerWave();
    }
    scheduleLoop(5800, 8200, triggerWave);
  }

  // =========================================================================
  // 7. 夜の森・そよ風 (forest): 木々を揺らす立体的な風 + 遠くの虫の声
  // =========================================================================
  else if (trackId === "forest") {
    // 左右独立した風の揺らぎ（木々の葉擦れ）
    [-0.55, 0.55].forEach((panPos, idx) => {
      const wind = ctx.createBufferSource();
      wind.buffer = createStereoNoiseBuffer(ctx, "pink", 7);
      wind.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = idx === 0 ? 540 : 720;
      bp.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = idx === 0 ? 0.11 : 0.085;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 300;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      const g = ctx.createGain();
      g.gain.value = 0.55;

      const panner = createPanner(ctx, panPos);
      wind.connect(bp);
      bp.connect(g);
      g.connect(panner);
      panner.connect(destination);
      registerSource(wind);
      registerSource(lfo);
    });

    // 遠くで鳴くコオロギ・スズムシ風の澄んだ鳴き声（リリリリ…）
    scheduleLoop(1100, 3200, () => {
      const now = ctx.currentTime;
      const pulses = 3 + Math.floor(Math.random() * 4);
      const baseFreq = 3900 + Math.random() * 600;
      const pan = (Math.random() - 0.5) * 1.6;

      for (let i = 0; i < pulses; i++) {
        const t = now + i * 0.055;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = baseFreq;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.045, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

        const panner = createPanner(ctx, pan);
        osc.connect(env);
        env.connect(panner);
        panner.connect(destination);
        osc.start(t);
        osc.stop(t + 0.048);
      }
    });
  }

  // =========================================================================
  // 8. 交差点・街の雑踏 (city): 街の環境音 + 通り過ぎる車 + 人のざわめき
  // =========================================================================
  else if (trackId === "city") {
    // 街全体のベース（遠くの道路・空調・都会の低域）
    const ambience = ctx.createBufferSource();
    ambience.buffer = createStereoNoiseBuffer(ctx, "brown", 7);
    ambience.loop = true;
    const ambLp = ctx.createBiquadFilter();
    ambLp.type = "lowpass";
    ambLp.frequency.value = 420;
    const ambGain = ctx.createGain();
    ambGain.gain.value = 0.58;
    ambience.connect(ambLp);
    ambLp.connect(ambGain);
    ambGain.connect(destination);
    registerSource(ambience);

    // 人のざわめき（会話フォルマント帯域 450Hz / 1150Hz / 2200Hz の揺らぐ層）
    [
      { freq: 480, q: 2.2, gain: 0.24, pan: -0.45, lfoHz: 0.35 },
      { freq: 1180, q: 2.5, gain: 0.2, pan: 0.45, lfoHz: 0.47 },
      { freq: 2150, q: 3.0, gain: 0.11, pan: 0.0, lfoHz: 0.62 },
    ].forEach((band) => {
      const crowd = ctx.createBufferSource();
      crowd.buffer = createStereoNoiseBuffer(ctx, "pink", 6);
      crowd.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = band.freq;
      bp.Q.value = band.q;

      const g = ctx.createGain();
      g.gain.value = band.gain;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = band.lfoHz;
      const lfoG = ctx.createGain();
      lfoG.gain.value = band.gain * 0.45;
      lfo.connect(lfoG);
      lfoG.connect(g.gain);

      const panner = createPanner(ctx, band.pan);
      crowd.connect(bp);
      bp.connect(g);
      g.connect(panner);
      panner.connect(destination);
      registerSource(crowd);
      registerSource(lfo);
    });

    // 左右へ通り過ぎる車の走行音（ドップラー＋ステレオパン通過）
    const carNoiseBuf = createStereoNoiseBuffer(ctx, "pink", 4);
    const triggerCarPass = () => {
      const now = ctx.currentTime;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const dur = 2.4 + Math.random() * 1.8;
      const mid = dur * 0.48;

      const src = ctx.createBufferSource();
      src.buffer = carNoiseBuf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.1;
      // 近づくほど高く、遠ざかると低くなるドップラー感
      bp.frequency.setValueAtTime(580, now);
      bp.frequency.exponentialRampToValueAtTime(920, now + mid);
      bp.frequency.exponentialRampToValueAtTime(340, now + dur);

      const env = ctx.createGain();
      const peak = 0.42 + Math.random() * 0.25;
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(peak, now + mid);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(dir * 0.9, now);
      panner.pan.linearRampToValueAtTime(-dir * 0.9, now + dur);

      src.connect(bp);
      bp.connect(env);
      env.connect(panner);
      panner.connect(destination);
      src.start(now);
      src.stop(now + dur + 0.05);
    };

    if (ctx.state === "running") {
      triggerCarPass();
    }
    scheduleLoop(1800, 4200, triggerCarPass);
  }

  // =========================================================================
  // 9. キーボード打鍵音 (typing): コトコト打鍵 + リズム抑揚 + Enter/Space
  // =========================================================================
  else if (trackId === "typing") {
    const clickBuf = createStereoNoiseBuffer(ctx, "white", 0.05);
    let burstLeft = 5 + Math.floor(Math.random() * 9);
    let timerId: number | null = null;

    const scheduleKey = () => {
      if (!active) return;
      const isEndOfPhrase = burstLeft <= 0;
      const delay = isEndOfPhrase
        ? 380 + Math.random() * 680
        : 68 + Math.random() * 92;

      if (isEndOfPhrase) {
        burstLeft = 4 + Math.floor(Math.random() * 11);
      } else {
        burstLeft -= 1;
      }

      timerId = window.setTimeout(() => {
        if (!active) return;
        if (ctx.state === "running") {
          const now = ctx.currentTime;
          const isHeavyKey = isEndOfPhrase || Math.random() < 0.14;
          const pan = isEndOfPhrase ? 0.45 : (Math.random() - 0.5) * 0.8;

          // 1) スイッチのシャープな打鍵アタック
          const noise = ctx.createBufferSource();
          noise.buffer = clickBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = isHeavyKey
            ? 1450 + Math.random() * 450
            : 2100 + Math.random() * 1200;
          bp.Q.value = 1.9;

          const clickEnv = ctx.createGain();
          const peak = isHeavyKey ? 0.34 : 0.22 + Math.random() * 0.1;
          clickEnv.gain.setValueAtTime(0.0001, now);
          clickEnv.gain.exponentialRampToValueAtTime(peak, now + 0.002);
          clickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

          const panner = createPanner(ctx, pan);
          noise.connect(bp);
          bp.connect(clickEnv);
          clickEnv.connect(panner);
          panner.connect(destination);
          noise.start(now);
          noise.stop(now + 0.03);

          // 2) キーキャップ底打ちの「コトッ」というボディ共鳴
          const thock = ctx.createOscillator();
          thock.type = "triangle";
          const f0 = isHeavyKey ? 165 : 220 + Math.random() * 85;
          thock.frequency.setValueAtTime(f0, now);
          thock.frequency.exponentialRampToValueAtTime(f0 * 0.42, now + 0.032);

          const thockEnv = ctx.createGain();
          thockEnv.gain.setValueAtTime(0.0001, now);
          thockEnv.gain.exponentialRampToValueAtTime(
            isHeavyKey ? 0.3 : 0.19,
            now + 0.003
          );
          thockEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

          thock.connect(thockEnv);
          thockEnv.connect(panner);
          thock.start(now);
          thock.stop(now + 0.048);
        }
        scheduleKey();
      }, delay);
    };

    scheduleKey();
    cleanups.push(() => {
      if (timerId !== null) window.clearTimeout(timerId);
    });
  }

  // =========================================================================
  // 10. ディープ・ブラウンノイズ (brown): 包み込む重厚なステレオ低域
  // =========================================================================
  else {
    const src = ctx.createBufferSource();
    src.buffer = createStereoNoiseBuffer(ctx, "brown", 8);
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 340;

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = "lowshelf";
    lowShelf.frequency.value = 120;
    lowShelf.gain.value = 4.5;

    const g = ctx.createGain();
    g.gain.value = 0.72;

    src.connect(lp);
    lp.connect(lowShelf);
    lowShelf.connect(g);
    g.connect(destination);
    registerSource(src);
  }

  return {
    stop: () => {
      active = false;
      cleanups.forEach((fn) => fn());
    },
  };
}
