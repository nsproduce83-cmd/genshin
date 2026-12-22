import { NextRequest, NextResponse } from "next/server";
import type { ZzzDisc, ZzzStatItem } from "@/libs/zzz/types";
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
    console.error("[zzz/scan] listModels timeout/error", e);
  }
  return ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-flash-lite-latest"];
}

type ParsedZzzScanJson = {
  isZzzDisc?: boolean;
  slot?: number;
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
  { propId: number; field: string; label: string; isPercent: boolean }
> = {
  crit_rate: { propId: 20103, field: "crit_rate", label: "会心率", isPercent: true },
  crit_dmg: { propId: 21103, field: "crit_dmg", label: "会心ダメージ", isPercent: true },
  atk_pct: { propId: 12102, field: "atk_pct", label: "攻撃力%", isPercent: true },
  atk_flat: { propId: 12103, field: "atk", label: "攻撃力", isPercent: false },
  hp_pct: { propId: 11102, field: "hp_pct", label: "HP%", isPercent: true },
  hp_flat: { propId: 11103, field: "hp", label: "HP", isPercent: false },
  def_pct: { propId: 13102, field: "def_pct", label: "防御力%", isPercent: true },
  def_flat: { propId: 13103, field: "def", label: "防御力", isPercent: false },
  anomaly_prof: { propId: 31203, field: "anomaly_prof", label: "異常マスタリー", isPercent: false },
  pen: { propId: 23203, field: "pen", label: "貫通値", isPercent: false },
};

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

function makeStatItem(
  propId: number,
  field: string,
  label: string,
  value: number,
  isPercent: boolean
): ZzzStatItem {
  const rounded = isPercent ? Math.round(value * 10) / 10 : Math.round(value);
  return {
    propId,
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
}): ZzzStatItem | null {
  const value = Number(raw.value ?? 0);
  if (!Number.isFinite(value) || value <= 0) return null;

  const key = (raw.type ?? "").toLowerCase().trim();
  if (SUBSTAT_TYPE_MAP[key]) {
    const m = SUBSTAT_TYPE_MAP[key];
    return makeStatItem(m.propId, m.field, m.label, value, m.isPercent);
  }

  const lbl = (raw.label ?? "").trim();
  const isPct = Boolean(raw.isPercent);
  if (lbl.includes("会心率")) return makeStatItem(20103, "crit_rate", "会心率", value, true);
  if (lbl.includes("会心ダメ")) return makeStatItem(21103, "crit_dmg", "会心ダメージ", value, true);
  if (lbl.includes("異常マスタリー")) return makeStatItem(31203, "anomaly_prof", "異常マスタリー", value, false);
  if (lbl.includes("貫通")) return makeStatItem(23203, "pen", "貫通値", value, false);
  if (lbl.includes("攻撃")) {
    return isPct
      ? makeStatItem(12102, "atk_pct", "攻撃力%", value, true)
      : makeStatItem(12103, "atk", "攻撃力", value, false);
  }
  if (lbl.includes("HP")) {
    return isPct
      ? makeStatItem(11102, "hp_pct", "HP%", value, true)
      : makeStatItem(11103, "hp", "HP", value, false);
  }
  if (lbl.includes("防御")) {
    return isPct
      ? makeStatItem(13102, "def_pct", "防御力%", value, true)
      : makeStatItem(13103, "def", "防御力", value, false);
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

    const prompt = `あなたはゼンレスゾーンゼロ（Zenless Zone Zero / ZZZ）のドライバディスク詳細画面のみを読み取る専用パーサーです。
まず最初に、画像が「ゼンレスゾーンゼロのドライバディスク（[1]〜[6]番）の詳細・強化画面」であるかを厳密に判定してください。

【重要ルール】
- 人物・風景・動物・書類・チャット・別ゲーム・イラストなど、ゼンレスゾーンゼロのドライバディスク詳細画面ではない場合は、数値を一切推測せず即座に次のJSONのみを返してください：
{"isZzzDisc": false}

- ゼンレスゾーンゼロのドライバディスク詳細画面である場合のみ、次のJSON形式で返答してください（説明文やマークダウン記法は不要）：
{
  "isZzzDisc": true,
  "slot": 1,
  "setName": "ドライバディスクのシリーズ名（日本語）",
  "level": 15,
  "mainStat": { "label": "メインステ名", "value": 30.0, "isPercent": true },
  "substats": [
    { "type": "crit_rate" | "crit_dmg" | "atk_pct" | "atk_flat" | "hp_pct" | "hp_flat" | "def_pct" | "def_flat" | "anomaly_prof" | "pen", "label": "日本語名", "value": 9.6, "isPercent": true }
  ]
}

注意:
- slot は 1〜6 の整数にしてください（例: [4] なら 4）。
- サブステータスは最大4件、パーセント表記がある攻撃力/HP/防御力は必ず atk_pct / hp_pct / def_pct にし、実数は atk_flat / hp_flat / def_flat にしてください。
- 異常マスタリーは type: "anomaly_prof", isPercent: false、貫通値は type: "pen", isPercent: false にしてください。
- 数値は記号(+や%)を除いた純粋な数値にしてください（サブステ横の+1/+2などの強化回数表記は数値に混ぜないでください）。`;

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
          `[zzz/scan] model=${model} status=${res.status} body=${errSnippet.slice(0, 200)}`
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
        console.error(`[zzz/scan] model=${model} timeout/error`, e);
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

    const parsed = JSON.parse(jsonStr) as ParsedZzzScanJson;

    if (parsed.isZzzDisc === false) {
      return NextResponse.json(
        {
          notDisc: true,
          error:
            "ゼンレスゾーンゼロのドライバディスク画面と判定できなかったため解析を中止しました。ディスクの詳細画面を撮影・選択してください。",
        },
        { status: 422 }
      );
    }

    const slotNum = Math.min(6, Math.max(1, Math.round(Number(parsed.slot ?? 1)) || 1));

    const substats = (parsed.substats ?? [])
      .map(normalizeSubstat)
      .filter((s): s is ZzzStatItem => Boolean(s))
      .slice(0, 4);

    if (substats.length === 0) {
      return NextResponse.json(
        {
          notDisc: true,
          error:
            "ドライバディスクのサブステータスが検出できなかったため解析を中止しました。ステータス部分がはっきり写る画像を選択してください。",
        },
        { status: 422 }
      );
    }

    const mainVal = Number(parsed.mainStat?.value ?? 0);
    const mainIsPct = Boolean(parsed.mainStat?.isPercent);

    const disc: ZzzDisc = {
      slot: slotNum,
      slotLabel: `[${slotNum}]`,
      name: parsed.setName ? `${parsed.setName} [${slotNum}]` : `ドライバディスク [${slotNum}]`,
      setName: parsed.setName || "読み取りディスク",
      rarity: 4,
      level: Math.min(15, Math.max(0, Number(parsed.level ?? 15))),
      iconUrl: "",
      mainStat: {
        propId: 0,
        field: "main",
        label: parsed.mainStat?.label || "メインステ",
        value: mainVal,
        display: mainIsPct ? `${mainVal}%` : `${mainVal}`,
        isPercent: mainIsPct,
      },
      substats,
    };

    ipLastScanMap.set(ip, Date.now());
    return NextResponse.json({ disc });
  } catch {
    return NextResponse.json(
      {
        error:
          "画像からドライバディスク情報を読み取れませんでした。サブステータスがはっきり写るように撮影してお試しください。",
      },
      { status: 422 }
    );
  }
}
