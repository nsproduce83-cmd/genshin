import { NextRequest, NextResponse } from "next/server";
import type { ScalingStat } from "@/libs/genshin/types";
import { guardSameOrigin } from "@/libs/security/originGuard";

export type TalentSkillOption = {
  id: string;
  group: "normal" | "skill" | "burst";
  groupLabel: string;
  talentName: string;
  talentLevel: number;
  label: string;
  multiplier: number; // % (例: 721.4)
  display: string; // 例: "721.4%" or "103.5% + 103.5%"
  scalingStat: ScalingStat;
};

type YattaPromoteEntry = {
  level?: number;
  description?: string[];
  params?: number[];
};

type YattaTalentEntry = {
  type?: number;
  name?: string;
  promote?: Record<string, YattaPromoteEntry> | null;
};

type CachedAvatarTalents = {
  ts: number;
  talents: YattaTalentEntry[];
};

const avatarTalentCache = new Map<string, CachedAvatarTalents>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

const EXCLUDE_LABEL_RE =
  /クールタイム|継続時間|持続時間|元素エネルギー|スタミナ|消費|治療|回復|シールド|吸収量|上限|間隔|回数|時間|半径|耐性|防御力ダウン|ダメージアップ|攻撃力アップ|会心|熟知|チャージ|移動速度|攻撃速度|付与|軽減|割合|基礎HP|基礎攻撃/;

function detectScalingStat(template: string): ScalingStat {
  if (template.includes("HP上限") || template.includes("最大HP")) return "hp";
  if (template.includes("防御力")) return "def";
  if (template.includes("元素熟知")) return "em";
  return "atk";
}

function parseDamageLine(
  rawLine: string,
  params: number[]
): { label: string; multiplier: number; display: string; scalingStat: ScalingStat } | null {
  const sepIdx = rawLine.indexOf("|");
  if (sepIdx === -1) return null;

  const label = rawLine.slice(0, sepIdx).trim();
  const template = rawLine.slice(sepIdx + 1).trim();
  if (!label || !template) return null;
  if (EXCLUDE_LABEL_RE.test(label)) return null;

  // パーセント表記のパラメータ（:F1P / :F2P / :P）を含む行のみダメージ倍率とみなす
  const pctValues: number[] = [];
  const tokenRe = /\{param(\d+):([^}]+)\}/g;
  let hasPercentParam = false;

  const formatted = template.replace(tokenRe, (_m, idxStr: string, fmt: string) => {
    const idx = Number(idxStr) - 1;
    const raw = params[idx] ?? 0;
    const upperFmt = fmt.toUpperCase();
    if (upperFmt.includes("P")) {
      hasPercentParam = true;
      const pct = Math.round(raw * 1000) / 10;
      pctValues.push(pct);
      return `${pct.toFixed(1)}%`;
    }
    if (upperFmt.includes("F1")) return raw.toFixed(1);
    if (upperFmt.includes("F2")) return raw.toFixed(2);
    return `${Math.round(raw)}`;
  });

  if (!hasPercentParam || pctValues.length === 0) return null;

  // "A% × 3" や "A% + B%" のような表現に対応
  let totalMult = pctValues[0];
  const mulMatch = formatted.match(/×\s*(\d+)/);
  if (pctValues.length === 1 && mulMatch) {
    const hits = Number(mulMatch[1]) || 1;
    totalMult = Math.round(pctValues[0] * hits * 10) / 10;
  } else if (pctValues.length > 1 && template.includes("+") && !template.includes("/")) {
    totalMult = Math.round(pctValues.reduce((a, b) => a + b, 0) * 10) / 10;
  }

  if (!Number.isFinite(totalMult) || totalMult <= 0) return null;

  return {
    label,
    multiplier: totalMult,
    display: formatted,
    scalingStat: detectScalingStat(template),
  };
}

async function fetchAvatarTalents(avatarId: string): Promise<YattaTalentEntry[] | null> {
  const cached = avatarTalentCache.get(avatarId);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.talents;
  }

  try {
    const res = await fetch(
      `https://gi.yatta.moe/api/v2/jp/avatar/${encodeURIComponent(avatarId)}`,
      {
        headers: { "User-Agent": "NSproduceLab/1.0" },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      data?: { talent?: Record<string, YattaTalentEntry> };
    };
    const talentObj = json.data?.talent;
    if (!talentObj) return null;

    // promote（天賦Lvテーブル）を持つ戦闘天賦のみを番号順（通常・スキル・爆発）で抽出
    const combatTalents = Object.entries(talentObj)
      .filter(([, t]) => t && t.promote && Object.keys(t.promote).length > 0)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([, t]) => t)
      .slice(0, 3);

    if (combatTalents.length > 0) {
      avatarTalentCache.set(avatarId, { ts: Date.now(), talents: combatTalents });
      return combatTalents;
    }
    return null;
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ avatarId: string }> }
) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;

  const { avatarId } = await context.params;
  const cleanId = (avatarId ?? "").trim();
  if (!/^\d{6,10}$/.test(cleanId)) {
    return NextResponse.json({ options: [], recommendedId: null }, { status: 400 });
  }

  const levelsParam = req.nextUrl.searchParams.get("levels") ?? "10,10,10";
  const parsedLevels = levelsParam
    .split(",")
    .map((v) => Math.min(15, Math.max(1, Number(v) || 10)));
  const levels = [
    parsedLevels[0] ?? 10,
    parsedLevels[1] ?? 10,
    parsedLevels[2] ?? 10,
  ];

  const combatTalents = await fetchAvatarTalents(cleanId);
  if (!combatTalents) {
    return NextResponse.json({ options: [], recommendedId: null });
  }

  const groupMeta: Array<{ key: "normal" | "skill" | "burst"; label: string }> = [
    { key: "normal", label: "通常攻撃" },
    { key: "skill", label: "元素スキル" },
    { key: "burst", label: "元素爆発" },
  ];

  const options: TalentSkillOption[] = [];

  combatTalents.forEach((talent, gIdx) => {
    const gm = groupMeta[gIdx] ?? groupMeta[0];
    const lv = levels[gIdx] ?? 10;
    const promote = talent.promote ?? {};
    const entry = promote[String(lv)] ?? promote["10"] ?? Object.values(promote)[0];
    if (!entry || !Array.isArray(entry.description) || !Array.isArray(entry.params)) {
      return;
    }

    entry.description.forEach((line, lIdx) => {
      const parsed = parseDamageLine(line, entry.params ?? []);
      if (!parsed) return;
      options.push({
        id: `${gm.key}-${lIdx}`,
        group: gm.key,
        groupLabel: gm.label,
        talentName: talent.name ?? gm.label,
        talentLevel: lv,
        label: parsed.label,
        multiplier: parsed.multiplier,
        display: parsed.display,
        scalingStat: parsed.scalingStat,
      });
    });
  });

  // 代表的な主力技を自動推定（爆発 > スキル > 重撃 の順で高倍率を優先）
  let recommendedId: string | null = options[0]?.id ?? null;
  if (options.length > 0) {
    const ranked = [...options].sort((a, b) => {
      const bonusA =
        (a.group === "burst" ? 1.25 : a.group === "skill" ? 1.15 : a.label.includes("重撃") ? 1.1 : 0.85) *
        a.multiplier;
      const bonusB =
        (b.group === "burst" ? 1.25 : b.group === "skill" ? 1.15 : b.label.includes("重撃") ? 1.1 : 0.85) *
        b.multiplier;
      return bonusB - bonusA;
    });
    recommendedId = ranked[0]?.id ?? options[0].id;
  }

  return NextResponse.json({ options, recommendedId });
}
