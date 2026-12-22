import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import type {
  HsrCharacter,
  HsrElementType,
  HsrPathType,
  HsrPlayerResponse,
  HsrRelic,
  HsrStatItem,
} from "@/libs/hsr/types";

type MihomoStat = {
  field?: string;
  type?: string;
  name?: string;
  value?: number;
  display?: string;
  percent?: boolean;
  count?: number;
};

type MihomoRelic = {
  id?: string;
  name?: string;
  set_name?: string;
  type?: number;
  rarity?: number;
  level?: number;
  icon?: string;
  main_affix?: MihomoStat;
  sub_affix?: MihomoStat[];
};

type MihomoChar = {
  id?: string;
  name?: string;
  rarity?: number;
  level?: number;
  rank?: number;
  icon?: string;
  portrait?: string;
  preview?: string;
  element?: { id?: string; name?: string };
  path?: { id?: string; name?: string };
  skills?: { level?: number; type?: string }[];
  light_cone?: {
    id?: string;
    name?: string;
    rarity?: number;
    rank?: number;
    level?: number;
    icon?: string;
    attributes?: MihomoStat[];
  } | null;
  relics?: MihomoRelic[];
  relic_sets?: { name?: string; num?: number }[];
  attributes?: MihomoStat[];
  additions?: MihomoStat[];
};

type MihomoResponse = {
  detail?: string;
  player?: {
    uid?: string;
    nickname?: string;
    level?: number;
    world_level?: number;
    signature?: string;
  };
  characters?: MihomoChar[];
};

const SLOT_LABELS: Record<number, string> = {
  1: "頭部",
  2: "手部",
  3: "胴体",
  4: "脚部",
  5: "オーブ",
  6: "連結縄",
};

const VALID_ELEMENTS = new Set<HsrElementType>([
  "Physical",
  "Fire",
  "Ice",
  "Lightning",
  "Wind",
  "Quantum",
  "Imaginary",
]);

const VALID_PATHS = new Set<HsrPathType>([
  "Warrior",
  "Rogue",
  "Mage",
  "Shaman",
  "Warlock",
  "Knight",
  "Priest",
  "Memory",
]);

function proxyAsset(path?: string): string {
  if (!path) return "";
  const clean = path.replace(/^\/+/, "");
  return `/api/hsr/image?path=${encodeURIComponent(clean)}`;
}

function normalizeStatField(stat: MihomoStat): string {
  const f = (stat.field ?? "").toLowerCase();
  const t = (stat.type ?? "").toLowerCase();
  const pct = Boolean(stat.percent);

  if (f === "crit_rate" || t.includes("criticalchance")) return "crit_rate";
  if (f === "crit_dmg" || t.includes("criticaldamage")) return "crit_dmg";
  if (f === "spd" || t.includes("speed")) return "spd";
  if (f === "break_dmg" || t.includes("breakdamage")) return "break_dmg";
  if (f === "effect_hit" || t.includes("statusprobability")) return "effect_hit";
  if (f === "effect_res" || t.includes("statusresistance")) return "effect_res";
  if (f === "sp_rate" || t.includes("spratio")) return "sp_rate";
  if (f === "atk" || t.includes("attack")) return pct ? "atk_pct" : "atk";
  if (f === "hp" || t.includes("hp")) return pct ? "hp_pct" : "hp";
  if (f === "def" || t.includes("defence") || t.includes("defense")) {
    return pct ? "def_pct" : "def";
  }
  return f || t || "unknown";
}

function parseStatItem(stat?: MihomoStat): HsrStatItem {
  if (!stat) {
    return { field: "unknown", label: "-", value: 0, display: "0", isPercent: false };
  }
  const isPercent = Boolean(stat.percent);
  const rawVal = Number(stat.value ?? 0);
  const value = isPercent
    ? Math.round(rawVal * 1000) / 10
    : Math.round(rawVal * 10) / 10;
  return {
    field: normalizeStatField(stat),
    label: stat.name || stat.field || "-",
    value,
    display: stat.display || `${value}${isPercent ? "%" : ""}`,
    isPercent,
    count: stat.count,
  };
}

