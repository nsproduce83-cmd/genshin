"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ASMR_RING_GROUPS,
  ASMR_TRACKS,
  CURATED_PRESETS,
  DEFAULT_VOLUMES,
  MOOD_CHIPS,
  type AsmrRingGroup,
  type SavedPreset,
} from "@/lib/asmr/tracks";
import { startSynthTrack, type SynthHandle } from "@/lib/asmr/synthEngine";
import AsmrGuideSection from "./AsmrGuideSection";
import AsmrPrSection from "./AsmrPrSection";

const PRESETS_STORAGE_KEY = "nsproduce_lab_asmr_presets_v1";
const SLEEP_OPTIONS_MINUTES = [15, 30, 60] as const;
const FADE_OUT_DURATION_SECONDS = 15;
const MASTER_GAIN_BOOST = 2.2; // スマホでも十分聴こえるマスター出力ブースト（後ろのリミッターで音割れ防止）
const RING_RADIUS_PERCENT = 41.2;
const KNOB_RADIUS = 28;
const KNOB_CIRCUMFERENCE = 2 * Math.PI * KNOB_RADIUS;
const KNOB_ARC_RATIO = 0.75; // 270° ロータリーノブゲージ
const KNOB_ARC_LENGTH = KNOB_CIRCUMFERENCE * KNOB_ARC_RATIO;

type ToolModal = "curated" | "auto" | "presets" | "timer" | "share" | "fx" | null;

type FxSettings = {
  low: number; // -12 .. +12 dB
  mid: number; // -12 .. +12 dB
  high: number; // -12 .. +12 dB
  reverb: number; // 0 .. 1
  chorus: number; // 0 .. 1
};

const DEFAULT_FX: FxSettings = {
  low: 0,
  mid: 0,
  high: 0,
  reverb: 0,
  chorus: 0,
};

const FX_PRESETS: { id: string; label: string; fx: FxSettings }[] = [
  { id: "flat", label: "標準", fx: DEFAULT_FX },
  {
    id: "sleep",
    label: "こもり・入眠",
    fx: { low: 4, mid: -2, high: -8, reverb: 0.28, chorus: 0.1 },
  },
  {
    id: "hall",
    label: "風呂場・空間",
    fx: { low: 2, mid: 1, high: -2, reverb: 0.65, chorus: 0.12 },
  },
  {
    id: "clear",
    label: "クリア・涼しげ",
    fx: { low: -4, mid: 0, high: 6, reverb: 0.15, chorus: 0 },
  },
  {
    id: "dream",
    label: "幻想・ドリーム",
    fx: { low: 2, mid: -1, high: -3, reverb: 0.58, chorus: 0.55 },
  },
];

// ステレオ空間リバーブ用の滑らかなインパルス応答（IR）を動的生成
function createReverbImpulse(
  ctx: AudioContext,
  durationSec = 2.4,
  decay = 2.6
): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const buffer = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // 高域を少し丸めた自然で暖かい残響
      lp += 0.32 * (white - lp);
      data[i] = lp * env;
    }
  }
  return buffer;
}

