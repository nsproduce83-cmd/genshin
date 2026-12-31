"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";
import type {
  FaceLandmarker,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import {
  deleteSavedVrm,
  listSavedVrmMetas,
  loadSavedVrmBuffer,
  saveVrmToStorage,
  type SavedVrmMeta,
} from "@/lib/vrm/storage";
import VrmPrToast from "./VrmPrToast";

type ExprKey = "neutral" | "happy" | "angry" | "sad" | "surprised" | "relaxed";
type PoseKey = "idle" | "wave" | "yay" | "think";
type BgClass = "vrm-bg-dark" | "vrm-bg-green" | "vrm-bg-blue";
type CamMode = "bust" | "face" | "full";

const BG_CLASSES: BgClass[] = ["vrm-bg-dark", "vrm-bg-green", "vrm-bg-blue"];

const EXPR_CANDIDATES: Record<ExprKey, string[]> = {
  neutral: [],
  happy: ["happy", "Joy", "joy"],
  angry: ["angry", "Angry"],
  sad: ["sad", "Sorrow", "sorrow"],
  surprised: ["Surprised", "surprised"],
  relaxed: ["relaxed", "Fun", "fun"],
};

const EXPR_ITEMS: { key: ExprKey; kbd: string; label: string }[] = [
  { key: "neutral", kbd: "1", label: "通常" },
  { key: "happy", kbd: "2", label: "笑顔" },
  { key: "angry", kbd: "3", label: "怒り" },
  { key: "sad", kbd: "4", label: "悲しみ" },
  { key: "surprised", kbd: "5", label: "驚き" },
  { key: "relaxed", kbd: "6", label: "微笑み" },
];

const POSE_ITEMS: { key: PoseKey; kbd: string; label: string }[] = [
  { key: "idle", kbd: "Q", label: "通常" },
  { key: "wave", kbd: "W", label: "手を振る" },
  { key: "yay", kbd: "E", label: "バンザイ" },
  { key: "think", kbd: "R", label: "考え中" },
];

const BG_ITEMS: { key: BgClass; label: string }[] = [
  { key: "vrm-bg-dark", label: "スタジオ" },
  { key: "vrm-bg-green", label: "緑(クロマ)" },
  { key: "vrm-bg-blue", label: "青(クロマ)" },
];

type IconProps = { size?: number; className?: string };

const IconCube = ({ size = 40, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 2.5L4 7v10l8 4.5 8-4.5V7l-8-4.5z" />
    <path d="M12 21.5V12" />
    <path d="M20 7l-8 5-8-5" />
  </svg>
);

const IconUpload = ({ size = 16, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const IconLock = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const IconRefresh = ({ size = 13, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
    <path d="M16 16h5v5" />
  </svg>
);

const IconCamera = ({ size = 15, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
    <circle cx="12" cy="13" r="3" />
  </svg>
);

const IconVideo = ({ size = 16, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polygon points="23 7 16 12 23 17 23 7" />
    <rect x="1" y="5" width="15" height="14" rx="2" />
  </svg>
);

const IconPerson = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="5" r="2.5" />
    <path d="M5 10.5l7 1.5 7-1.5" />
    <path d="M12 12v4.5" />
    <path d="M9 21l3-4.5 3 4.5" />
  </svg>
);

const IconEye = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const IconEyeOff = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <line x1="2" y1="2" x2="22" y2="22" />
  </svg>
);

const IconSliders = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

const IconClose = ({ size = 13, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconKeyboard = ({ size = 16, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8" />
  </svg>
);

const IconHelp = ({ size = 18, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.2 9.2a2.8 2.8 0 0 1 5.4 1c0 1.8-2.6 2.2-2.6 3.8" />
    <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
  </svg>
);

const IconShare = ({ size = 17, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

const IconLink = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);

const IconCheck = ({ size = 14, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconHistory = ({ size = 13, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const IconTrash = ({ size = 13, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

const IconChevronDown = ({ size = 13, className }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const VRM_SHARE_URL = "https://lab.nsproduce.com/vrm";
const VRM_SHARE_TEXT =
  "VRMファイルをドロップするだけで即動く無料ブラウザVTuberスタジオ「VRM Web Studio」｜顔・視線・口パク・腕連動＆OBSクロマキー対応（完全ブラウザ内処理） #VRM #VTuber #NSproduceLab";

function findExprName(vrm: VRM | null, list: string[]): string | null {
  const map = vrm?.expressionManager?.expressionMap;
  if (!map) return null;
  for (const n of list) {
    if (n in map) return n;
  }
  return null;
}

function isHarmlessMediaPipeInfo(args: unknown[]): boolean {
  const first = args[0];
  if (typeof first !== "string") return false;
  return (
    first.startsWith("INFO: Created TensorFlow Lite") ||
    first.includes("XNNPACK delegate for CPU")
  );
}

function runWithFilteredMediaPipeLog<T>(fn: () => T): T {
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    if (isHarmlessMediaPipeInfo(args)) {
      return;
    }
    origError.apply(console, args);
  };
  try {
    return fn();
  } finally {
    console.error = origError;
  }
}

async function runAsyncWithFilteredMediaPipeLog<T>(
  fn: () => Promise<T>
): Promise<T> {
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    if (isHarmlessMediaPipeInfo(args)) {
      return;
    }
    origError.apply(console, args);
  };
  try {
    return await fn();
  } finally {
    console.error = origError;
  }
}

export default function VrmStudioClient() {
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // UI React states
  const [welcomeVisible, setWelcomeVisible] = useState(true);
  const [welcomeDragover, setWelcomeDragover] = useState(false);
  const [dropOverlayShow, setDropOverlayShow] = useState(false);
  const [loadingShow, setLoadingShow] = useState(false);
  const [loadingTitle, setLoadingTitle] = useState("VRMモデルを読み込み中...");
  const [loadingStep, setLoadingStep] = useState("準備中");
  const [loadingPct, setLoadingPct] = useState(0);

  const [modelName, setModelName] = useState("未読込");
  const [status, setStatus] = useState("VRMファイルをアップロードしてください");
  const [activeExpr, setActiveExpr] = useState<ExprKey>("neutral");
  const [activePose, setActivePose] = useState<PoseKey>("idle");
  const [bgClass, setBgClass] = useState<BgClass>("vrm-bg-dark");
  const [uiHidden, setUiHidden] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const [savedModels, setSavedModels] = useState<SavedVrmMeta[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [trackingActive, setTrackingActive] = useState(false);
  const [camPreviewVisible, setCamPreviewVisible] = useState(true);
  const [armTrackingEnabled, setArmTrackingEnabled] = useState(false);

  const [mouthGain, setMouthGain] = useState(1.8);
  const [blinkThresh, setBlinkThresh] = useState(0.65);
  const [smoothAlpha, setSmoothAlpha] = useState(0.3);

  // Mutable engine refs (shared with RAF loop without triggering re-renders)
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    controls: OrbitControls | null;
    loader: GLTFLoader | null;
    currentVrm: VRM | null;
    eyeTextures: THREE.Texture[];
    lowerLashMeshes: THREE.Mesh[];
    baseHipsY: number;
    modelScaleMetrics: { headY: number; totalH: number; centerY: number };
    faceLandmarker: FaceLandmarker | null;
    poseLandmarker: PoseLandmarker | null;
    trackingActive: boolean;
    armTrackingEnabled: boolean;
    lastVideoTime: number;
    lastDetectTs: number;
    activeExpr: ExprKey;
    activePose: PoseKey;
    mouthGain: number;
    blinkThresh: number;
    smoothAlpha: number;
    welcomeVisible: boolean;
    bgClass: BgClass;
    track: {
      pitch: number;
      yaw: number;
      roll: number;
      leanX: number;
      leanY: number;
      blinkL: number;
      blinkR: number;
      gazeX: number;
      gazeY: number;
      aa: number;
      ih: number;
      ou: number;
      ee: number;
      oh: number;
      lUpperZ: number;
      rUpperZ: number;
      lUpperX: number;
      rUpperX: number;
      lLowerZ: number;
      rLowerZ: number;
      lLowerY: number;
      rLowerY: number;
    };
    rawPose: {
      pitch: number;
      yaw: number;
      roll: number;
      leanX: number;
      leanY: number;
      gazeX: number;
      gazeY: number;
    };
    calib: {
      pitch: number;
      yaw: number;
      roll: number;
      leanX: number;
      leanY: number;
      gazeX: number;
      gazeY: number;
    };
  }>({
    renderer: null,
    scene: null,
    camera: null,
    controls: null,
    loader: null,
    currentVrm: null,
    eyeTextures: [],
    lowerLashMeshes: [],
    baseHipsY: 0.235,
    modelScaleMetrics: { headY: 0.62, totalH: 1.0, centerY: 0.5 },
    faceLandmarker: null,
    poseLandmarker: null,
    trackingActive: false,
    armTrackingEnabled: false,
    lastVideoTime: -1,
    lastDetectTs: 0,
    activeExpr: "neutral",
    activePose: "idle",
    mouthGain: 1.8,
    blinkThresh: 0.65,
    smoothAlpha: 0.3,
    welcomeVisible: true,
    bgClass: "vrm-bg-dark",
    track: {
      pitch: 0,
      yaw: 0,
      roll: 0,
      leanX: 0,
      leanY: 0,
      blinkL: 0,
      blinkR: 0,
      gazeX: 0,
      gazeY: 0,
      aa: 0,
      ih: 0,
      ou: 0,
      ee: 0,
      oh: 0,
      lUpperZ: 1.05,
      rUpperZ: -1.05,
      lUpperX: 0,
      rUpperX: 0,
      lLowerZ: 0.14,
      rLowerZ: -0.14,
      lLowerY: 0,
      rLowerY: 0,
    },
    rawPose: { pitch: 0, yaw: 0, roll: 0, leanX: 0, leanY: 0, gazeX: 0, gazeY: 0 },
    calib: { pitch: 0, yaw: 0, roll: 0, leanX: 0, leanY: 0, gazeX: 0, gazeY: 0 },
  });

  // Sync UI state to engine refs
  useEffect(() => {
    engineRef.current.activeExpr = activeExpr;
  }, [activeExpr]);

  useEffect(() => {
    engineRef.current.activePose = activePose;
  }, [activePose]);

  useEffect(() => {
    engineRef.current.mouthGain = mouthGain;
  }, [mouthGain]);

  useEffect(() => {
    engineRef.current.blinkThresh = blinkThresh;
  }, [blinkThresh]);

  useEffect(() => {
    engineRef.current.smoothAlpha = smoothAlpha;
  }, [smoothAlpha]);

  useEffect(() => {
    engineRef.current.welcomeVisible = welcomeVisible;
  }, [welcomeVisible]);

  useEffect(() => {
    engineRef.current.bgClass = bgClass;
  }, [bgClass]);

  // Load saved VRM history metadata from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void listSavedVrmMetas().then((metas) => {
      if (active) setSavedModels(metas);
    });
    return () => {
      active = false;
    };
  }, []);

  // Toggle body stream mode class for clean OBS capture
  useEffect(() => {
    document.body.classList.toggle("vrm-stream-mode", uiHidden);
    return () => {
      document.body.classList.remove("vrm-stream-mode");
    };
  }, [uiHidden]);

  const setProgress = useCallback(
    (pct: number, stepText?: string, titleText?: string) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      setLoadingPct(clamped);
      if (stepText) setLoadingStep(stepText);
      if (titleText) setLoadingTitle(titleText);
    },
    []
  );

  const applyCameraPreset = useCallback((mode: CamMode) => {
    const eng = engineRef.current;
    if (!eng.camera || !eng.controls) return;
    const { headY, totalH, centerY } = eng.modelScaleMetrics;
    if (mode === "face") {
      eng.camera.position.set(0, headY, totalH * 0.85);
      eng.controls.target.set(0, headY, 0);
    } else if (mode === "full") {
      eng.camera.position.set(0, centerY, totalH * 2.35);
      eng.controls.target.set(0, centerY, 0);
    } else {
      const bustY = headY - totalH * 0.04;
      eng.camera.position.set(0, bustY, totalH * 1.35);
      eng.controls.target.set(0, bustY, 0);
    }
    eng.controls.update();
  }, []);

  const calibrateCenter = useCallback(() => {
    const eng = engineRef.current;
    Object.assign(eng.calib, eng.rawPose);
    eng.track.pitch = 0;
    eng.track.yaw = 0;
    eng.track.roll = 0;
    eng.track.leanX = 0;
    eng.track.leanY = 0;
    eng.track.gazeX = 0;
    eng.track.gazeY = 0;
    setStatus("キャラの位置・向きを真正面にリセットしました（カメラ画角は維持）");
  }, []);

  const loadVRMFromBuffer = useCallback(
    async (fileName: string, arrayBuffer: ArrayBuffer) => {
      const eng = engineRef.current;
      if (!eng.loader || !eng.scene) return;

      // Verify GLB magic bytes ("glTF" = 0x46546C67)
      if (arrayBuffer.byteLength < 12) {
        setLoadingShow(false);
        setStatus("読込エラー: 有効なVRM（GLB）ファイルではありません");
        return;
      }
      const magic = new DataView(arrayBuffer).getUint32(0, true);
      if (magic !== 0x46546c67) {
        setLoadingShow(false);
        setStatus("読込エラー: VRMファイル形式（GLBヘッダ）が不正です");
        return;
      }

      setProgress(60, "3Dモデル・テクスチャ解析中...");

      try {
        await new Promise<void>((r) => requestAnimationFrame(() => r()));

        // Parse a slice so original buffer stays intact for IndexedDB saving
        const parseBuffer = arrayBuffer.slice(0);
        const gltf = await new Promise<{
          scene: THREE.Group;
          userData: { vrm?: VRM };
        }>((resolve, reject) => {
          eng.loader!.parse(
            parseBuffer,
            "",
            (res) => resolve(res as { scene: THREE.Group; userData: { vrm?: VRM } }),
            (err) => reject(err)
          );
        });

        setProgress(88, "VRMボーン・表情をセットアップ中...");
        const vrm = gltf.userData.vrm;
        if (!vrm) {
          throw new Error("有効なVRMデータが見つかりませんでした");
        }

        // Cleanly dispose previous VRM to prevent WebGL memory leaks
        if (eng.currentVrm) {
          eng.scene.remove(eng.currentVrm.scene);
          VRMUtils.deepDispose(eng.currentVrm.scene);
          eng.currentVrm = null;
        }

        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        VRMUtils.removeUnnecessaryJoints(gltf.scene);
        VRMUtils.rotateVRM0(vrm);

        eng.currentVrm = vrm;
        eng.scene.add(vrm.scene);
        vrm.scene.updateMatrixWorld(true);

        // Compute universal model scale metrics (supports chibi to tall VRoid)
        const box = new THREE.Box3().setFromObject(vrm.scene);
        const totalH = Math.max(0.4, box.max.y - box.min.y);
        let headY = box.min.y + totalH * 0.72;
        const headBone = vrm.humanoid?.getNormalizedBoneNode("head");
        if (headBone) {
          const wp = new THREE.Vector3();
          headBone.getWorldPosition(wp);
          headY = wp.y + totalH * 0.08;
        }
        const hipsBone = vrm.humanoid?.getNormalizedBoneNode("hips");
        eng.baseHipsY = hipsBone ? hipsBone.position.y : totalH * 0.45;
        eng.modelScaleMetrics = {
          headY,
          totalH,
          centerY: box.min.y + totalH * 0.5,
        };
        applyCameraPreset("bust");

        // Collect optional custom UV-eye textures & LowerLash meshes
        const eyeTextures: THREE.Texture[] = [];
        const lowerLashMeshes: THREE.Mesh[] = [];
        vrm.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const n = mesh.name || "";
            if (n.includes("LowerLash")) lowerLashMeshes.push(mesh);
            if (n.includes("Eye_L") || n.includes("Eye_R")) {
              const mats = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              for (const m of mats) {
                if (!m) continue;
                const matRecord = m as unknown as Record<string, unknown>;
                for (const key of ["map", "shadeMultiplyTexture"]) {
                  const tex = matRecord[key] as THREE.Texture | undefined;
                  if (tex && !eyeTextures.includes(tex)) {
                    tex.wrapS = THREE.ClampToEdgeWrapping;
                    tex.wrapT = THREE.ClampToEdgeWrapping;
                    eyeTextures.push(tex);
                  }
                }
              }
            }
          }
        });
        eng.eyeTextures = eyeTextures;
        eng.lowerLashMeshes = lowerLashMeshes;

        setProgress(100, "完了！");
        setModelName(fileName);
        setWelcomeVisible(false);
        setHistoryOpen(false);
        setStatus(
          `読込完了: ${fileName} / [1〜6]表情・[Q〜R]腕アクション`
        );
        setTimeout(() => setLoadingShow(false), 260);

        // Persist model in browser-local IndexedDB for instant one-click reload
        void saveVrmToStorage(fileName, arrayBuffer).then((metas) => {
          setSavedModels(metas);
        });
      } catch (err) {
        console.error(err);
        setLoadingShow(false);
        setStatus(
          `読込エラー: ${err instanceof Error ? err.message : "不明なエラー"}`
        );
      }
    },
    [applyCameraPreset, setProgress]
  );

  const loadVRMFromFile = useCallback(
    async (file: File) => {
      if (!file || !file.name.toLowerCase().endsWith(".vrm")) {
        setStatus("エラー: .vrm ファイルを選択してください");
        return;
      }

      const MAX_VRM_BYTES = 200 * 1024 * 1024;
      if (file.size > MAX_VRM_BYTES) {
        setStatus("エラー: ファイルサイズが大きすぎます（上限 200MB）");
        return;
      }

      setLoadingShow(true);
      setProgress(
        5,
        `ファイル準備中 (${(file.size / 1e6).toFixed(1)} MB)`,
        `${file.name} を読み込み中...`
      );

      let arrayBuffer: ArrayBuffer;
      try {
        arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onprogress = (ev) => {
            if (ev.lengthComputable) {
              setProgress(5 + (ev.loaded / ev.total) * 50, "ファイル読込中...");
            }
          };
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () =>
            reject(new Error("ファイルの読み込みに失敗しました"));
          reader.readAsArrayBuffer(file);
        });
      } catch (err) {
        setLoadingShow(false);
        setStatus(
          `読込エラー: ${err instanceof Error ? err.message : "不明なエラー"}`
        );
        return;
      }

      await loadVRMFromBuffer(file.name, arrayBuffer);
    },
    [loadVRMFromBuffer, setProgress]
  );

  const handleLoadSavedModel = useCallback(
    async (meta: SavedVrmMeta) => {
      setLoadingShow(true);
      setProgress(
        20,
        `ブラウザ内キャッシュから読込中 (${(meta.size / 1e6).toFixed(1)} MB)`,
        `${meta.name} を読み込み中...`
      );

      const rec = await loadSavedVrmBuffer(meta.id);
      if (!rec) {
        setLoadingShow(false);
        setStatus("保存データが見つかりませんでした。再度VRMを選択してください");
        const metas = await listSavedVrmMetas();
        setSavedModels(metas);
        return;
      }

      setProgress(55, "キャッシュ読込完了...");
      await loadVRMFromBuffer(rec.name, rec.buffer);
    },
    [loadVRMFromBuffer, setProgress]
  );

  const handleDeleteSavedModel = useCallback(async (id: string) => {
    const metas = await deleteSavedVrm(id);
    setSavedModels(metas);
  }, []);

  const handleToggleCamera = useCallback(async () => {
    const eng = engineRef.current;
    const video = videoRef.current;
    if (!video) return;

    if (eng.trackingActive) {
      eng.trackingActive = false;
      setTrackingActive(false);
      if (video.srcObject) {
        const stream = video.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        video.srcObject = null;
      }
      setStatus("トラッキング停止中");
      return;
    }

    try {
      setStatus("顔トラッキングAIを初期化中...");
      if (!eng.faceLandmarker) {
        const { FaceLandmarker, FilesetResolver } = await import(
          "@mediapipe/tasks-vision"
        );
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        eng.faceLandmarker = await runAsyncWithFilteredMediaPipeLog(() =>
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              delegate: "GPU",
            },
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
            runningMode: "VIDEO",
            numFaces: 1,
          })
        );
      }
      setStatus("Webカメラを起動中...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, frameRate: { ideal: 30, max: 30 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      eng.trackingActive = true;
      setTrackingActive(true);
      setStatus(
        "トラッキング稼働中！ [C]真正面 / [1〜6]表情 / [H]配信モード"
      );
    } catch (err) {
      console.error(err);
      setStatus(
        `カメラエラー: ${err instanceof Error ? err.message : "カメラの起動に失敗しました"}`
      );
    }
  }, []);

  const handleToggleArmTrack = useCallback(async () => {
    const eng = engineRef.current;
    if (eng.armTrackingEnabled) {
      eng.armTrackingEnabled = false;
      setArmTrackingEnabled(false);
      setStatus("腕トラッキング OFF（アクションポーズ有効）");
      return;
    }

    try {
      setStatus("腕トラッキングAI (Lite) を読込中...");
      if (!eng.poseLandmarker) {
        const { PoseLandmarker, FilesetResolver } = await import(
          "@mediapipe/tasks-vision"
        );
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        eng.poseLandmarker = await runAsyncWithFilteredMediaPipeLog(() =>
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numPoses: 1,
          })
        );
      }
      eng.armTrackingEnabled = true;
      setArmTrackingEnabled(true);
      setStatus("腕トラッキング ON");
    } catch (err) {
      console.error(err);
      setStatus(
        `腕AIエラー: ${err instanceof Error ? err.message : "読込に失敗しました"}`
      );
    }
  }, []);

  // Initialize Three.js scene & animation loop
  useEffect(() => {
    const wrap = canvasWrapRef.current;
    if (!wrap) return;
    const videoEl = videoRef.current;

    const eng = engineRef.current;
    const width = wrap.clientWidth || window.innerWidth;
    const height = wrap.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.05, 30);
    camera.position.set(0, 1.35, 1.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.35, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.update();

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(0.6, 1.2, 1.5);
    scene.add(dirLight);
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));

    // Block any external network resource URLs embedded in untrusted VRM files
    const loadingManager = new THREE.LoadingManager();
    loadingManager.setURLModifier((url) => {
      if (url.startsWith("blob:") || url.startsWith("data:")) {
        return url;
      }
      return "";
    });

    const loader = new GLTFLoader(loadingManager);
    loader.register((parser) => new VRMLoaderPlugin(parser));

    eng.renderer = renderer;
    eng.scene = scene;
    eng.camera = camera;
    eng.controls = controls;
    eng.loader = loader;

    const tmpMat = new THREE.Matrix4();
    const tmpEuler = new THREE.Euler();
    const clock = new THREE.Clock();
    const exprSmooth: Record<Exclude<ExprKey, "neutral">, number> = {
      happy: 0,
      angry: 0,
      sad: 0,
      surprised: 0,
      relaxed: 0,
    };

    const processWebcam = (nowMs: number) => {
      const video = videoRef.current;
      if (
        !eng.trackingActive ||
        !eng.faceLandmarker ||
        !video ||
        video.readyState < 2 ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        return;
      }
      if (video.currentTime === eng.lastVideoTime) return;
      eng.lastVideoTime = video.currentTime;

      const detectTs = Math.max(Math.round(nowMs), eng.lastDetectTs + 1);
      eng.lastDetectTs = detectTs;

      const res = runWithFilteredMediaPipeLog(() =>
        eng.faceLandmarker!.detectForVideo(video, detectTs)
      );
      const alpha = eng.smoothAlpha;
      const { track, rawPose, calib } = eng;

      if (res.facialTransformationMatrixes?.length > 0) {
        const m = res.facialTransformationMatrixes[0].data;
        tmpMat.fromArray(m);
        tmpEuler.setFromRotationMatrix(tmpMat, "YXZ");
        rawPose.pitch = -tmpEuler.x * 0.85;
        rawPose.yaw = -tmpEuler.y * 0.9;
        rawPose.roll = tmpEuler.z * 0.8;
        rawPose.leanX = -m[12] * 0.012;
        rawPose.leanY = m[13] * 0.01;

        const tPitch = THREE.MathUtils.clamp(rawPose.pitch - calib.pitch, -0.45, 0.45);
        const tYaw = THREE.MathUtils.clamp(rawPose.yaw - calib.yaw, -0.6, 0.6);
        const tRoll = THREE.MathUtils.clamp(rawPose.roll - calib.roll, -0.45, 0.45);
        const tLeanX = THREE.MathUtils.clamp(rawPose.leanX - calib.leanX, -0.18, 0.18);
        const tLeanY = THREE.MathUtils.clamp(rawPose.leanY - calib.leanY, -0.08, 0.08);

        track.pitch += (tPitch - track.pitch) * alpha;
        track.yaw += (tYaw - track.yaw) * alpha;
        track.roll += (tRoll - track.roll) * alpha;
        track.leanX += (tLeanX - track.leanX) * (alpha * 0.65);
        track.leanY += (tLeanY - track.leanY) * (alpha * 0.65);
      }

      if (eng.armTrackingEnabled && eng.poseLandmarker) {
        const pres = runWithFilteredMediaPipeLog(() =>
          eng.poseLandmarker!.detectForVideo(video, detectTs)
        );
        if (pres.landmarks?.length > 0) {
          const lm = pres.landmarks[0];
          const mapArm = (
            sh: { x: number; y: number; visibility?: number } | undefined,
            el: { x: number; y: number; visibility?: number } | undefined,
            wr: { x: number; y: number; visibility?: number } | undefined,
            isLeft: boolean
          ) => {
            if (!sh || !el || (el.visibility ?? 1) < 0.45) return null;
            const outX = isLeft ? -(el.x - sh.x) : el.x - sh.x;
            const ang = Math.atan2(el.y - sh.y, Math.max(0.05, outX));
            const uZ = THREE.MathUtils.clamp(ang, -1.15, 1.25) * (isLeft ? 1 : -1);
            let lZ = isLeft ? 0.15 : -0.15;
            if (wr && (wr.visibility ?? 1) > 0.45) {
              const foutX = isLeft ? -(wr.x - el.x) : wr.x - el.x;
              const fang = Math.atan2(wr.y - el.y, Math.max(0.05, foutX));
              lZ = THREE.MathUtils.clamp(fang - ang, -1.6, 1.2) * (isLeft ? 1 : -1);
            }
            return { uZ, lZ };
          };
          const lArm = mapArm(lm[12], lm[14], lm[16], true);
          const rArm = mapArm(lm[11], lm[13], lm[15], false);
          const aAlpha = Math.min(1, alpha * 0.9);
          if (lArm) {
            track.lUpperZ += (lArm.uZ - track.lUpperZ) * aAlpha;
            track.lLowerZ += (lArm.lZ - track.lLowerZ) * aAlpha;
          }
          if (rArm) {
            track.rUpperZ += (rArm.uZ - track.rUpperZ) * aAlpha;
            track.rLowerZ += (rArm.lZ - track.rLowerZ) * aAlpha;
          }
        }
      }

      if (res.faceBlendshapes?.length > 0) {
        const bs: Record<string, number> = {};
        for (const c of res.faceBlendshapes[0].categories) {
          bs[c.categoryName] = c.score;
        }

        const bThresh = eng.blinkThresh;
        const mapBlink = (v: number) =>
          THREE.MathUtils.clamp((v - (bThresh - 0.1)) / 0.22, 0, 1);
        track.blinkL +=
          (mapBlink(bs.eyeBlinkRight || 0) - track.blinkL) *
          Math.min(1, alpha * 1.6);
        track.blinkR +=
          (mapBlink(bs.eyeBlinkLeft || 0) - track.blinkR) *
          Math.min(1, alpha * 1.6);

        const lookRight = ((bs.eyeLookOutRight || 0) + (bs.eyeLookInLeft || 0)) * 0.5;
        const lookLeft = ((bs.eyeLookOutLeft || 0) + (bs.eyeLookInRight || 0)) * 0.5;
        const lookUp = ((bs.eyeLookUpLeft || 0) + (bs.eyeLookUpRight || 0)) * 0.5;
        const lookDown = ((bs.eyeLookDownLeft || 0) + (bs.eyeLookDownRight || 0)) * 0.5;
        rawPose.gazeX = (lookRight - lookLeft) * 0.24;
        rawPose.gazeY = (lookUp - lookDown) * 0.2;

        const tGazeX = THREE.MathUtils.clamp(rawPose.gazeX - calib.gazeX, -0.14, 0.14);
        const tGazeY = THREE.MathUtils.clamp(rawPose.gazeY - calib.gazeY, -0.11, 0.11);
        track.gazeX += (tGazeX - track.gazeX) * Math.min(1, alpha * 1.8);
        track.gazeY += (tGazeY - track.gazeY) * Math.min(1, alpha * 1.8);

        const mGain = eng.mouthGain;
        const jaw = THREE.MathUtils.clamp(((bs.jawOpen || 0) - 0.02) * 3.8 * mGain, 0, 1);
        const puck = THREE.MathUtils.clamp(((bs.mouthPucker || 0) - 0.12) * 2.6 * mGain, 0, 1);
        const funn = THREE.MathUtils.clamp(((bs.mouthFunnel || 0) - 0.08) * 2.8 * mGain, 0, 1);
        const rawSmile = ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) * 0.5;
        const rawWide = ((bs.mouthStretchLeft || 0) + (bs.mouthStretchRight || 0)) * 0.5;
        const wide = THREE.MathUtils.clamp(
          (Math.max(rawWide, rawSmile * 0.8) - 0.08) * 2.4 * mGain,
          0,
          1
        );

        const targetOh = THREE.MathUtils.clamp(
          jaw * Math.max(funn, puck * 0.85) * 1.2,
          0,
          1
        );
        const targetOu = THREE.MathUtils.clamp((1 - jaw * 0.4) * puck * 0.95, 0, 1);
        const targetIh = THREE.MathUtils.clamp(
          wide * (0.45 + jaw * 0.55) * (1 - puck * 0.8),
          0,
          1
        );
        const targetEe = THREE.MathUtils.clamp(
          jaw * wide * 0.9 * (1 - funn * 0.7),
          0,
          1
        );
        const targetAa = THREE.MathUtils.clamp(
          jaw * (1 - targetOh * 0.65 - targetEe * 0.45) * 1.15,
          0,
          1
        );

        const mAlpha = Math.min(1, alpha * 2.2);
        track.aa += (targetAa - track.aa) * mAlpha;
        track.ih += (targetIh - track.ih) * mAlpha;
        track.ou += (targetOu - track.ou) * mAlpha;
        track.ee += (targetEe - track.ee) * mAlpha;
        track.oh += (targetOh - track.oh) * mAlpha;
      }
    };

    let rafId = 0;
    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      processWebcam(nowMs);

      const vrm = eng.currentVrm;
      if (vrm) {
        const hum = vrm.humanoid;
        const em = vrm.expressionManager;
        const { track } = eng;

        const breath = Math.sin(t * 2.2) * 0.015;
        const head = hum?.getNormalizedBoneNode("head");
        const neck = hum?.getNormalizedBoneNode("neck");
        const chest = hum?.getNormalizedBoneNode("chest");
        const spine = hum?.getNormalizedBoneNode("spine");
        const hips = hum?.getNormalizedBoneNode("hips");
        const lUpper = hum?.getNormalizedBoneNode("leftUpperArm");
        const rUpper = hum?.getNormalizedBoneNode("rightUpperArm");
        const lLower = hum?.getNormalizedBoneNode("leftLowerArm");
        const rLower = hum?.getNormalizedBoneNode("rightLowerArm");

        if (head) {
          head.rotation.set(
            track.pitch * 0.6 + breath * 0.5,
            track.yaw * 0.6,
            track.roll * 0.6
          );
        }
        if (neck) {
          neck.rotation.set(track.pitch * 0.3, track.yaw * 0.3, track.roll * 0.3);
        }
        if (chest) {
          chest.rotation.set(
            breath * 0.8 + track.pitch * 0.12,
            track.yaw * 0.18,
            track.roll * 0.15 - track.leanX * 0.9
          );
        }
        if (spine) {
          spine.rotation.set(
            breath + track.leanY * 0.5,
            track.yaw * 0.14,
            -track.leanX * 1.1
          );
        }
        if (hips) {
          hips.position.x = track.leanX * 0.18 * eng.modelScaleMetrics.totalH;
          hips.position.y =
            eng.baseHipsY + track.leanY * 0.12 * eng.modelScaleMetrics.totalH;
        }

        let tgtLUZ = 1.05 + breath * 1.2;
        let tgtRUZ = -1.05 - breath * 1.2;
        const tgtLUX = 0;
        let tgtRUX = 0;
        let tgtLLZ = 0.14;
        let tgtRLZ = -0.14;
        const tgtLLY = 0;
        let tgtRLY = 0;

        if (eng.armTrackingEnabled && eng.trackingActive) {
          tgtLUZ = track.lUpperZ;
          tgtRUZ = track.rUpperZ;
          tgtLLZ = track.lLowerZ;
          tgtRLZ = track.rLowerZ;
        } else if (eng.activePose === "wave") {
          const wag = Math.sin(t * 7.5) * 0.35;
          tgtRUZ = 0.45 + wag * 0.35;
          tgtRUX = -0.35;
          tgtRLZ = 0.55 + wag;
        } else if (eng.activePose === "yay") {
          const bounce = Math.sin(t * 6.0) * 0.14;
          tgtLUZ = -0.75 + bounce;
          tgtRUZ = 0.75 - bounce;
          tgtLLZ = -0.25;
          tgtRLZ = 0.25;
        } else if (eng.activePose === "think") {
          tgtRUZ = -0.35;
          tgtRUX = -0.75;
          tgtRLZ = 0.95;
          tgtRLY = 0.65;
        }

        const pLerp = Math.min(1, dt * 8.0);
        if (!eng.armTrackingEnabled) {
          track.lUpperZ += (tgtLUZ - track.lUpperZ) * pLerp;
          track.rUpperZ += (tgtRUZ - track.rUpperZ) * pLerp;
          track.lLowerZ += (tgtLLZ - track.lLowerZ) * pLerp;
          track.rLowerZ += (tgtRLZ - track.rLowerZ) * pLerp;
        }
        track.lUpperX += (tgtLUX - track.lUpperX) * pLerp;
        track.rUpperX += (tgtRUX - track.rUpperX) * pLerp;
        track.lLowerY += (tgtLLY - track.lLowerY) * pLerp;
        track.rLowerY += (tgtRLY - track.rLowerY) * pLerp;

        if (lUpper) {
          lUpper.rotation.z = track.lUpperZ;
          lUpper.rotation.x = track.lUpperX;
        }
        if (rUpper) {
          rUpper.rotation.z = track.rUpperZ;
          rUpper.rotation.x = track.rUpperX;
        }
        if (lLower) {
          lLower.rotation.z = track.lLowerZ;
          lLower.rotation.y = track.lLowerY;
        }
        if (rLower) {
          rLower.rotation.z = track.rLowerZ;
          rLower.rotation.y = track.rLowerY;
        }

        if (em) {
          for (const key of Object.keys(exprSmooth) as Array<
            Exclude<ExprKey, "neutral">
          >) {
            const target = eng.activeExpr === key ? 1.0 : 0.0;
            exprSmooth[key] += (target - exprSmooth[key]) * Math.min(1, dt * 12);
            const vrmName = findExprName(vrm, EXPR_CANDIDATES[key]);
            if (vrmName) em.setValue(vrmName, exprSmooth[key]);
          }

          const blinkAllow = 1.0 - exprSmooth.happy;
          const bL = findExprName(vrm, ["blinkLeft", "Blink_L", "blink_l"]);
          const bR = findExprName(vrm, ["blinkRight", "Blink_R", "blink_r"]);
          if (bL) em.setValue(bL, track.blinkL * blinkAllow);
          if (bR) em.setValue(bR, track.blinkR * blinkAllow);

          const lipScale =
            1.0 -
            Math.max(
              exprSmooth.happy * 0.65,
              exprSmooth.angry * 0.6,
              exprSmooth.sad * 0.6
            );
          const setV = (names: string[], val: number) => {
            const n = findExprName(vrm, names);
            if (n) em.setValue(n, val * lipScale);
          };
          setV(["aa", "A", "a"], track.aa);
          setV(["ih", "I", "i"], track.ih);
          setV(["ou", "U", "u"], track.ou);
          setV(["ee", "E", "e"], track.ee);
          setV(["oh", "O", "o"], track.oh);
        }

        for (const lm of eng.lowerLashMeshes) {
          lm.visible = exprSmooth.happy < 0.25;
        }

        // Eye gaze: supports both custom UV-eye models AND standard VRM lookAt (VRoid etc.)
        const halfBlinkShift = Math.min(track.blinkL, track.blinkR) * 0.045;
        if (eng.eyeTextures.length > 0) {
          for (const tex of eng.eyeTextures) {
            tex.offset.set(track.gazeX, track.gazeY + halfBlinkShift);
          }
        } else if (vrm.lookAt) {
          vrm.lookAt.yaw = THREE.MathUtils.radToDeg(track.gazeX * 1.4);
          vrm.lookAt.pitch = THREE.MathUtils.radToDeg(-track.gazeY * 1.4);
        }

        vrm.update(dt);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!wrap) return;
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(wrap);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", handleResize);

      // Stop webcam if active
      if (videoEl?.srcObject) {
        const stream = videoEl.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        videoEl.srcObject = null;
      }
      eng.trackingActive = false;

      if (eng.faceLandmarker) {
        eng.faceLandmarker.close();
        eng.faceLandmarker = null;
      }
      if (eng.poseLandmarker) {
        eng.poseLandmarker.close();
        eng.poseLandmarker = null;
      }

      if (eng.currentVrm) {
        scene.remove(eng.currentVrm.scene);
        VRMUtils.deepDispose(eng.currentVrm.scene);
        eng.currentVrm = null;
      }
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === wrap) {
        wrap.removeChild(renderer.domElement);
      }
      eng.renderer = null;
      eng.scene = null;
      eng.camera = null;
      eng.controls = null;
      eng.loader = null;
    };
  }, []);

  // Drag & Drop handlers on window
  useEffect(() => {
    let dragCounter = 0;

    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter++;
      if (engineRef.current.welcomeVisible) {
        setWelcomeDragover(true);
      } else {
        setDropOverlayShow(true);
      }
    };
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) {
        setWelcomeDragover(false);
        setDropOverlayShow(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setWelcomeDragover(false);
      setDropOverlayShow(false);
      const f = e.dataTransfer?.files?.[0];
      if (f) {
        void loadVRMFromFile(f);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [loadVRMFromFile]);

  // Close share menu on outside click
  useEffect(() => {
    if (!shareOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        shareMenuRef.current &&
        !shareMenuRef.current.contains(e.target as Node)
      ) {
        setShareOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [shareOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if (e.key === "Escape") {
        setHelpOpen(false);
        setShareOpen(false);
        return;
      }
      if (e.key === "1") setActiveExpr("neutral");
      else if (e.key === "2") setActiveExpr("happy");
      else if (e.key === "3") setActiveExpr("angry");
      else if (e.key === "4") setActiveExpr("sad");
      else if (e.key === "5") setActiveExpr("surprised");
      else if (e.key === "6") setActiveExpr("relaxed");
      else if (k === "q") setActivePose("idle");
      else if (k === "w") setActivePose("wave");
      else if (k === "e") setActivePose("yay");
      else if (k === "r") setActivePose("think");
      else if (k === "c") calibrateCenter();
      else if (k === "v") setCamPreviewVisible((prev) => !prev);
      else if (k === "h") setUiHidden((prev) => !prev);
      else if (k === "g") {
        setBgClass((prev) => {
          const idx = BG_CLASSES.indexOf(prev);
          return BG_CLASSES[(idx + 1) % BG_CLASSES.length];
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [calibrateCenter]);

  const triggerUpload = () => {
    if (!fileInputRef.current) return;
    fileInputRef.current.value = "";
    fileInputRef.current.click();
  };

  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    VRM_SHARE_TEXT
  )}&url=${encodeURIComponent(VRM_SHARE_URL)}`;

  const lineShareHref = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
    VRM_SHARE_URL
  )}&text=${encodeURIComponent(VRM_SHARE_TEXT)}`;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${VRM_SHARE_TEXT}\n${VRM_SHARE_URL}`);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      window.prompt("シェア用URLをコピーしてください", VRM_SHARE_URL);
    }
  };

  return (
    <main className="vrm-page">
      <section
        className={`vrm-stage ${bgClass} ${uiHidden ? "is-ui-hidden" : ""}`}
        aria-label="VRM 3Dスタジオ"
      >
        <div ref={canvasWrapRef} className="vrm-canvas-wrap" />

        {/* Hidden file input for VRM upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".vrm"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void loadVRMFromFile(f);
          }}
        />

        {/* Initial Welcome / Dropzone Overlay */}
        <div
          className={`vrm-welcome-overlay ${welcomeVisible ? "" : "is-hidden"}`}
        >
          <div
            className={`vrm-welcome-card ${welcomeDragover ? "is-dragover" : ""}`}
          >
            <div className="vrm-welcome-icon" aria-hidden="true">
              <IconCube size={34} />
            </div>
            <h1 className="vrm-welcome-title">VRM Web Studio</h1>
            <p className="vrm-welcome-sub">
              VRMファイル（.vrm）をここにドラッグ＆ドロップするか、
              <br />
              下のボタンから選択してアバターを読み込んでください。
            </p>
            <button
              type="button"
              className="vrm-upload-btn-lg"
              onClick={triggerUpload}
            >
              <IconUpload size={17} />
              <span>VRMファイルを選択</span>
            </button>

            {savedModels.length > 0 && (
              <div className="vrm-saved-section">
                <div className="vrm-saved-section__head">
                  <IconHistory size={13} />
                  <span>最近読み込んだVRM（ブラウザ内保存）</span>
                </div>
                <ul className="vrm-saved-list">
                  {savedModels.map((item) => (
                    <li key={item.id} className="vrm-saved-item">
                      <button
                        type="button"
                        className="vrm-saved-item__load"
                        onClick={() => void handleLoadSavedModel(item)}
                        title={`${item.name} を読み込む`}
                      >
                        <span className="vrm-saved-item__name">{item.name}</span>
                        <span className="vrm-saved-item__size">
                          {(item.size / 1e6).toFixed(1)} MB
                        </span>
                      </button>
                      <button
                        type="button"
                        className="vrm-saved-item__del"
                        onClick={() => void handleDeleteSavedModel(item.id)}
                        aria-label={`${item.name} を履歴から削除`}
                        title="履歴から削除"
                      >
                        <IconTrash size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="vrm-welcome-note">
              <IconLock size={13} />
              <span>モデル・カメラ映像はブラウザ内のみで処理され、外部サーバーへ送信されません</span>
            </p>
          </div>
        </div>

        {/* Loading Progress Bar Overlay */}
        <div className={`vrm-loading-overlay ${loadingShow ? "is-show" : ""}`}>
          <div className="vrm-loading-box">
            <div className="vrm-loading-title">{loadingTitle}</div>
            <div className="vrm-progress-track">
              <div
                className="vrm-progress-fill"
                style={{ width: `${loadingPct}%` }}
              />
            </div>
            <div className="vrm-progress-meta">
              <span>{loadingStep}</span>
              <span>{loadingPct}%</span>
            </div>
          </div>
        </div>

        {/* Top-Right Action Buttons (Share & Help) */}
        <div className="vrm-top-actions" ref={shareMenuRef}>
          <div className="vrm-share-wrap">
            <button
              type="button"
              className={`vrm-circle-btn ${shareOpen ? "is-active" : ""}`}
              onClick={() => setShareOpen((prev) => !prev)}
              aria-expanded={shareOpen}
              aria-label="このツールをシェア"
              title="シェア"
            >
              <IconShare size={17} />
            </button>

            {shareOpen && (
              <div className="vrm-share-popover" role="menu" aria-label="SNSシェア">
                <a
                  href={xShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vrm-share-item"
                  role="menuitem"
                  onClick={() => setShareOpen(false)}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span>X でシェア</span>
                </a>
                <a
                  href={lineShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="vrm-share-item"
                  role="menuitem"
                  onClick={() => setShareOpen(false)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                  <span>LINE でシェア</span>
                </a>
                <button
                  type="button"
                  className={`vrm-share-item ${shareCopied ? "is-copied" : ""}`}
                  role="menuitem"
                  onClick={() => void handleCopyShareUrl()}
                >
                  {shareCopied ? <IconCheck size={14} /> : <IconLink size={14} />}
                  <span>{shareCopied ? "コピーしました" : "URLをコピー"}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="vrm-circle-btn"
            onClick={() => {
              setShareOpen(false);
              setHelpOpen(true);
            }}
            aria-label="使い方・ショートカットキーを表示"
            title="使い方・ショートカットキー"
          >
            <IconHelp size={19} />
          </button>
        </div>

        {/* Mobile Panel Toggle */}
        <button
          type="button"
          className="vrm-mobile-panel-toggle"
          onClick={() => setMobilePanelOpen((prev) => !prev)}
          aria-expanded={mobilePanelOpen}
        >
          {mobilePanelOpen ? (
            <>
              <IconClose size={14} />
              <span>パネルを閉じる</span>
            </>
          ) : (
            <>
              <IconSliders size={14} />
              <span>操作パネル</span>
            </>
          )}
        </button>

        {/* Floating Control Panel */}
        <aside
          className={`vrm-panel ${mobilePanelOpen ? "" : "is-mobile-collapsed"}`}
          aria-label="VRM操作パネル"
        >
          <div className="vrm-panel-header">
            <span>VRM Web Studio</span>
            <span className="vrm-badge">VRM 0/1</span>
          </div>

          <div className="vrm-model-bar">
            <span className="vrm-model-name" title={modelName}>
              {modelName}
            </span>
            <button
              type="button"
              className="vrm-btn vrm-btn--sm"
              onClick={triggerUpload}
            >
              <IconRefresh size={12} />
              <span>VRM切替</span>
            </button>
          </div>

          {savedModels.length > 0 && (
            <div className="vrm-panel-history">
              <button
                type="button"
                className="vrm-panel-history__toggle"
                onClick={() => setHistoryOpen((prev) => !prev)}
                aria-expanded={historyOpen}
              >
                <span className="vrm-panel-history__label">
                  <IconHistory size={12} />
                  <span>保存済みVRM（{savedModels.length}）</span>
                </span>
                <IconChevronDown
                  size={13}
                  className={historyOpen ? "vrm-rot-180" : ""}
                />
              </button>

              {historyOpen && (
                <ul className="vrm-panel-history__list">
                  {savedModels.map((item) => (
                    <li key={item.id} className="vrm-panel-history__item">
                      <button
                        type="button"
                        className={`vrm-panel-history__load ${modelName === item.name ? "is-current" : ""}`}
                        onClick={() => void handleLoadSavedModel(item)}
                        title={`${item.name} (${(item.size / 1e6).toFixed(1)} MB)`}
                      >
                        <span className="vrm-panel-history__name">{item.name}</span>
                        <span className="vrm-panel-history__size">
                          {(item.size / 1e6).toFixed(1)}MB
                        </span>
                      </button>
                      <button
                        type="button"
                        className="vrm-panel-history__del"
                        onClick={() => void handleDeleteSavedModel(item.id)}
                        aria-label={`${item.name} を履歴から削除`}
                        title="削除"
                      >
                        <IconTrash size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <button
            type="button"
            className={`vrm-btn vrm-btn--primary ${trackingActive ? "is-running" : ""}`}
            onClick={() => void handleToggleCamera()}
          >
            {trackingActive ? (
              <>
                <span className="vrm-live-dot" aria-hidden="true" />
                <span>トラッキング中（クリックで停止）</span>
              </>
            ) : (
              <>
                <IconCamera size={15} />
                <span>カメラトラッキング開始</span>
              </>
            )}
          </button>

          <div className="vrm-grid-2" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="vrm-btn"
              onClick={calibrateCenter}
              title="カメラ画角は変えずにキャラの位置・向きだけ真正面へ戻します"
            >
              <span className="vrm-keycap">C</span>キャラ位置リセット
            </button>
            <button
              type="button"
              className={`vrm-btn ${armTrackingEnabled ? "is-active" : ""}`}
              onClick={() => void handleToggleArmTrack()}
            >
              <IconPerson size={14} />
              <span>{armTrackingEnabled ? "腕連動 ON" : "腕連動 OFF"}</span>
            </button>
          </div>

          <button
            type="button"
            className={`vrm-btn vrm-btn--full ${camPreviewVisible ? "is-active" : ""}`}
            style={{ marginTop: 6 }}
            onClick={() => setCamPreviewVisible((prev) => !prev)}
            aria-pressed={camPreviewVisible}
          >
            <span className="vrm-keycap">V</span>
            {camPreviewVisible ? <IconEye size={14} /> : <IconEyeOff size={14} />}
            <span>
              {camPreviewVisible ? "カメラ映像プレビュー ON" : "カメラ映像プレビュー OFF"}
            </span>
          </button>

          <div className="vrm-section-title">表情ショートカット（キー 1〜6）</div>
          <div className="vrm-grid-2">
            {EXPR_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`vrm-btn ${activeExpr === item.key ? "is-active" : ""}`}
                onClick={() => setActiveExpr(item.key)}
              >
                <span className="vrm-keycap">{item.kbd}</span>
                {item.label}
              </button>
            ))}
          </div>

          <div className="vrm-section-title">腕アクション（キー Q / W / E / R）</div>
          <div className="vrm-grid-2">
            {POSE_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`vrm-btn ${activePose === item.key ? "is-active" : ""}`}
                onClick={() => setActivePose(item.key)}
              >
                <span className="vrm-keycap">{item.kbd}</span>
                {item.label}
              </button>
            ))}
          </div>

          <div className="vrm-section-title">カメラ画角（自動フィット）</div>
          <div className="vrm-grid-3">
            <button
              type="button"
              className="vrm-btn"
              onClick={() => applyCameraPreset("bust")}
            >
              バスト
            </button>
            <button
              type="button"
              className="vrm-btn"
              onClick={() => applyCameraPreset("face")}
            >
              顔アップ
            </button>
            <button
              type="button"
              className="vrm-btn"
              onClick={() => applyCameraPreset("full")}
            >
              全身
            </button>
          </div>

          <div className="vrm-section-title">OBS背景切替（キー G）</div>
          <div className="vrm-grid-3">
            {BG_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`vrm-btn ${bgClass === item.key ? "is-active" : ""}`}
                onClick={() => setBgClass(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="vrm-section-title">感度調整</div>
          <label className="vrm-slider-row">
            <span>口パク感度</span>
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={mouthGain}
              onChange={(e) => setMouthGain(parseFloat(e.target.value))}
            />
          </label>
          <label className="vrm-slider-row">
            <span>まばたき閾値</span>
            <input
              type="range"
              min={0.35}
              max={0.85}
              step={0.05}
              value={blinkThresh}
              onChange={(e) => setBlinkThresh(parseFloat(e.target.value))}
            />
          </label>
          <label className="vrm-slider-row">
            <span>動きの滑らかさ</span>
            <input
              type="range"
              min={0.1}
              max={0.6}
              step={0.05}
              value={smoothAlpha}
              onChange={(e) => setSmoothAlpha(parseFloat(e.target.value))}
            />
          </label>

          <div className="vrm-section-title">OBS配信モード</div>
          <button
            type="button"
            className="vrm-btn vrm-btn--full"
            onClick={() => setUiHidden(true)}
          >
            <span className="vrm-keycap">H</span> UIを隠す（配信モード）
          </button>

          <div className="vrm-status" role="status" aria-live="polite">
            {status}
          </div>
        </aside>

        {/* Stream Mode Hint */}
        <div className="vrm-ui-hint">
          <span>
            キー [H] 操作パネル再表示 / [1〜6] 表情 / [Q〜R] 腕アクション / [G] 背景
          </span>
          <button
            type="button"
            className="vrm-ui-hint-btn"
            onClick={() => setUiHidden(false)}
          >
            UIを再表示
          </button>
        </div>

        {/* Webcam Preview */}
        <div
          className={`vrm-cam-preview-wrap ${trackingActive ? "is-visible" : ""} ${!camPreviewVisible ? "is-concealed" : ""}`}
          aria-hidden={!trackingActive || !camPreviewVisible}
        >
          <video
            ref={videoRef}
            className="vrm-webcam"
            autoPlay
            playsInline
            muted
          />
          {trackingActive && camPreviewVisible && (
            <button
              type="button"
              className="vrm-cam-preview-close"
              onClick={() => setCamPreviewVisible(false)}
              title="カメラプレビューを隠す（トラッキングは継続します / キー V）"
              aria-label="カメラプレビューを隠す"
            >
              <IconClose size={12} />
            </button>
          )}
        </div>

        {/* Drag & Drop Overlay when switching models */}
        <div className={`vrm-drop-overlay ${dropOverlayShow ? "is-show" : ""}`}>
          <span className="vrm-drop-overlay__inner">
            <IconUpload size={24} />
            <span>新しいVRMファイルをドロップして切り替え</span>
          </span>
        </div>

        {/* Occasional Peek-Up PR Toast (hidden in OBS stream mode) */}
        <VrmPrToast hidden={uiHidden} />
      </section>

      {/* Help / Usage Modal */}
      {helpOpen && (
        <div
          className="vrm-help-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vrm-help-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div className="vrm-help-modal">
            <div className="vrm-help-modal__head">
              <div>
                <span className="vrm-guide__badge">HOW TO USE</span>
                <h2 id="vrm-help-modal-title" className="vrm-guide__title">
                  VRM Web Studio ガイド
                </h2>
                <p className="vrm-guide__lead">
                  VRM（0.x / 1.0）をドロップするだけで、身長自動フィット・Webカメラ顔＆腕トラッキング・OBSクロマキー配信までブラウザ1つで完結します。
                </p>
              </div>
              <button
                type="button"
                className="vrm-help-modal__close"
                onClick={() => setHelpOpen(false)}
                aria-label="ガイドを閉じる"
              >
                <IconClose size={16} />
              </button>
            </div>

            <div className="vrm-guide__grid">
              <div className="vrm-guide__card">
                <h3 className="vrm-guide__card-title">
                  <span className="vrm-guide__card-icon">
                    <IconLock size={16} />
                  </span>
                  <span>完全ローカル処理で安心</span>
                </h3>
                <ul>
                  <li>
                    読み込んだVRMファイルやWebカメラ映像は<strong>すべてお使いのブラウザ内のみ</strong>で処理され、外部サーバーへ送信・保存されません。
                  </li>
                  <li>
                    モデル切り替え時は前の3Dリソース（GPUメモリ）を自動解放（<code>deepDispose</code>）するため、何度でも軽快に切り替えられます。
                  </li>
                  <li>
                    チビキャラから等身大VRoidモデルまで、頭ボーンと身長を自動計測してバスト／顔アップ／全身のベスト画角にフィットします。
                  </li>
                </ul>
              </div>

              <div className="vrm-guide__card">
                <h3 className="vrm-guide__card-title">
                  <span className="vrm-guide__card-icon">
                    <IconVideo size={16} />
                  </span>
                  <span>トラッキング＆OBS配信</span>
                </h3>
                <ul>
                  <li>
                    <strong>顔・口パク・まばたき・視線</strong>をWebカメラでリアルタイム連動。視線はUVオフセット式とVRoid標準の<code>vrm.lookAt</code>式の両方に自動対応します。
                  </li>
                  <li>
                    <strong>腕連動ON</strong>で手や腕の動きもリアルタイム反映。OFF時はショートカットでアクションポーズを取れます。
                  </li>
                  <li>
                    背景を緑／青クロマキーに切り替え、<strong>Hキー（配信モード）</strong>でヘッダーやパネルをすべて隠せば、そのままOBSのウィンドウキャプチャで使えます。
                  </li>
                </ul>
              </div>

              <div className="vrm-guide__card">
                <h3 className="vrm-guide__card-title">
                  <span className="vrm-guide__card-icon">
                    <IconKeyboard size={16} />
                  </span>
                  <span>ショートカットキー一覧</span>
                </h3>
                <ul className="vrm-kbd-list">
                  <li>
                    <span>表情切替（通常〜微笑み）</span>
                    <kbd>1 〜 6</kbd>
                  </li>
                  <li>
                    <span>腕アクション（通常／振る／バンザイ／考え中）</span>
                    <kbd>Q / W / E / R</kbd>
                  </li>
                  <li>
                    <span>キャラ位置・向きリセット（画角維持）</span>
                    <kbd>C</kbd>
                  </li>
                  <li>
                    <span>右下カメラプレビュー表示／非表示</span>
                    <kbd>V</kbd>
                  </li>
                  <li>
                    <span>背景切替（スタジオ／緑／青）</span>
                    <kbd>G</kbd>
                  </li>
                  <li>
                    <span>OBS配信モード（UI表示／非表示）</span>
                    <kbd>H</kbd>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
