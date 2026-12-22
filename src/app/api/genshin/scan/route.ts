import { NextRequest, NextResponse } from "next/server";
import type { GenshinArtifact, StatItem } from "@/libs/genshin/types";

const RATE_LIMIT_MS = 8_000;
const ipLastScanMap = new Map<string, number>();

type ParsedScanJson = {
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

    const prompt = `あなたは原神の聖遺物詳細画面を読み取る専用パーサーです。
画像に写っている聖遺物1部位の情報を正確に読み取り、必ず次のJSON形式のみで返答してください（説明文やマークダウン記法は不要）。

{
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

    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: imageBase64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const candidateModels = [
      "gemini-3.8-flash",
      "gemini-flash-latest",
      "gemini-3.5-flash",
      "gemini-3.0-flash",
      "gemini-2.5-flash",
    ];

    const callModel = (model: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestBody,
        }
      );

    let geminiRes: Response | null = null;
    const triedModels = new Set<string>();
    for (const model of candidateModels) {
      triedModels.add(model);
      const res = await callModel(model);
      if (res.ok) {
        geminiRes = res;
        break;
      }
      console.error(`[genshin/scan] model=${model} status=${res.status}`);
      if (res.status === 429) {
        return NextResponse.json(
          { error: "現在アクセスが集中しています。少し時間をおいて再度お試しください。" },
          { status: 429 }
        );
      }
      // 404（モデル非存在）や 503/500（一時混雑）は別モデルへ自動フォールバック
      if (res.status !== 404 && res.status !== 503 && res.status !== 500) {
        geminiRes = res;
        break;
      }
    }

    // 候補モデルが失敗した場合、このAPIキーで有効な別flashモデル一覧から上位3件まで順に試行
    if (!geminiRes) {
      try {
        const listRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
        );
        if (listRes.ok) {
          const listData = (await listRes.json()) as {
            models?: { name?: string; supportedGenerationMethods?: string[] }[];
          };
          const flashModels = (listData.models ?? [])
            .filter(
              (m) =>
                m.name?.includes("flash") &&
                !m.name.includes("audio") &&
                !m.name.includes("tts") &&
                m.supportedGenerationMethods?.includes("generateContent")
            )
            .map((m) => (m.name ?? "").replace(/^models\//, ""))
            .filter((name) => !triedModels.has(name))
            .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
            .slice(0, 3);

          for (const dynamicModel of flashModels) {
            const dynRes = await callModel(dynamicModel);
            if (dynRes.ok) {
              geminiRes = dynRes;
              break;
            }
            console.error(
              `[genshin/scan] dynamic model=${dynamicModel} status=${dynRes.status}`
            );
            if (dynRes.status === 429) {
              return NextResponse.json(
                { error: "現在アクセスが集中しています。少し時間をおいて再度お試しください。" },
                { status: 429 }
              );
            }
          }
        }
      } catch (e) {
        console.error("[genshin/scan] listModels failed", e);
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      return NextResponse.json(
        { error: "画像の解析中にエラーが発生しました。時間をおいて再度お試しください。" },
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
    const slotInfo =
      SLOT_MAP[(parsed.slot ?? "").toLowerCase()] ?? SLOT_MAP.flower;

    const substats = (parsed.substats ?? [])
      .map(normalizeSubstat)
      .filter((s): s is StatItem => Boolean(s))
      .slice(0, 4);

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