function TipBadge({ text, align = "left" }: { text: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className={`asmr-tip ${open ? "is-open" : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="asmr-tip__btn"
        aria-label="説明を表示"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        ?
      </button>
      {open && (
        <span
          role="tooltip"
          className={`asmr-tip__bubble asmr-tip__bubble--${align}`}
        >
          {text}
        </span>
      )}
    </span>
  );
}

function TrackIcon({ id }: { id: string }) {
  switch (id) {
    case "rain":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24" />
          <path d="M8 19v2" />
          <path d="M12 17v4" />
          <path d="M16 19v2" />
        </svg>
      );
    case "fire":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
      );
    case "typing":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <path d="M6 10h.01" />
          <path d="M10 10h.01" />
          <path d="M14 10h.01" />
          <path d="M18 10h.01" />
          <path d="M8 14h8" />
        </svg>
      );
    case "waves":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 10c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
          <path d="M2 16c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
        </svg>
      );
    case "storm":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" />
          <path d="m13 12-3 5h4l-3 5" />
        </svg>
      );
    case "stream":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 7c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2" />
          <path d="M3 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2" />
          <path d="M3 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2" />
        </svg>
      );
    case "onsen":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 4c0 1.5-1.5 2-1.5 3.5S8 9.5 8 11" />
          <path d="M12 3c0 1.5-1.5 2-1.5 3.5S12 8.5 12 10" />
          <path d="M16 4c0 1.5-1.5 2-1.5 3.5S16 9.5 16 11" />
          <path d="M3 14h18v1a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-1z" />
        </svg>
      );
    case "deepsea":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="15" r="3" />
          <circle cx="16" cy="11" r="2" />
          <circle cx="13" cy="6" r="1.5" />
          <path d="M4 20c3-1.5 5 1.5 8 0s5 1.5 8 0" />
        </svg>
      );
    case "city":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18" />
          <path d="M5 21V7l4-2v16" />
          <path d="M13 21V3l6 3v15" />
          <path d="M9 11h4" />
          <path d="M16 10h.01" />
          <path d="M16 14h.01" />
        </svg>
      );
    case "train":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="3" width="16" height="14" rx="3" />
          <path d="M4 11h16" />
          <path d="M12 3v8" />
          <path d="m8 17-2 4" />
          <path d="m16 17 2 4" />
          <circle cx="8.5" cy="14" r="0.8" fill="currentColor" />
          <circle cx="15.5" cy="14" r="0.8" fill="currentColor" />
        </svg>
      );
    case "drive":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 17h14v-5l-2.5-5h-9L5 12v5z" />
          <path d="M5 12h14" />
          <circle cx="7.5" cy="17" r="1.5" />
          <circle cx="16.5" cy="17" r="1.5" />
        </svg>
      );
    case "ice":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12l-1.5 16a2 2 0 0 1-2 1.8h-5a2 2 0 0 1-2-1.8L6 3z" />
          <rect x="9.5" y="7.5" width="4.5" height="4.5" rx="0.8" transform="rotate(14 11.75 9.75)" />
          <path d="M7 13.5h10" />
        </svg>
      );
    case "shower":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4l4 4" />
          <path d="M13.5 6.5a4.95 4.95 0 0 0-7 7" />
          <path d="M15 5 5 15" />
          <path d="M14 17v.01" />
          <path d="M10 16v.01" />
          <path d="M13 13v.01" />
          <path d="M16 10v.01" />
          <path d="M11 20v.01" />
          <path d="M17 14v.01" />
          <path d="M20 11v.01" />
        </svg>
      );
    case "shampoo":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="14" r="4" />
          <circle cx="15.5" cy="10" r="3" />
          <circle cx="15" cy="16.5" r="2" />
          <circle cx="8" cy="7.5" r="1.8" />
        </svg>
      );
    case "living":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="7" width="18" height="12" rx="2" />
          <path d="m8 3 4 4 4-4" />
          <path d="M7 21h10" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12h2" />
          <path d="M6 8v8" />
          <path d="M10 5v14" />
          <path d="M14 9v6" />
          <path d="M18 7v10" />
          <path d="M22 12h-2" />
        </svg>
      );
  }
}

export default function AsmrMixerClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // 初回マウント時にURLパラメータから音量バランスを復元
  const [volumes, setVolumes] = useState<Record<string, number>>(() => {
    const hasAnyParam = ASMR_TRACKS.some((t) => searchParams.has(t.id));
    if (!hasAnyParam) return { ...DEFAULT_VOLUMES };

    const restored: Record<string, number> = {};
    ASMR_TRACKS.forEach((track) => {
      const raw = searchParams.get(track.id);
      const parsed = raw !== null ? parseFloat(raw) : 0;
      restored[track.id] = !Number.isNaN(parsed)
        ? Math.min(1, Math.max(0, parsed))
        : 0;
    });
    return restored;
  });

  const [ringGroup, setRingGroup] = useState<AsmrRingGroup>("nature");
  const latestRingGroupRef = useRef<AsmrRingGroup>(ringGroup);
  const [focusedTrackId, setFocusedTrackId] = useState<string>("rain");
  const [draggingTrackId, setDraggingTrackId] = useState<string | null>(null);
  const [masterVolume, setMasterVolume] = useState(0.8);
  const [isPlaying, setIsPlaying] = useState(false);
  const [eqEnabled, setEqEnabled] = useState(true);
  const [fx, setFx] = useState<FxSettings>({ ...DEFAULT_FX });
  const [openModal, setOpenModal] = useState<ToolModal>(null);
  const [copied, setCopied] = useState(false);

  // スリープタイマー
  const [selectedMinutes, setSelectedMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const sleepEndTimeRef = useRef<number | null>(null);
  const isFadingOutRef = useRef(false);

  // プリセット
  const [presets, setPresets] = useState<SavedPreset[]>([]);
  const [presetName, setPresetName] = useState("");
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // おまかせブレンド
  const [moodInput, setMoodInput] = useState("");
  const [blendResult, setBlendResult] = useState<{
    mixName: string;
    reason: string;
  } | null>(null);
  const [blendError, setBlendError] = useState<string | null>(null);
  const [isGeneratingMix, setIsGeneratingMix] = useState(false);

  // Web Audio API & Analyser & Canvas
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const fxNodesRef = useRef<{
    low: BiquadFilterNode;
    mid: BiquadFilterNode;
    high: BiquadFilterNode;
    chorusDry: GainNode;
    chorusWet: GainNode;
    reverbDry: GainNode;
    reverbWet: GainNode;
  } | null>(null);
  const eqCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gainNodesRef = useRef<Record<string, GainNode>>({});
  const audioElementsRef = useRef<Record<string, HTMLAudioElement>>({});
  const synthHandlesRef = useRef<Record<string, SynthHandle>>({});
  const brokenAudioRef = useRef<Record<string, boolean>>({});
  const latestVolumesRef = useRef(volumes);
  const latestMasterRef = useRef(masterVolume);
  const latestFxRef = useRef(fx);
  const isPlayingRef = useRef(isPlaying);
  const knobDragRef = useRef<{
    trackId: string;
    pointerId: number;
    startY: number;
    startVol: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    latestRingGroupRef.current = ringGroup;
  }, [ringGroup]);

  useEffect(() => {
    latestVolumesRef.current = volumes;
  }, [volumes]);

  useEffect(() => {
    latestMasterRef.current = masterVolume;
  }, [masterVolume]);

  useEffect(() => {
    latestFxRef.current = fx;
    const ctx = audioCtxRef.current;
    const nodes = fxNodesRef.current;
    if (!ctx || !nodes) return;
    const now = ctx.currentTime;
    nodes.low.gain.setTargetAtTime(fx.low, now, 0.04);
    nodes.mid.gain.setTargetAtTime(fx.mid, now, 0.04);
    nodes.high.gain.setTargetAtTime(fx.high, now, 0.04);
    nodes.chorusWet.gain.setTargetAtTime(fx.chorus * 0.65, now, 0.04);
    nodes.chorusDry.gain.setTargetAtTime(1 - fx.chorus * 0.25, now, 0.04);
    nodes.reverbWet.gain.setTargetAtTime(fx.reverb * 0.85, now, 0.04);
    nodes.reverbDry.gain.setTargetAtTime(1 - fx.reverb * 0.35, now, 0.04);
  }, [fx]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  // Esc キーでモーダルを閉じる
  useEffect(() => {
    if (!openModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenModal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openModal]);

  // localStorage からマイプリセットを読み込み
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedPreset[];
        if (Array.isArray(parsed)) setPresets(parsed);
      }
    } catch (e) {
      console.error("Failed to load ASMR presets:", e);
    }
  }, []);

  const persistPresets = (nextPresets: SavedPreset[]) => {
    setPresets(nextPresets);
    try {
      window.localStorage.setItem(
        PRESETS_STORAGE_KEY,
        JSON.stringify(nextPresets)
      );
    } catch (e) {
      console.error("Failed to save ASMR presets:", e);
    }
  };

  // URLクエリ同期
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      ASMR_TRACKS.forEach((track) => {
        const vol = volumes[track.id] ?? 0;
        if (vol > 0) params.set(track.id, vol.toFixed(2));
      });
      const qs = params.toString();
      const nextUrl = qs ? `${pathname}?${qs}` : pathname;
      router.replace(nextUrl, { scroll: false });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [volumes, pathname, router]);

  // AudioContext + Compressor + AnalyserNode を初期化
  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current) return audioCtxRef.current;

    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = latestMasterRef.current * MASTER_GAIN_BOOST;

    // 1) 3バンド・イコライザー（低音・中音・高音）
    const curFx = latestFxRef.current;
    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = "lowshelf";
    lowFilter.frequency.value = 160;
    lowFilter.gain.value = curFx.low;

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = "peaking";
    midFilter.frequency.value = 1000;
    midFilter.Q.value = 0.9;
    midFilter.gain.value = curFx.mid;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = "highshelf";
    highFilter.frequency.value = 4500;
    highFilter.gain.value = curFx.high;

    // 2) コーラス（Delay + LFO モジュレーション）
    const chorusDry = ctx.createGain();
    chorusDry.gain.value = 1 - curFx.chorus * 0.25;
    const chorusWet = ctx.createGain();
    chorusWet.gain.value = curFx.chorus * 0.65;
    const chorusDelay = ctx.createDelay(0.1);
    chorusDelay.delayTime.value = 0.022;
    const chorusLfo = ctx.createOscillator();
    chorusLfo.type = "sine";
    chorusLfo.frequency.value = 0.45;
    const chorusDepth = ctx.createGain();
    chorusDepth.gain.value = 0.0045;
    chorusLfo.connect(chorusDepth);
    chorusDepth.connect(chorusDelay.delayTime);
    chorusLfo.start();
    const chorusMerge = ctx.createGain();

    // 3) 空間リバーブ（ConvolverNode）
    const reverbDry = ctx.createGain();
    reverbDry.gain.value = 1 - curFx.reverb * 0.35;
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = curFx.reverb * 0.85;
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 2.4, 2.6);
    const reverbMerge = ctx.createGain();

    // 4) ソフトリミッター & アナライザー
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -6;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.16;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    // 接続: master -> EQ -> Chorus -> Reverb -> Compressor -> Analyser -> destination
    master.connect(lowFilter);
    lowFilter.connect(midFilter);
    midFilter.connect(highFilter);

    highFilter.connect(chorusDry);
    highFilter.connect(chorusDelay);
    chorusDelay.connect(chorusWet);
    chorusDry.connect(chorusMerge);
    chorusWet.connect(chorusMerge);

    chorusMerge.connect(reverbDry);
    chorusMerge.connect(convolver);
    convolver.connect(reverbWet);
    reverbDry.connect(reverbMerge);
    reverbWet.connect(reverbMerge);

    reverbMerge.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(ctx.destination);

    masterGainRef.current = master;
    analyserRef.current = analyser;
    fxNodesRef.current = {
      low: lowFilter,
      mid: midFilter,
      high: highFilter,
      chorusDry,
      chorusWet,
      reverbDry,
      reverbWet,
    };

    ASMR_TRACKS.forEach((track) => {
      const gain = ctx.createGain();
      gain.gain.value = latestVolumesRef.current[track.id] ?? 0;
      gain.connect(master);
      gainNodesRef.current[track.id] = gain;
    });

    return ctx;
  }, []);

  // 円形イコライザー Canvas アニメーション（ブレンドした各音の色・方向・音量＋リアルタイム周波数に連動）
  useEffect(() => {
    const canvas = eqCanvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;

    const size = 520;
    const cx = size / 2;
    const cy = size / 2;
    const barCount = 60;
    const innerRadius = 80;
    const maxBarLen = 50;

    if (!eqEnabled || !isPlaying) {
      ctx2d.clearRect(0, 0, size, size);
      return;
    }

    let rafId = 0;
    const freqData = new Uint8Array(64);
    const smoothed = new Float32Array(barCount);

    const draw = (timeMs: number) => {
      ctx2d.clearRect(0, 0, size, size);

      const analyser = analyserRef.current;
      if (analyser) {
        analyser.getByteFrequencyData(freqData);
      }

      const vols = latestVolumesRef.current;
      const curGroup = latestRingGroupRef.current;
      const groupTracks = ASMR_TRACKS.filter((t) => t.ringGroup === curGroup);
      const activeInGroup = groupTracks
        .map((t, idx) => ({
          track: t,
          vol: vols[t.id] ?? 0,
          angle: (idx / groupTracks.length) * Math.PI * 2 - Math.PI / 2,
        }))
        .filter((item) => item.vol > 0);
      // もし別タブの音だけが鳴っている場合も全体から拾って綺麗に光らせる
      const activeList =
        activeInGroup.length > 0
          ? activeInGroup
          : ASMR_TRACKS.map((t, idx) => ({
              track: t,
              vol: vols[t.id] ?? 0,
              angle: (idx / ASMR_TRACKS.length) * Math.PI * 2 - Math.PI / 2,
            })).filter((item) => item.vol > 0);

      if (activeList.length > 0) {
        const tSec = timeMs * 0.001;

        for (let i = 0; i < barCount; i++) {
          const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;

          // このバーの方向に最も影響の強いアクティブトラックの色と重みを算出
          let dominant = activeList[0];
          let bestInfluence = -1;
          let combinedWeight = 0;

          for (const item of activeList) {
            let diff = Math.abs(angle - item.angle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            // ガウス的な角度重み（各トラックの方向付近が強く光る）
            const angularFactor = Math.exp(-(diff * diff) / 0.28);
            const influence = item.vol * (0.35 + angularFactor * 1.15);
            combinedWeight += item.vol * angularFactor;
            if (influence > bestInfluence) {
              bestInfluence = influence;
              dominant = item;
            }
          }

          // リアルタイム周波数（低〜中域中心に見栄えよくマッピング）
          const bin = Math.floor(((i * 7) % 36) + 2);
          const rawSpec = (freqData[bin] ?? 0) / 255;
          // 静かな環境音でも優雅に揺らぐ微細なモーションを加味
          const gentleWave =
            0.16 +
            0.12 * Math.sin(tSec * 2.6 + i * 0.45) +
            0.08 * Math.cos(tSec * 1.7 - i * 0.3);

          const energy = Math.min(
            1,
            (rawSpec * 0.85 + gentleWave * 0.55) *
              Math.min(1.25, 0.35 + combinedWeight * 0.9)
          );

          smoothed[i] = smoothed[i] * 0.72 + energy * 0.28;
          const barLen = 5 + smoothed[i] * maxBarLen;

          const x1 = cx + Math.cos(angle) * innerRadius;
          const y1 = cy + Math.sin(angle) * innerRadius;
          const x2 = cx + Math.cos(angle) * (innerRadius + barLen);
          const y2 = cy + Math.sin(angle) * (innerRadius + barLen);

          ctx2d.beginPath();
          ctx2d.moveTo(x1, y1);
          ctx2d.lineTo(x2, y2);
          ctx2d.strokeStyle = dominant.track.accent;
          ctx2d.globalAlpha = 0.28 + smoothed[i] * 0.68;
          ctx2d.lineWidth = 3.2;
          ctx2d.lineCap = "round";
          ctx2d.stroke();
        }
        ctx2d.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx2d.clearRect(0, 0, size, size);
    };
  }, [eqEnabled, isPlaying]);

  const startTrackSource = useCallback(
    async (trackId: string) => {
      const ctx = ensureAudioContext();
      const gainNode = gainNodesRef.current[trackId];
      const track = ASMR_TRACKS.find((t) => t.id === trackId);
      if (!gainNode || !track) return;

      // 既に読み込み失敗したトラックのみシンセへフォールバック（通常はHEAD不要で即再生）
      if (!brokenAudioRef.current[trackId]) {
        let audio = audioElementsRef.current[trackId];
        if (!audio) {
          audio = new Audio(track.src);
          audio.loop = true;
          audio.crossOrigin = "anonymous";
          audio.preload = "auto";
          audio.addEventListener("error", () => {
            brokenAudioRef.current[trackId] = true;
            if (isPlayingRef.current && (latestVolumesRef.current[trackId] ?? 0) > 0) {
              if (!synthHandlesRef.current[trackId]) {
                synthHandlesRef.current[trackId] = startSynthTrack(
                  ctx,
                  trackId,
                  gainNode
                );
              }
            }
          });
          const source = ctx.createMediaElementSource(audio);
          source.connect(gainNode);
          audioElementsRef.current[trackId] = audio;
        }
        if (audio.paused) {
          try {
            await audio.play();
          } catch {
            // ブラウザ再生制限等の場合はエラー扱いしない
          }
        }
        return;
      }

      if (!synthHandlesRef.current[trackId]) {
        synthHandlesRef.current[trackId] = startSynthTrack(
          ctx,
          trackId,
          gainNode
        );
      }
    },
    [ensureAudioContext]
  );

  const stopTrackSource = useCallback((trackId: string) => {
    const audio = audioElementsRef.current[trackId];
    if (audio && !audio.paused) audio.pause();
    const synth = synthHandlesRef.current[trackId];
    if (synth) {
      synth.stop();
      delete synthHandlesRef.current[trackId];
    }
  }, []);

  const handlePause = useCallback(() => {
    ASMR_TRACKS.forEach((track) => stopTrackSource(track.id));

    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(
        latestMasterRef.current * MASTER_GAIN_BOOST,
        ctx.currentTime
      );
    }

    isFadingOutRef.current = false;
    setIsPlaying(false);
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = "paused";
    }
  }, [stopTrackSource]);

  const playWithVolumes = useCallback(
    async (targetVolumes: Record<string, number>) => {
      const ctx = ensureAudioContext();
      if (ctx.state === "suspended") await ctx.resume();

      const master = masterGainRef.current;
      if (master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(
          latestMasterRef.current * MASTER_GAIN_BOOST,
          ctx.currentTime,
          0.05
        );
      }
      isFadingOutRef.current = false;

      await Promise.all(
        ASMR_TRACKS.map(async (track) => {
          const vol = targetVolumes[track.id] ?? 0;
          const gainNode = gainNodesRef.current[track.id];
          if (gainNode) {
            gainNode.gain.cancelScheduledValues(ctx.currentTime);
            gainNode.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
          }
          if (vol > 0) {
            await startTrackSource(track.id);
          } else {
            stopTrackSource(track.id);
          }
        })
      );

      setIsPlaying(true);

      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: "My Custom ASMR Mix",
          artist: "NSproduce Lab",
          album: "ASMR Sound Mixer",
        });
        navigator.mediaSession.playbackState = "playing";
        navigator.mediaSession.setActionHandler("play", () => {
          void playWithVolumes(latestVolumesRef.current);
        });
        navigator.mediaSession.setActionHandler("pause", () => {
          handlePause();
        });
      }
    },
    [ensureAudioContext, handlePause, startTrackSource, stopTrackSource]
  );

  const handlePlay = async () => {
    const hasActive = ASMR_TRACKS.some(
      (t) => (latestVolumesRef.current[t.id] ?? 0) > 0
    );
    if (!hasActive) {
      setVolumes({ ...DEFAULT_VOLUMES });
      await playWithVolumes(DEFAULT_VOLUMES);
      return;
    }
    await playWithVolumes(latestVolumesRef.current);
  };

  const handleMasterVolumeChange = (nextVal: number) => {
    setMasterVolume(nextVal);
    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (ctx && master && !isFadingOutRef.current) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(
        nextVal * MASTER_GAIN_BOOST,
        ctx.currentTime,
        0.04
      );
    }
  };

  const handleVolumeChange = async (trackId: string, newVolume: number) => {
    setVolumes((prev) => ({ ...prev, [trackId]: newVolume }));
    setActivePresetId(null);

    const ctx = audioCtxRef.current;
    const gainNode = gainNodesRef.current[trackId];
    if (ctx && gainNode) {
      gainNode.gain.cancelScheduledValues(ctx.currentTime);
      gainNode.gain.setTargetAtTime(newVolume, ctx.currentTime, 0.05);
    }

    if (isPlayingRef.current) {
      if (newVolume > 0) {
        await startTrackSource(trackId);
      } else {
        stopTrackSource(trackId);
      }
    }
  };

  const handleRingNodeClick = async (trackId: string) => {
    const currentVol = volumes[trackId] ?? 0;
    if (focusedTrackId === trackId) {
      await handleVolumeChange(trackId, currentVol > 0 ? 0 : 1);
      return;
    }
    setFocusedTrackId(trackId);
    if (currentVol === 0) {
      await handleVolumeChange(trackId, 0.6);
    }
  };

  // ロータリーつまみ：上下ドラッグで音量調整（移動が小さければ通常のタップ判定）
  const handleKnobPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    trackId: string
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    knobDragRef.current = {
      trackId,
      pointerId: e.pointerId,
      startY: e.clientY,
      startVol: latestVolumesRef.current[trackId] ?? 0,
      moved: false,
    };
  };

  const handleKnobPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    trackId: string
  ) => {
    const drag = knobDragRef.current;
    if (!drag || drag.trackId !== trackId || drag.pointerId !== e.pointerId) {
      return;
    }
    const deltaY = drag.startY - e.clientY; // 上ドラッグでプラス
    if (!drag.moved && Math.abs(deltaY) > 5) {
      drag.moved = true;
      setDraggingTrackId(trackId);
      setFocusedTrackId(trackId);
    }
    if (drag.moved) {
      const nextVol = Math.round(
        Math.min(1, Math.max(0, drag.startVol + deltaY / 115)) * 100
      ) / 100;
      void handleVolumeChange(trackId, nextVol);
    }
  };

  const handleKnobPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    trackId: string
  ) => {
    const drag = knobDragRef.current;
    if (!drag || drag.trackId !== trackId || drag.pointerId !== e.pointerId) {
      return;
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = drag.moved;
    knobDragRef.current = null;
    setDraggingTrackId(null);

    if (!wasMoved) {
      void handleRingNodeClick(trackId);
    }
  };

  const handleKnobPointerCancel = (
    e: React.PointerEvent<HTMLButtonElement>,
    trackId: string
  ) => {
    const drag = knobDragRef.current;
    if (!drag || drag.trackId !== trackId || drag.pointerId !== e.pointerId) {
      return;
    }
    knobDragRef.current = null;
    setDraggingTrackId(null);
  };

  const handleKnobWheel = (
    e: React.WheelEvent<HTMLButtonElement>,
    trackId: string
  ) => {
    e.preventDefault();
    const current = latestVolumesRef.current[trackId] ?? 0;
    const step = e.deltaY < 0 ? 0.05 : -0.05;
    const nextVol =
      Math.round(Math.min(1, Math.max(0, current + step)) * 100) / 100;
    setFocusedTrackId(trackId);
    void handleVolumeChange(trackId, nextVol);
  };

  const handleResetAll = () => {
    const zeroed: Record<string, number> = {};
    ASMR_TRACKS.forEach((t) => {
      zeroed[t.id] = 0;
    });
    setVolumes(zeroed);
    setActivePresetId(null);
    if (isPlaying) handlePause();
  };

  const cancelSleepTimer = useCallback(() => {
    setSelectedMinutes(null);
    setRemainingSeconds(null);
    sleepEndTimeRef.current = null;

    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (isFadingOutRef.current && ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(
        latestMasterRef.current * MASTER_GAIN_BOOST,
        ctx.currentTime,
        0.1
      );
    }
    isFadingOutRef.current = false;
  }, []);

  const handleSelectSleepTimer = async (minutes: number) => {
    if (selectedMinutes === minutes) {
      cancelSleepTimer();
      return;
    }
    const totalSec = minutes * 60;
    setSelectedMinutes(minutes);
    setRemainingSeconds(totalSec);
    sleepEndTimeRef.current = Date.now() + totalSec * 1000;
    isFadingOutRef.current = false;

    if (!isPlaying) await handlePlay();
  };

  useEffect(() => {
    if (!selectedMinutes || !sleepEndTimeRef.current) return;

    const interval = window.setInterval(() => {
      if (!sleepEndTimeRef.current) return;
      const diffMs = sleepEndTimeRef.current - Date.now();
      const diffSec = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSeconds(diffSec);

      if (
        diffSec <= FADE_OUT_DURATION_SECONDS &&
        diffSec > 0 &&
        !isFadingOutRef.current &&
        isPlayingRef.current
      ) {
        const ctx = audioCtxRef.current;
        const master = masterGainRef.current;
        if (ctx && master) {
          isFadingOutRef.current = true;
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setValueAtTime(
            latestMasterRef.current * MASTER_GAIN_BOOST,
            ctx.currentTime
          );
          master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + diffSec);
        }
      }

      if (diffMs <= 0) {
        handlePause();
        setSelectedMinutes(null);
        setRemainingSeconds(null);
        sleepEndTimeRef.current = null;
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [selectedMinutes, handlePause]);

  const formatSeconds = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const handleApplyCurated = async (
    presetId: string,
    nextVols: Record<string, number>
  ) => {
    const normalized: Record<string, number> = {};
    let topTrack = ASMR_TRACKS[0].id;
    let maxV = -1;
    ASMR_TRACKS.forEach((t) => {
      const v = nextVols[t.id] ?? 0;
      normalized[t.id] = v;
      if (v > maxV) {
        maxV = v;
        topTrack = t.id;
      }
    });
    setVolumes(normalized);
    const topTr = ASMR_TRACKS.find((t) => t.id === topTrack);
    if (topTr) setRingGroup(topTr.ringGroup);
    setFocusedTrackId(topTrack);
    setActivePresetId(`curated:${presetId}`);
    await playWithVolumes(normalized);
    setOpenModal(null);
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;

    const snapshot: Record<string, number> = {};
    ASMR_TRACKS.forEach((t) => {
      snapshot[t.id] = Math.round((volumes[t.id] ?? 0) * 100) / 100;
    });

    const newPreset: SavedPreset = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now()),
      name: trimmed,
      volumes: snapshot,
      fx: { ...fx },
      createdAt: new Date().toISOString(),
    };

    persistPresets([newPreset, ...presets]);
    setPresetName("");
    setActivePresetId(newPreset.id);
  };

  const handleApplyUserPreset = async (preset: SavedPreset) => {
    const normalized: Record<string, number> = {};
    let topTrack = ASMR_TRACKS[0].id;
    let maxV = -1;
    ASMR_TRACKS.forEach((t) => {
      const v = preset.volumes[t.id] ?? 0;
      normalized[t.id] = v;
      if (v > maxV) {
        maxV = v;
        topTrack = t.id;
      }
    });
    setVolumes(normalized);
    setFx(preset.fx ? { ...preset.fx } : { ...DEFAULT_FX });
    const topTr = ASMR_TRACKS.find((t) => t.id === topTrack);
    if (topTr) setRingGroup(topTr.ringGroup);
    setFocusedTrackId(topTrack);
    setActivePresetId(preset.id);
    await playWithVolumes(normalized);
    setOpenModal(null);
  };

  const handleDeletePreset = (id: string) => {
    persistPresets(presets.filter((p) => p.id !== id));
    if (activePresetId === id) setActivePresetId(null);
  };

  const handleGenerateBlend = async (presetPrompt?: string) => {
    const query = (presetPrompt ?? moodInput).trim();
    if (!query || isGeneratingMix) return;

    if (presetPrompt) setMoodInput(presetPrompt);
    setIsGeneratingMix(true);
    setBlendError(null);
    setActivePresetId(null);

    try {
      const res = await fetch("/api/asmr/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood: query }),
      });

      const data = (await res.json()) as {
        mixName?: string;
        volumes?: Record<string, number>;
        reason?: string;
        error?: string;
      };

      if (!res.ok || !data.volumes) {
        throw new Error(
          data.error ||
            "うまく調合できませんでした。少し時間をおいてもう一度お試しください。"
        );
      }

      setVolumes(data.volumes);
      const topEntry = Object.entries(data.volumes).sort(
        (a, b) => b[1] - a[1]
      )[0];
      if (topEntry && topEntry[1] > 0) {
        const topTr = ASMR_TRACKS.find((t) => t.id === topEntry[0]);
        if (topTr) setRingGroup(topTr.ringGroup);
        setFocusedTrackId(topEntry[0]);
      }

      setBlendResult({
        mixName: data.mixName || "おすすめブレンド",
        reason: data.reason || "気分に合わせてバランスを調整しました。",
      });

      await playWithVolumes(data.volumes);
    } catch (err) {
      setBlendError(
        err instanceof Error
          ? err.message
          : "うまく調合できませんでした。少し時間をおいてもう一度お試しください。"
      );
    } finally {
      setIsGeneratingMix(false);
    }
  };

  const buildShareUrl = () => {
    const url = new URL(window.location.origin + pathname);
    ASMR_TRACKS.forEach((track) => {
      const vol = volumes[track.id] ?? 0;
      if (vol > 0) url.searchParams.set(track.id, vol.toFixed(2));
    });
    return url.toString();
  };

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(buildShareUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleShareToX = () => {
    const shareUrl = buildShareUrl();
    const activeNames = ASMR_TRACKS.filter((t) => (volumes[t.id] ?? 0) > 0)
      .map((t) => `${t.shortName}(${Math.round((volumes[t.id] ?? 0) * 100)}%)`)
      .join(" × ");

    const text = activeNames
      ? `お気に入りのASMRミックスを作成しました！\n🎧 ${activeNames}\n#ASMR #作業用BGM #NSproduceLab\n`
      : "自分だけの心地よいASMRミックスを作成しました！\n#ASMR #NSproduceLab\n";

    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      text
    )}&url=${encodeURIComponent(shareUrl)}`;
    window.open(intentUrl, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && isPlayingRef.current) {
        void audioCtxRef.current?.resume();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      Object.values(audioElementsRef.current).forEach((a) => a.pause());
      Object.values(synthHandlesRef.current).forEach((s) => s.stop());
      void audioCtxRef.current?.close();
    };
  }, []);

  const activeTracks = ASMR_TRACKS.filter((t) => (volumes[t.id] ?? 0) > 0);
  const hasCustomFx =
    fx.low !== 0 ||
    fx.mid !== 0 ||
    fx.high !== 0 ||
    fx.reverb > 0 ||
    fx.chorus > 0;
  const visibleTracks = ASMR_TRACKS.filter((t) => t.ringGroup === ringGroup);
  const focusedTrack =
    ASMR_TRACKS.find((t) => t.id === focusedTrackId) ?? ASMR_TRACKS[0];
  const focusedVol = volumes[focusedTrack.id] ?? 0;
  const focusedPercent = Math.round(focusedVol * 100);

  const selectTrackAndGroup = (trackId: string) => {
    const tr = ASMR_TRACKS.find((t) => t.id === trackId);
    if (tr) setRingGroup(tr.ringGroup);
    setFocusedTrackId(trackId);
  };

  return (
    <main className="lab-main asmr-page">
      {/* 画面追従の常時固定PRウィジェット */}
      <AsmrPrSection />

      <div className="asmr-aura" aria-hidden="true">
        <span className="asmr-aura__blob asmr-aura__blob--1" />
        <span className="asmr-aura__blob asmr-aura__blob--2" />
      </div>

      <div className="lab-container asmr-content">
        <div className="asmr-topbar">
          <div className="lab-breadcrumb" style={{ marginBottom: 0 }}>
            <Link href="/">← NSproduce Lab トップへ</Link>
          </div>
          <div className="asmr-topbar__right">
            <TipBadge
              align="right"
              text="各つまみを上下ドラッグ（またはホイール）で音量調整できます。タップで選択、選択中にもう一度タップすると 0% ⇄ 100% を即切り替えできます。"
            />
            <div
              className={`asmr-hero__status ${isPlaying ? "is-playing" : ""}`}
              aria-live="polite"
            >
              <span className="asmr-hero__dot" aria-hidden="true" />
              {isPlaying
                ? `再生中（${activeTracks.length}音）`
                : `待機中（${activeTracks.length}音選択）`}
            </div>
          </div>
        </div>

        <header className="asmr-hero-compact">
          <span className="lab-badge" style={{ marginBottom: 6 }}>
            ASMR SOUND MIXER
          </span>
          <h1 className="asmr-hero-compact__title">ASMR サウンドミキサー</h1>
        </header>

        {/* メイン：一画面完結ステージ（セット切替 ＋ 左アイコンメニュー ＋ 中央リング ＋ 右アイコンメニュー ＋ 直下ドック） */}
        <section className="asmr-stage" aria-label="リングサウンドミキサー">
          <div className="asmr-ring-tabs" role="tablist" aria-label="サウンドカテゴリ">
            {ASMR_RING_GROUPS.map((group) => {
              const groupActiveCount = ASMR_TRACKS.filter(
                (t) => t.ringGroup === group.id && (volumes[t.id] ?? 0) > 0
              ).length;
              const isSelected = ringGroup === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setRingGroup(group.id)}
                  className={`asmr-ring-tab ${isSelected ? "is-active" : ""}`}
                >
                  <span>{group.label}</span>
                  {groupActiveCount > 0 && (
                    <span className="asmr-ring-tab__badge">
                      {groupActiveCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="asmr-stage-arena">
            {/* 左サイド：外側アイコンメニュー */}
            <div className="asmr-side-menu asmr-side-menu--left" aria-label="ブレンドメニュー">
              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "curated" ? null : "curated"))
                }
                className={`asmr-tool-orb ${openModal === "curated" ? "is-open" : ""}`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l2.2 5.2L19.5 10l-5.3 1.8L12 17l-2.2-5.2L4.5 10l5.3-1.8L12 3z" />
                  </svg>
                </span>
                <span className="asmr-tool-orb__label">おすすめ</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "auto" ? null : "auto"))
                }
                className={`asmr-tool-orb ${openModal === "auto" ? "is-open" : ""}`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 4V2" />
                    <path d="M15 16v-2" />
                    <path d="M8 9h2" />
                    <path d="M20 9h2" />
                    <path d="M17.8 11.8 19 13" />
                    <path d="M15 9h.01" />
                    <path d="M17.8 6.2 19 5" />
                    <path d="m3 21 9-9" />
                    <path d="M12.2 6.2 11 5" />
                  </svg>
                </span>
                <span className="asmr-tool-orb__label">おまかせ</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "presets" ? null : "presets"))
                }
                className={`asmr-tool-orb ${openModal === "presets" ? "is-open" : ""}`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                  </svg>
                  {presets.length > 0 && (
                    <span className="asmr-tool-orb__badge">{presets.length}</span>
                  )}
                </span>
                <span className="asmr-tool-orb__label">プリセット</span>
              </button>

              <button
                type="button"
                onClick={handleResetAll}
                disabled={activeTracks.length === 0 && !isPlaying}
                className="asmr-tool-orb asmr-tool-orb--danger"
                title="すべてのトラック音量を0%にして停止"
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </span>
                <span className="asmr-tool-orb__label">全リセット</span>
              </button>
            </div>

            {/* 中央：12トラックリング + 内側リアルタイム円形イコライザー + 中央再生コア */}
            <div className="asmr-ring-wrap">
              {/* 外周オービット＆アクティブトラックのスポーク（内側の点線は削除済み） */}
              <svg
                className="asmr-ring-svg"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={RING_RADIUS_PERCENT}
                  className="asmr-ring-orbit"
                />
                {visibleTracks.map((track, idx) => {
                  const vol = volumes[track.id] ?? 0;
                  if (vol <= 0) return null;
                  const angle =
                    (idx / visibleTracks.length) * Math.PI * 2 - Math.PI / 2;
                  const x = (50 + RING_RADIUS_PERCENT * Math.cos(angle)).toFixed(2);
                  const y = (50 + RING_RADIUS_PERCENT * Math.sin(angle)).toFixed(2);
                  return (
                    <line
                      key={track.id}
                      x1="50"
                      y1="50"
                      x2={x}
                      y2={y}
                      stroke={track.accent}
                      strokeWidth={(0.4 + vol * 0.75).toFixed(2)}
                      strokeOpacity={(isPlaying ? 0.18 + vol * 0.35 : 0.16).toFixed(2)}
                      className="asmr-ring-spoke"
                    />
                  );
                })}
              </svg>

              {/* ブレンドした各音に応じた円形ラジアル・イコライザー */}
              <canvas
                ref={eqCanvasRef}
                width={520}
                height={520}
                className="asmr-eq-canvas"
                aria-hidden="true"
              />

              {/* 中央：再生 / 一時停止コア */}
              <button
                type="button"
                onClick={isPlaying ? handlePause : handlePlay}
                className={`asmr-center-hub ${isPlaying ? "is-playing" : ""}`}
                aria-label={isPlaying ? "一時停止" : "再生する"}
              >
                <span className="asmr-center-hub__icon" aria-hidden="true">
                  {isPlaying ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="7 4 21 12 7 20 7 4" />
                    </svg>
                  )}
                </span>

                <span className="asmr-center-hub__label">
                  {isPlaying ? "一時停止" : "再生する"}
                </span>

                {remainingSeconds !== null && (
                  <span className="asmr-center-hub__sub">
                    {formatSeconds(remainingSeconds)}
                  </span>
                )}
              </button>

              {/* 周囲のロータリーつまみノード（選択中セットを表示） */}
              {visibleTracks.map((track, idx) => {
                const angle =
                  (idx / visibleTracks.length) * Math.PI * 2 - Math.PI / 2;
                const leftPct = (
                  50 +
                  RING_RADIUS_PERCENT * Math.cos(angle)
                ).toFixed(2);
                const topPct = (
                  50 +
                  RING_RADIUS_PERCENT * Math.sin(angle)
                ).toFixed(2);
                const vol = volumes[track.id] ?? 0;
                const percent = Math.round(vol * 100);
                const isActive = vol > 0;
                const isFocused = focusedTrackId === track.id;
                const isDragging = draggingTrackId === track.id;
                const valLen = (KNOB_ARC_LENGTH * vol).toFixed(2);
                const arcLenStr = KNOB_ARC_LENGTH.toFixed(2);
                const circStr = KNOB_CIRCUMFERENCE.toFixed(2);
                const knobDeg = Math.round(-135 + vol * 270);

                return (
                  <button
                    key={track.id}
                    type="button"
                    onPointerDown={(e) => handleKnobPointerDown(e, track.id)}
                    onPointerMove={(e) => handleKnobPointerMove(e, track.id)}
                    onPointerUp={(e) => handleKnobPointerUp(e, track.id)}
                    onPointerCancel={(e) => handleKnobPointerCancel(e, track.id)}
                    onWheel={(e) => handleKnobWheel(e, track.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        void handleRingNodeClick(track.id);
                      } else if (e.key === "ArrowUp" || e.key === "ArrowRight") {
                        e.preventDefault();
                        void handleVolumeChange(
                          track.id,
                          Math.min(1, Math.round((vol + 0.05) * 100) / 100)
                        );
                      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
                        e.preventDefault();
                        void handleVolumeChange(
                          track.id,
                          Math.max(0, Math.round((vol - 0.05) * 100) / 100)
                        );
                      }
                    }}
                    className={`asmr-ring-node ${isActive ? "is-active" : ""} ${
                      isFocused ? "is-focused" : ""
                    } ${isDragging ? "is-dragging" : ""}`}
                    style={
                      {
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        "--node-accent": track.accent,
                      } as React.CSSProperties
                    }
                    title={`${track.name}（上下ドラッグ／ホイールで音量調整・タップで選択）`}
                  >
                    <span className="asmr-ring-node__dial">
                      {/* 270° ロータリーゲージ */}
                      <svg
                        className="asmr-ring-node__arc"
                        viewBox="0 0 64 64"
                        aria-hidden="true"
                      >
                        <circle
                          cx="32"
                          cy="32"
                          r={KNOB_RADIUS}
                          className="asmr-ring-node__arc-bg"
                          strokeDasharray={`${arcLenStr} ${circStr}`}
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r={KNOB_RADIUS}
                          className="asmr-ring-node__arc-val"
                          strokeDasharray={`${valLen} ${circStr}`}
                        />
                      </svg>
                      {/* つまみ本体の回転目盛り */}
                      <span
                        className="asmr-ring-node__cap"
                        style={{ transform: `rotate(${knobDeg}deg)` }}
                        aria-hidden="true"
                      >
                        <span className="asmr-ring-node__needle" />
                      </span>
                      <span className="asmr-ring-node__icon" aria-hidden="true">
                        <TrackIcon id={track.id} />
                      </span>
                      {(isActive || isDragging) && (
                        <span className="asmr-ring-node__pct">{percent}%</span>
                      )}
                    </span>
                    <span className="asmr-ring-node__name">
                      {track.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 右サイド：外側アイコンメニュー（音質調整・タイマー・シェア・EQ演出切替） */}
            <div className="asmr-side-menu asmr-side-menu--right" aria-label="コントロールメニュー">
              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "fx" ? null : "fx"))
                }
                className={`asmr-tool-orb ${
                  openModal === "fx" || hasCustomFx ? "is-open" : ""
                }`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="4" y1="21" x2="4" y2="14" />
                    <line x1="4" y1="10" x2="4" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12" y2="3" />
                    <line x1="20" y1="21" x2="20" y2="16" />
                    <line x1="20" y1="12" x2="20" y2="3" />
                    <line x1="2" y1="14" x2="6" y2="14" />
                    <line x1="10" y1="8" x2="14" y2="8" />
                    <line x1="18" y1="16" x2="22" y2="16" />
                  </svg>
                  {hasCustomFx && <span className="asmr-tool-orb__badge">ON</span>}
                </span>
                <span className="asmr-tool-orb__label">音質調整</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "timer" ? null : "timer"))
                }
                className={`asmr-tool-orb ${
                  openModal === "timer" || selectedMinutes !== null
                    ? "is-open"
                    : ""
                }`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                  </svg>
                  {selectedMinutes !== null && (
                    <span className="asmr-tool-orb__badge">
                      {selectedMinutes}m
                    </span>
                  )}
                </span>
                <span className="asmr-tool-orb__label">
                  {remainingSeconds !== null
                    ? formatSeconds(remainingSeconds)
                    : "タイマー"}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenModal((prev) => (prev === "share" ? null : "share"))
                }
                className={`asmr-tool-orb ${openModal === "share" ? "is-open" : ""}`}
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                </span>
                <span className="asmr-tool-orb__label">シェア</span>
              </button>

              <button
                type="button"
                onClick={() => setEqEnabled((prev) => !prev)}
                aria-pressed={eqEnabled}
                className={`asmr-tool-orb ${eqEnabled ? "is-eq-on" : ""}`}
                title="再生中のイコライザー演出をオン・オフ切替"
              >
                <span className="asmr-tool-orb__circle" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 10v4" />
                    <path d="M8 6v12" />
                    <path d="M12 3v18" />
                    <path d="M16 7v10" />
                    <path d="M20 10v4" />
                  </svg>
                </span>
                <span className="asmr-tool-orb__label">
                  演出 {eqEnabled ? "ON" : "OFF"}
                </span>
              </button>
            </div>
          </div>

          {/* フォーカス中トラックの音量調整ドック＋マスター音量 */}
          <div
            className="asmr-dock"
            style={
              { "--track-accent": focusedTrack.accent } as React.CSSProperties
            }
          >
            <div className="asmr-dock__main">
              <div className="asmr-dock__selected">
                <div className="asmr-dock__head">
                  <div className="asmr-dock__title-wrap">
                    <span className="asmr-dock__icon" aria-hidden="true">
                      <TrackIcon id={focusedTrack.id} />
                    </span>
                    <div className="asmr-dock__name-row">
                      <span className="asmr-dock__name">{focusedTrack.name}</span>
                      <TipBadge text={focusedTrack.description} />
                    </div>
                  </div>

                  <div className="asmr-dock__quick">
                    <span className="asmr-dock__vol">{focusedPercent}%</span>
                    <button
                      type="button"
                      onClick={() => handleVolumeChange(focusedTrack.id, 0)}
                      className={`asmr-quick-btn ${
                        focusedPercent === 0 ? "is-current" : ""
                      }`}
                    >
                      0%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVolumeChange(focusedTrack.id, 1)}
                      className={`asmr-quick-btn ${
                        focusedPercent === 100 ? "is-current" : ""
                      }`}
                    >
                      100%
                    </button>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={focusedVol}
                  aria-label={`${focusedTrack.name}の音量`}
                  onChange={(e) =>
                    handleVolumeChange(
                      focusedTrack.id,
                      parseFloat(e.target.value)
                    )
                  }
                  className="asmr-slider"
                />
              </div>

              <div className="asmr-dock__master">
                <div className="asmr-master-row">
                  <span>マスター音量 {Math.round(masterVolume * 100)}%</span>
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="asmr-reset-btn"
                  >
                    全リセット
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={masterVolume}
                  aria-label="マスター音量"
                  onChange={(e) =>
                    handleMasterVolumeChange(parseFloat(e.target.value))
                  }
                  className="asmr-slider"
                  style={
                    { "--track-accent": "#38a3e8" } as React.CSSProperties
                  }
                />
              </div>
            </div>

            <div className="asmr-active-strip">
              <span className="asmr-active-strip__label">ブレンド中:</span>
              {activeTracks.length > 0 ? (
                activeTracks.map((t) => (
                  <span
                    key={t.id}
                    className="asmr-active-pill"
                    style={
                      { "--pill-accent": t.accent } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      onClick={() => selectTrackAndGroup(t.id)}
                      className="asmr-active-pill__btn"
                    >
                      {t.shortName} {Math.round((volumes[t.id] ?? 0) * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVolumeChange(t.id, 0)}
                      aria-label={`${t.name}を0%にする`}
                      className="asmr-active-pill__x"
                    >
                      ×
                    </button>
                  </span>
                ))
              ) : (
                <span style={{ fontSize: "12px", color: "var(--muted)" }}>
                  リング上のアイコンを押して音を追加してください
                </span>
              )}
            </div>
          </div>
        </section>

        {/* 外側アイコンメニューから開く一画面完結フローティングパネル */}
        {openModal && (
          <div
            className="asmr-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => setOpenModal(null)}
          >
            <div
              className="asmr-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="asmr-modal__head">
                <div className="asmr-modal__title-row">
                  <h2 className="asmr-modal__title">
                    {openModal === "curated" && "おすすめブレンド"}
                    {openModal === "auto" && "おまかせブレンド"}
                    {openModal === "presets" && "マイプリセット"}
                    {openModal === "timer" && "スリープタイマー"}
                    {openModal === "share" && "ミックスをシェア"}
                    {openModal === "fx" && "音質・エフェクト調整"}
                  </h2>
                  <TipBadge
                    text={
                      openModal === "curated"
                        ? "ワンタップで人気の組み合わせをリングへ反映して再生します。"
                        : openModal === "auto"
                          ? "今の気分や苦手な音を伝えると自動で心地よく調合します。"
                          : openModal === "presets"
                            ? "今の音量バランスに名前を付けてブラウザ（端末内）に保存できます。"
                            : openModal === "timer"
                              ? "終了15秒前から滑らかにフェードアウトして自動停止します。"
                              : openModal === "fx"
                                ? "全体の低音・中音・高音（イコライザー）や、空間リバーブ・コーラスの広がりをリアルタイムに調整できます。"
                                : "今の音量バランスがURLに埋め込まれ、OGPカード付きで共有できます。"
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOpenModal(null)}
                  aria-label="閉じる"
                  className="asmr-modal__close"
                >
                  ×
                </button>
              </div>

              {openModal === "curated" && (
                <div className="asmr-modal__body">
                  <div className="asmr-curated-list">
                    {CURATED_PRESETS.map((preset) => {
                      const isSelected =
                        activePresetId === `curated:${preset.id}`;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            handleApplyCurated(preset.id, preset.volumes)
                          }
                          className={`asmr-curated-btn ${
                            isSelected ? "is-selected" : ""
                          }`}
                        >
                          <span className="asmr-curated-btn__tag">
                            {preset.tag}
                          </span>
                          <span className="asmr-curated-btn__name">
                            {preset.name}
                          </span>
                          <span className="asmr-curated-btn__desc">
                            {preset.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {openModal === "auto" && (
                <div className="asmr-modal__body">
                  <div className="asmr-chips">
                    {MOOD_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleGenerateBlend(chip)}
                        disabled={isGeneratingMix}
                        className="asmr-chip"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  <form
                    className="asmr-input-row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleGenerateBlend();
                    }}
                  >
                    <input
                      type="text"
                      value={moodInput}
                      onChange={(e) => setMoodInput(e.target.value)}
                      maxLength={200}
                      placeholder="例：雨の日に温泉でゆっくりしたい"
                      className="asmr-input"
                    />
                    <button
                      type="submit"
                      disabled={isGeneratingMix || !moodInput.trim()}
                      className="asmr-btn-primary"
                    >
                      {isGeneratingMix ? "調合中..." : "調合する"}
                    </button>
                  </form>
                  {blendResult && (
                    <div className="asmr-ai-result">
                      <div className="asmr-ai-result__title">
                        🎧 {blendResult.mixName}
                      </div>
                      <div>{blendResult.reason}</div>
                    </div>
                  )}
                  {blendError && (
                    <div className="asmr-ai-error">{blendError}</div>
                  )}
                </div>
              )}

              {openModal === "presets" && (
                <div className="asmr-modal__body">
                  <form className="asmr-input-row" onSubmit={handleSavePreset}>
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      maxLength={30}
                      placeholder="プリセット名（例：深夜の読書用）"
                      className="asmr-input"
                    />
                    <button
                      type="submit"
                      disabled={!presetName.trim()}
                      className="asmr-btn-save"
                    >
                      保存
                    </button>
                  </form>
                  {presets.length > 0 ? (
                    <div className="asmr-preset-list">
                      {presets.map((preset) => {
                        const isSelected = activePresetId === preset.id;
                        const summary = ASMR_TRACKS.filter(
                          (t) => (preset.volumes[t.id] ?? 0) > 0
                        )
                          .map(
                            (t) =>
                              `${t.shortName} ${Math.round(
                                (preset.volumes[t.id] ?? 0) * 100
                              )}%`
                          )
                          .join(" / ");
                        return (
                          <div
                            key={preset.id}
                            className={`asmr-preset-item ${
                              isSelected ? "is-selected" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleApplyUserPreset(preset)}
                              className="asmr-preset-item__apply"
                            >
                              <div className="asmr-preset-item__name">
                                {preset.name}
                              </div>
                              <div className="asmr-preset-item__summary">
                                {summary || "無音設定"}
                                {preset.fx &&
                                (preset.fx.low !== 0 ||
                                  preset.fx.mid !== 0 ||
                                  preset.fx.high !== 0 ||
                                  preset.fx.reverb > 0 ||
                                  preset.fx.chorus > 0)
                                  ? " ・ 音質調整あり"
                                  : ""}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePreset(preset.id)}
                              aria-label={`${preset.name}を削除`}
                              className="asmr-preset-item__del"
                            >
                              削除
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="asmr-empty-note">
                      まだ保存されたプリセットはありません。
                    </p>
                  )}
                </div>
              )}

              {openModal === "timer" && (
                <div className="asmr-modal__body">
                  {remainingSeconds !== null && (
                    <div className="asmr-timer-head">
                      <span className="asmr-timer-countdown">
                        残り {formatSeconds(remainingSeconds)}
                      </span>
                    </div>
                  )}
                  <div className="asmr-timer-row">
                    {SLEEP_OPTIONS_MINUTES.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => handleSelectSleepTimer(mins)}
                        className={`asmr-timer-btn ${
                          selectedMinutes === mins ? "is-active" : ""
                        }`}
                      >
                        {mins}分
                      </button>
                    ))}
                    {selectedMinutes !== null && (
                      <button
                        type="button"
                        onClick={cancelSleepTimer}
                        className="asmr-timer-cancel"
                      >
                        解除
                      </button>
                    )}
                  </div>
                </div>
              )}

              {openModal === "share" && (
                <div className="asmr-modal__body">
                  <div className="asmr-share-row">
                    <button
                      type="button"
                      onClick={handleCopyShareUrl}
                      className="asmr-share-copy"
                    >
                      {copied ? "URLをコピーしました！" : "ミックスURLをコピー"}
                    </button>
                    <button
                      type="button"
                      onClick={handleShareToX}
                      className="asmr-share-x"
                    >
                      Xでシェア
                    </button>
                  </div>
                </div>
              )}

              {openModal === "fx" && (
                <div className="asmr-modal__body">
                  <div className="asmr-fx-presets">
                    {FX_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFx({ ...p.fx })}
                        className="asmr-chip"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="asmr-fx-list">
                    <label className="asmr-fx-row">
                      <div className="asmr-fx-row__head">
                        <span>低音（Bass）</span>
                        <span className="asmr-fx-row__val">
                          {fx.low > 0 ? `+${fx.low}` : fx.low} dB
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={1}
                        value={fx.low}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            low: Number(e.target.value),
                          }))
                        }
                        className="asmr-slider"
                        style={{ "--track-accent": "#38bdf8" } as React.CSSProperties}
                      />
                    </label>

                    <label className="asmr-fx-row">
                      <div className="asmr-fx-row__head">
                        <span>中音（Mid）</span>
                        <span className="asmr-fx-row__val">
                          {fx.mid > 0 ? `+${fx.mid}` : fx.mid} dB
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={1}
                        value={fx.mid}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            mid: Number(e.target.value),
                          }))
                        }
                        className="asmr-slider"
                        style={{ "--track-accent": "#818cf8" } as React.CSSProperties}
                      />
                    </label>

                    <label className="asmr-fx-row">
                      <div className="asmr-fx-row__head">
                        <span>高音（Treble）</span>
                        <span className="asmr-fx-row__val">
                          {fx.high > 0 ? `+${fx.high}` : fx.high} dB
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={1}
                        value={fx.high}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            high: Number(e.target.value),
                          }))
                        }
                        className="asmr-slider"
                        style={{ "--track-accent": "#2dd4bf" } as React.CSSProperties}
                      />
                    </label>

                    <div className="asmr-fx-divider" />

                    <label className="asmr-fx-row">
                      <div className="asmr-fx-row__head">
                        <span>空間リバーブ（響き）</span>
                        <span className="asmr-fx-row__val">
                          {Math.round(fx.reverb * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={fx.reverb}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            reverb: parseFloat(e.target.value),
                          }))
                        }
                        className="asmr-slider"
                        style={{ "--track-accent": "#f472b6" } as React.CSSProperties}
                      />
                    </label>

                    <label className="asmr-fx-row">
                      <div className="asmr-fx-row__head">
                        <span>コーラス（広がり・揺らぎ）</span>
                        <span className="asmr-fx-row__val">
                          {Math.round(fx.chorus * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={fx.chorus}
                        onChange={(e) =>
                          setFx((prev) => ({
                            ...prev,
                            chorus: parseFloat(e.target.value),
                          }))
                        }
                        className="asmr-slider"
                        style={{ "--track-accent": "#c084fc" } as React.CSSProperties}
                      />
                    </label>
                  </div>

                  {hasCustomFx && (
                    <button
                      type="button"
                      onClick={() => setFx({ ...DEFAULT_FX })}
                      className="asmr-reset-btn"
                      style={{ alignSelf: "flex-end" }}
                    >
                      すべて標準に戻す
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 下部：タブ形式でひとまとめにしたガイド＆FAQ */}
        <AsmrGuideSection />
      </div>
    </main>
  );
}
