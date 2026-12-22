import { NextRequest, NextResponse } from "next/server";
import type { HsrRelic, HsrStatItem } from "@/libs/hsr/types";
import { guardSameOrigin } from "@/libs/security/originGuard";

export const maxDuration = 30;

const RATE_LIMIT_MS = 8_000;
const ipLastScanMap = new Map<string, number>();

let cachedFlashModels: { ts: number; models: string[] } | null = null;

function scoreFlashModel(name: string): number {
  let score = 0;
  if (!name.includes("preview") && !name.includes("exp") && !name.includes("latest")) {
    score += 100;
  } else if (name.includes("latest")) {
    score += 60;
  } else if (name.includes("preview")) {
    score += 40;
  }
  if (name.includes("lite")) score += 25;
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
    console.error("[hsr/scan] listModels timeout/error", e);
  }
  return ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-lite-latest"];
}

type ParsedHsrScanJson = {
  isHsrRelic?: boolean;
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
  { field: string; label: string; isPercent: boolean }
> = {
  crit_rate: { field: "crit_rate", label: "会心率", isPercent: true },
  crit_dmg: { field: "crit_dmg", label: "会心ダメージ", isPercent: true },
  spd: { field: "spd", label: "速度", isPercent: false },
  atk_pct: { field: "atk_pct", label: "攻撃力%", isPercent: true },
  atk_flat: { field: "atk", label: "攻撃力", isPercent: false },
  hp_pct: { field: "hp_pct", label: "HP%", isPercent: true },
  hp_flat: { field: "hp", label: "HP", isPercent: false },
  def_pct: { field: "def_pct", label: "防御力%", isPercent: true },
  def_flat: { field: "def", label: "防御力", isPercent: false },
  break_dmg: { field: "break_dmg", label: "撃破特効", isPercent: true },
  effect_hit: { field: "effect_hit", label: "効果命中", isPercent: true },
  effect_res: { field: "effect_res", label: "効果抵抗", isPercent: true },
};

const SLOT_MAP: Record<string, { slotIndex: number; label: string }> = {
  head: { slotIndex: 1, label: "頭部" },
  hands: { slotIndex: 2, label: "腕部" },
  body: { slotIndex: 3, label: "胴体" },
  feet: { slotIndex: 4, label: "脚部" },
  sphere: { slotIndex: 5, label: "オーブ" },
  rope: { slotIndex: 6, label: "連結縄" },
};

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

function makeStatItem(
  field: string,
  label: string,
  value: number,
  isPercent: boolean
): HsrStatItem {
  const rounded =
    isPercent || field === "spd"
      ? Math.round(value * 10) / 10
      : Math.round(value);
  return {
    field,
    label,
    value: rounded,
    display: isPercent ? `${rounded.toFixed(1)}%` : `${rounded}`,
    isPercent,
  };
}

function normalizeSubstat(raw: {
  type?: string;
  label?: string;
  value?: number;
  isPercent?: boolean;
}): HsrStatItem | null {
  const value = Number(raw.value ?? 0);
  if (!Number.isFinite(value) || value <= 0) return null;

  const key = (raw.type ?? "").toLowerCase().trim();
  if (SUBSTAT_TYPE_MAP[key]) {
    const m = SUBSTAT_TYPE_MAP[key];
    return makeStatItem(m.field, m.label, value, m.isPercent);
  }

  const lbl = (raw.label ?? "").trim();
  const isPct = Boolean(raw.isPercent);
  if (lbl.includes("会心率")) return makeStatItem("crit_rate", "会心率", value, true);
  if (lbl.includes("会心ダメ")) return makeStatItem("crit_dmg", "会心ダメージ", value, true);
  if (lbl.includes("速度")) return makeStatItem("spd", "速度", value, false);
  if (lbl.includes("撃破")) return makeStatItem("break_dmg", "撃破特効", value, true);
  if (lbl.includes("効果命中")) return makeStatItem("effect_hit", "効果命中", value, true);
  if (lbl.includes("効果抵抗")) return makeStatItem("effect_res", "効果抵抗", value, true);
  if (lbl.includes("攻撃")) {
    return isPct
      ? makeStatItem("atk_pct", "攻撃力%", value, true)
      : makeStatItem("atk", "攻撃力", value, false);
  }
  if (lbl.includes("HP")) {
    return isPct
      ? makeStatItem("hp_pct", "HP%", value, true)
      : makeStatItem("hp", "HP", value, false);
  }
  if (lbl.includes("防御")) {
    return isPct
      ? makeStatItem("def_pct", "防御力%", value, true)
      : makeStatItem("def", "防御力", value, false);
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

    const prompt = `あなたは崩壊：スターレイル（Honkai: Star Rail）の遺物・次元界オーナメント詳細画面のみを読み取る専用パーサーです。
まず最初に、画像が「崩壊：スターレイルの遺物または次元界オーナメント（頭部・腕部・胴体・脚部・次元界オーブ・連結縄）の詳細・強化画面」であるかを厳密に判定してください。

【重要ルール】
- 人物・風景・動物・書類・チャット・別ゲーム・イラストなど、スターレイルの遺物詳細画面ではない場合は、数値を一切推測せず即座に次のJSONのみを返してください：
{"isHsrRelic": false}

- スターレイルの遺物・オーナメント詳細画面である場合のみ、次のJSON形式で返答してください（説明文やマークダウン記法は不要）：
{
  "isHsrRelic": true,
  "slot": "head" | "hands" | "body" | "feet" | "sphere" | "rope",
  "setName": "遺物名またはセット名（日本語）",
  "level": 15,
  "mainStat": { "label": "メインステ名", "value": 43.2, "isPercent": true },
  "substats": [
    { "type": "crit_rate" | "crit_dmg" | "spd" | "atk_pct" | "atk_flat" | "hp_pct" | "hp_flat" | "def_pct" | "def_flat" | "break_dmg" | "effect_hit" | "effect_res", "label": "日本語名", "value": 11.6, "isPercent": true }
  ]
}

注意:
- サブステータスは最大4件、パーセント表記がある攻撃力/HP/防御力は必ず atk_pct / hp_pct / def_pct にし、実数は atk_flat / hp_flat / def_flat にしてください。
- 速度は必ず type: "spd", isPercent: false にしてください。
- 数値は記号(+や%)を除いた純粋な数値にしてください。`;

    const modelsToTry = await getAvailableFlashModels(apiKey);

    const callModel = (model: string) => {
      const generationConfig: Record<string, unknown> = {
        temperature: 0.0,
        maxOutputTokens: 320,
        responseMimeType: "application/json",
      };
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
          `[hsr/scan] model=${model} status=${res.status} body=${errSnippet.slice(0, 200)}`
        );
        if (res.status === 429) {
          sawRateLimit = true;
          continue;
        }
        if (res.status === 404 || res.status === 503 || res.status === 500) {
          continue;
        }
        geminiRes = res;
        break;
      } catch (e) {
        console.error(`[hsr/scan] model=${model} timeout/error`, e);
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

    const parsed = JSON.parse(jsonStr) as ParsedHsrScanJson;

    if (parsed.isHsrRelic === false) {
      return NextResponse.json(
        {
          notRelic: true,
          error:
            "スターレイルの遺物画面と判定できなかったため解析を中止しました。遺物・オーナメントの詳細画面を撮影・選択してください。",
        },
        { status: 422 }
      );
    }

    const slotInfo =
      SLOT_MAP[(parsed.slot ?? "").toLowerCase()] ?? SLOT_MAP.head;

    const substats = (parsed.substats ?? [])
      .map(normalizeSubstat)
      .filter((s): s is HsrStatItem => Boolean(s))
      .slice(0, 4);

    if (substats.length === 0) {
      return NextResponse.json(
        {
          notRelic: true,
          error:
            "遺物のサブステータスが検出できなかったため解析を中止しました。ステータス部分がはっきり写る画像を選択してください。",
        },
        { status: 422 }
      );
    }

    const mainVal = Number(parsed.mainStat?.value ?? 0);
    const mainIsPct = Boolean(parsed.mainStat?.isPercent);

    const relic: HsrRelic = {
      id: "scanned-relic",
      slotIndex: slotInfo.slotIndex,
      slotLabel: slotInfo.label,
      name: parsed.setName || slotInfo.label,
      setName: parsed.setName || "読み取り遺物",
      rarity: 5,
      level: Math.min(15, Math.max(0, Number(parsed.level ?? 15))),
      iconUrl: "",
      mainStat: {
        field: "main",
        label: parsed.mainStat?.label || "メインステ",
        value: mainVal,
        display: mainIsPct ? `${mainVal}%` : `${mainVal}`,
        isPercent: mainIsPct,
      },
      substats,
    };

    ipLastScanMap.set(ip, Date.now());
    return NextResponse.json({ relic });
  } catch {
    return NextResponse.json(
      {
        error:
          "画像から遺物情報を読み取れませんでした。遺物のサブステータスがはっきり写るように撮影してお試しください。",
      },
      { status: 422 }
    );
  }
}
