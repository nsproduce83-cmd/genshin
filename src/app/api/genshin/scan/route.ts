import { NextRequest, NextResponse } from "next/server";
import type { GenshinArtifact, StatItem } from "@/libs/genshin/types";
import { guardSameOrigin } from "@/libs/security/originGuard";

export const maxDuration = 30;

const RATE_LIMIT_MS = 8_000;
const ipLastScanMap = new Map<string, number>();

let cachedFlashModels: { ts: number; models: string[] } | null = null;

function scoreFlashModel(name: string): number {
  let score = 0;
  // 安定版（preview / exp / latest 以外）を優先
  if (!name.includes("preview") && !name.includes("exp") && !name.includes("latest")) {
    score += 100;
  } else if (name.includes("latest")) {
    score += 60;
  } else if (name.includes("preview")) {
    score += 40;
  }
  // 高速・無料枠が大きい lite 系を最優先（聖遺物OCRには十分高精度）
  if (name.includes("lite")) score += 25;
  // バージョン番号が大きいほど優先（2.5系は思考オフで超高速なため優遇）
  if (name.includes("2.5")) score += 15;
  const verMatch = name.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (verMatch) {
    const major = Number(verMatch[1] ?? 0);
    const minor = Number(verMatch[2] ?? 0);
    score += major * 5 + minor;
  }
  return score;
}

async function getAvailableFlashModels(apiKey: string): Promise<string[]> {
  if (cachedFlashModels && Date.now() - cachedFlashModels.ts < 3600_000) {
    return cachedFlashModels.models;
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        models?: { name?: string; supportedGenerationMethods?: string[] }[];
      };
      const models = (data.models ?? [])
        .filter(
          (m) =>
            m.name?.includes("flash") &&
            !m.name.includes("audio") &&
            !m.name.includes("tts") &&
            !m.name.includes("image") &&
            !m.name.includes("live") &&
            !m.name.includes("robotics") &&
            !m.name.includes("computer-use") &&
            !m.name.includes("exp") &&
            m.supportedGenerationMethods?.includes("generateContent")
        )
        .map((m) => (m.name ?? "").replace(/^models\//, ""))
        .sort((a, b) => scoreFlashModel(b) - scoreFlashModel(a))
        .slice(0, 3);
      if (models.length > 0) {
        cachedFlashModels = { ts: Date.now(), models };
        return models;
      }
    }
  } catch (e) {
    console.error("[genshin/scan] listModels timeout/error", e);
  }
  return ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-lite-latest"];
}

type ParsedScanJson = {
  isGenshinArtifact?: boolean;
  slot?: string;
  setName?: string;
  level?: number;
  mainStat?: { label?: string; value?: number; isPercent?: boolean };
  substats?: {
    type?: string;
    label?: string;
    value?: number;
    isPercent?: boolean;
  }[];
};

const SUBSTAT_TYPE_MAP: Record<
  string,
  { propId: string; label: string; isPercent: boolean }