function parseCharacter(raw: MihomoChar): HsrCharacter {
  const baseMap = new Map<string, number>();
  const addMap = new Map<string, number>();
  let elemDmgBonus = 0;
  let elemDmgLabel = "属性与ダメージ";

  for (const attr of raw.attributes ?? []) {
    const f = (attr.field ?? "").toLowerCase();
    baseMap.set(f, (baseMap.get(f) ?? 0) + Number(attr.value ?? 0));
  }
  for (const add of raw.additions ?? []) {
    const f = (add.field ?? "").toLowerCase();
    const v = Number(add.value ?? 0);
    addMap.set(f, (addMap.get(f) ?? 0) + v);
    if (f.endsWith("_dmg") && f !== "break_dmg" && f !== "crit_dmg" && v > elemDmgBonus) {
      elemDmgBonus = v;
      elemDmgLabel = add.name || "属性与ダメージ";
    }
  }

  const getSum = (key: string, isPercent = false) => {
    const total = (baseMap.get(key) ?? 0) + (addMap.get(key) ?? 0);
    return isPercent
      ? Math.round(total * 1000) / 10
      : Math.round(total * 10) / 10;
  };

  const rawElem = (raw.element?.id ?? "Unknown") as HsrElementType;
  const element: HsrElementType = VALID_ELEMENTS.has(rawElem)
    ? rawElem
    : "Unknown";

  const rawPath = (raw.path?.id ?? "Unknown") as HsrPathType;
  const path: HsrPathType = VALID_PATHS.has(rawPath) ? rawPath : "Unknown";

  const relics: HsrRelic[] = (raw.relics ?? []).map((r, idx) => {
    const slotIndex = Number(r.type ?? idx + 1);
    return {
      id: String(r.id ?? `${idx}`),
      slotIndex,
      slotLabel: SLOT_LABELS[slotIndex] ?? `部位${slotIndex}`,
      name: r.name || `遺物${slotIndex}`,
      setName: r.set_name || "",
      rarity: Number(r.rarity ?? 5),
      level: Number(r.level ?? 0),
      iconUrl: proxyAsset(r.icon),
      mainStat: parseStatItem(r.main_affix),
      substats: (r.sub_affix ?? []).map((s) => parseStatItem(s)),
    };
  });

  // セット効果集計
  const setCountMap = new Map<string, number>();
  for (const r of relics) {
    if (r.setName) {
      setCountMap.set(r.setName, (setCountMap.get(r.setName) ?? 0) + 1);
    }
  }
  const setBonuses = Array.from(setCountMap.entries())
    .filter(([, count]) => count >= 2)
    .map(([name, count]) => ({ name, count: count >= 4 ? 4 : 2 }));

  const lc = raw.light_cone;
  const lcAttr = (field: string) =>
    Math.round(
      Number(
        lc?.attributes?.find((a) => (a.field ?? "").toLowerCase() === field)
          ?.value ?? 0
      )
    );

  return {
    id: String(raw.id ?? ""),
    name: raw.name || `ID:${raw.id ?? "?"}`,
    rarity: Number(raw.rarity ?? 5),
    level: Number(raw.level ?? 1),
    rank: Number(raw.rank ?? 0),
    element,
    elementLabel: raw.element?.name || element,
    path,
    pathLabel: raw.path?.name || path,
    iconUrl: proxyAsset(raw.icon),
    portraitUrl: proxyAsset(raw.portrait || raw.preview || raw.icon),
    skillLevels: (raw.skills ?? [])
      .slice(0, 4)
      .map((s) => Number(s.level ?? 1)),
    stats: {
      hp: Math.round(getSum("hp")),
      baseHp: Math.round(baseMap.get("hp") ?? 0),
      atk: Math.round(getSum("atk")),
      baseAtk: Math.round(baseMap.get("atk") ?? 0),
      def: Math.round(getSum("def")),
      baseDef: Math.round(baseMap.get("def") ?? 0),
      spd: getSum("spd"),
      baseSpd: Math.round((baseMap.get("spd") ?? 100) * 10) / 10,
      critRate: getSum("crit_rate", true),
      critDmg: getSum("crit_dmg", true),
      breakEffect: getSum("break_dmg", true),
      effectHit: getSum("effect_hit", true),
      effectRes: getSum("effect_res", true),
      energyRegen: Math.round((1 + (addMap.get("sp_rate") ?? 0)) * 1000) / 10,
      elemDmgBonus: Math.round(elemDmgBonus * 1000) / 10,
      elemDmgLabel,
    },
    lightCone: lc
      ? {
          id: String(lc.id ?? ""),
          name: lc.name || "光円錐",
          rarity: Number(lc.rarity ?? 5),
          rank: Number(lc.rank ?? 1),
          level: Number(lc.level ?? 1),
          iconUrl: proxyAsset(lc.icon),
          baseHp: lcAttr("hp"),
          baseAtk: lcAttr("atk"),
          baseDef: lcAttr("def"),
        }
      : null,
    relics,
    setBonuses,
  };
}

export async function GET(
  req: Request,
  context: { params: Promise<{ uid: string }> }
) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;

  const { uid } = await context.params;
  const cleaned = uid.trim();
  if (!/^\d{9,10}$/.test(cleaned)) {
    return NextResponse.json(
      { error: "UIDは9〜10桁の半角数字で入力してください。" },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://api.mihomo.me/sr_info_parsed/${cleaned}?lang=jp`,
      {
        headers: {
          "User-Agent": "NSproduceLab-HSR/1.0 (https://lab.nsproduce.com/hsr)",
          Accept: "application/json",
        },
        next: { revalidate: 60 },
      }
    );

    if (res.status === 404) {
      return NextResponse.json(
        { error: "指定されたUIDのプレイヤーが見つかりませんでした。" },
        { status: 404 }
      );
    }
    if (res.status === 429) {
      return NextResponse.json(
        { error: "アクセスが集中しています。少し時間を置いて再度お試しください。" },
        { status: 429 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `データ取得エラー（HTTP ${res.status}）` },
        { status: res.status }
      );
    }

    const data = (await res.json()) as MihomoResponse;
    const rawChars = data.characters ?? [];
    if (rawChars.length === 0) {
      return NextResponse.json(
        {
          error:
            "公開キャラクターが見つかりません。ゲーム内の漫遊プロフィールでサポートキャラ・星海同行キャラを登録してください。",
        },
        { status: 404 }
      );
    }

    const response: HsrPlayerResponse = {
      uid: data.player?.uid || cleaned,
      nickname: data.player?.nickname || "開拓者",
      level: Number(data.player?.level ?? 1),
      worldLevel: Number(data.player?.world_level ?? 0),
      signature: data.player?.signature || "",
      characters: rawChars.map(parseCharacter),
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "スターレイルAPIへの接続に失敗しました。時間をおいて再度お試しください。" },
      { status: 502 }
    );
  }
}