> = {
  crit_rate: { propId: "FIGHT_PROP_CRITICAL", label: "会心率", isPercent: true },
  crit_dmg: {
    propId: "FIGHT_PROP_CRITICAL_HURT",
    label: "会心ダメージ",
    isPercent: true,
  },
  atk_pct: {
    propId: "FIGHT_PROP_ATTACK_PERCENT",
    label: "攻撃力%",
    isPercent: true,
  },
  atk_flat: { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", isPercent: false },
  hp_pct: { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", isPercent: true },
  hp_flat: { propId: "FIGHT_PROP_HP", label: "HP", isPercent: false },
  def_pct: {
    propId: "FIGHT_PROP_DEFENSE_PERCENT",
    label: "防御力%",
    isPercent: true,
  },
  def_flat: {
    propId: "FIGHT_PROP_DEFENSE",
    label: "防御力",
    isPercent: false,
  },
  em: {
    propId: "FIGHT_PROP_ELEMENT_MASTERY",
    label: "元素熟知",
    isPercent: false,
  },
  er: {
    propId: "FIGHT_PROP_CHARGE_EFFICIENCY",
    label: "元素チャージ効率",
    isPercent: true,
  },
};

const SLOT_MAP: Record<string, { slot: GenshinArtifact["slot"]; label: string }> =
  {
    flower: { slot: "EQUIP_BRACER", label: "生の花" },
    plume: { slot: "EQUIP_NECKLACE", label: "死の羽" },
    sands: { slot: "EQUIP_SHOES", label: "時の砂" },
    goblet: { slot: "EQUIP_RING", label: "空の杯" },
    circlet: { slot: "EQUIP_DRESS", label: "理の冠" },
  };

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

function normalizeSubstat(raw: {
  type?: string;
  label?: string;
  value?: number;
  isPercent?: boolean;
}): StatItem | null {
  const value = Number(raw.value ?? 0);
  if (!Number.isFinite(value) || value <= 0) return null;

  const key = (raw.type ?? "").toLowerCase().trim();
  if (SUBSTAT_TYPE_MAP[key]) {
    const m = SUBSTAT_TYPE_MAP[key];
    return {
      propId: m.propId,
      label: m.label,
      value: m.isPercent ? Math.round(value * 10) / 10 : Math.round(value),
      isPercent: m.isPercent,
    };
  }

  // ラベル文字列からのフォールバック判定
  const lbl = (raw.label ?? "").trim();
  const isPct = Boolean(raw.isPercent);
  if (lbl.includes("会心率")) {
    return { propId: "FIGHT_PROP_CRITICAL", label: "会心率", value: Math.round(value * 10) / 10, isPercent: true };
  }
  if (lbl.includes("会心ダメージ") || lbl.includes("会心ダメ")) {
    return { propId: "FIGHT_PROP_CRITICAL_HURT", label: "会心ダメージ", value: Math.round(value * 10) / 10, isPercent: true };
  }
  if (lbl.includes("元素熟知")) {
    return { propId: "FIGHT_PROP_ELEMENT_MASTERY", label: "元素熟知", value: Math.round(value), isPercent: false };
  }
  if (lbl.includes("チャージ")) {
    return { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", label: "元素チャージ効率", value: Math.round(value * 10) / 10, isPercent: true };
  }
  if (lbl.includes("攻撃")) {
    return isPct
      ? { propId: "FIGHT_PROP_ATTACK_PERCENT", label: "攻撃力%", value: Math.round(value * 10) / 10, isPercent: true }
      : { propId: "FIGHT_PROP_ATTACK", label: "攻撃力", value: Math.round(value), isPercent: false };
  }
  if (lbl.includes("HP")) {
    return isPct
      ? { propId: "FIGHT_PROP_HP_PERCENT", label: "HP%", value: Math.round(value * 10) / 10, isPercent: true }
      : { propId: "FIGHT_PROP_HP", label: "HP", value: Math.round(value), isPercent: false };
  }
  if (lbl.includes("防御")) {
    return isPct
      ? { propId: "FIGHT_PROP_DEFENSE_PERCENT", label: "防御力%", value: Math.round(value * 10) / 10, isPercent: true }
      : { propId: "FIGHT_PROP_DEFENSE", label: "防御力", value: Math.round(value), isPercent: false };
  }
  return null;
}

export async function POST(req: NextRequest) {
  const blocked = guardSameOrigin(req, { requireHeader: true });
  if (blocked) return blocked;

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "現在、画像からの自動読み取りを利用できません。下の入力欄から手動でスコアを計算できます。",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const last = ipLastScanMap.get(ip) ?? 0;
  if (Date.now() - last < RATE_LIMIT_MS) {
    return NextResponse.json(
      { error: "連続スキャンは数秒あけてから実行してください。" },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
    };
    const imageBase64 = (body.imageBase64 ?? "").trim();
    const mimeType = (body.mimeType ?? "image/jpeg").trim();

    if (!imageBase64 || imageBase64.length > 6_000_000) {
      return NextResponse.json(
        { error: "画像データが大きすぎるか不正です。" },
        { status: 400 }
      );
    }

    const allowedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedMimes.has(mimeType)) {
      return NextResponse.json(
        { error: "JPG / PNG / WebP 形式の画像のみ読み取りできます。" },
        { status: 400 }
      );
    }

    const prompt = `あなたは原神（Genshin Impact）の聖遺物詳細画面のみを読み取る専用パーサーです。
まず最初に、画像が「原神の聖遺物ステータス詳細画面（生の花・死の羽・時の砂・空の杯・理の冠のいずれかの強化・詳細画面）」であるかを厳密に判定してください。

【重要ルール】
- 人物・風景・動物・書類・チャット・別ゲーム・イラストなど、原神の聖遺物詳細画面ではない場合は、数値を一切推測せず即座に次のJSONのみを返してください：
{"isGenshinArtifact": false}

- 原神の聖遺物詳細画面である場合のみ、次のJSON形式で返答してください（説明文やマークダウン記法は不要）：
{
  "isGenshinArtifact": true,
  "slot": "flower" | "plume" | "sands" | "goblet" | "circlet",
  "setName": "聖遺物セット名（日本語）",
  "level": 20,
  "mainStat": { "label": "メインステ名", "value": 46.6, "isPercent": true },
  "substats": [
    { "type": "crit_rate" | "crit_dmg" | "atk_pct" | "atk_flat" | "hp_pct" | "hp_flat" | "def_pct" | "def_flat" | "em" | "er", "label": "日本語名", "value": 10.5, "isPercent": true }
  ]
}

注意:
- サブステータスは最大4件、パーセント表記がある攻撃力/HP/防御力は必ず atk_pct / hp_pct / def_pct にし、実数は atk_flat / hp_flat / def_flat にしてください。
- 数値は記号(+や%)を除いた純粋な数値にしてください。`;

    const modelsToTry = await getAvailableFlashModels(apiKey);

    const callModel = (model: string) => {
      const generationConfig: Record<string, unknown> = {
        temperature: 0.0,
        maxOutputTokens: 320,
        responseMimeType: "application/json",
      };
      // Gemini 2.5 系はデフォルトの思考モードが重いためオフにして高速化（1〜2秒で応答）
      if (model.includes("2.5")) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      return fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: imageBase64 } },
                ],
              },
            ],
            generationConfig,
          }),
          signal: AbortSignal.timeout(8_000),
        }
      );
    };

    let geminiRes: Response | null = null;
    let sawRateLimit = false;
    for (const model of modelsToTry) {
      try {
        const res = await callModel(model);
        if (res.ok) {
          geminiRes = res;
          break;
        }
        const errSnippet = await res.text().catch(() => "");
        console.error(
          `[genshin/scan] model=${model} status=${res.status} body=${errSnippet.slice(0, 200)}`
        );
        if (res.status === 429) {
          // モデルごとのクォータ上限（limit: 0含む）の可能性があるため、次の候補モデルへフォールバック
          sawRateLimit = true;
          continue;
        }
        if (res.status === 404 || res.status === 503 || res.status === 500) {
          continue;
        }
        geminiRes = res;
        break;
      } catch (e) {
        console.error(`[genshin/scan] model=${model} timeout/error`, e);
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      if (sawRateLimit) {
        return NextResponse.json(
          {
            error:
              "現在アクセスが集中しています。少し時間をおいて再度お試しください。",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error:
            "画像の解析中にエラーが発生しました。時間をおいて再度お試しください。",
        },
        { status: 502 }
      );
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: {
        content?: { parts?: { text?: string }[] };
      }[];
    };
    const rawText =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";

    const jsonStr = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    const parsed = JSON.parse(jsonStr) as ParsedScanJson;

    if (parsed.isGenshinArtifact === false) {
      return NextResponse.json(
        {
          notArtifact: true,
          error:
            "原神の聖遺物画面と判定できなかったため解析を中止しました。聖遺物の詳細画面を撮影・選択してください。",
        },
        { status: 422 }
      );
    }

    const slotInfo =
      SLOT_MAP[(parsed.slot ?? "").toLowerCase()] ?? SLOT_MAP.flower;

    const substats = (parsed.substats ?? [])
      .map(normalizeSubstat)
      .filter((s): s is StatItem => Boolean(s))
      .slice(0, 4);

    if (substats.length === 0) {
      return NextResponse.json(
        {
          notArtifact: true,
          error:
            "聖遺物のサブステータスが検出できなかったため解析を中止しました。ステータス部分がはっきり写る画像を選択してください。",
        },
        { status: 422 }
      );
    }

    const artifact: GenshinArtifact = {
      slot: slotInfo.slot,
      slotLabel: slotInfo.label,
      name: parsed.setName || slotInfo.label,
      setName: parsed.setName || "読み取り聖遺物",
      iconUrl: "",
      level: Math.min(20, Math.max(0, Number(parsed.level ?? 20))),
      rarity: 5,
      mainStat: {
        propId: "MAIN",
        label: parsed.mainStat?.label || "メインステ",
        value: Number(parsed.mainStat?.value ?? 0),
        isPercent: Boolean(parsed.mainStat?.isPercent),
      },
      substats,
    };

    ipLastScanMap.set(ip, Date.now());
    return NextResponse.json({ artifact });
  } catch {
    return NextResponse.json(
      {
        error:
          "画像から聖遺物情報を読み取れませんでした。聖遺物のサブステータスがはっきり写るように撮影してお試しください。",
      },
      { status: 422 }
    );
  }
}
