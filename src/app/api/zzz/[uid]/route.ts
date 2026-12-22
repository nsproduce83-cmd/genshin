import { NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import type {
  ZzzAgent,
  ZzzDisc,
  ZzzElementType,
  ZzzPlayerResponse,
  ZzzSpecialtyType,
  ZzzStatItem,
} from "@/libs/zzz/types";

type EnkaZzzProp = {
  PropertyId?: number;
  PropertyValue?: number;
  PropertyLevel?: number;
};

type EnkaZzzEquip = {
  Slot?: number;
  Equipment?: {
    Id?: number;
    Level?: number;
    MainPropertyList?: EnkaZzzProp[];
    RandomPropertyList?: EnkaZzzProp[];
  };
};

type EnkaZzzAvatar = {
  Id?: number;
  Level?: number;
  TalentLevel?: number;
  CoreSkillEnhancement?: number;
  SkillLevelList?: { Index?: number; Level?: number }[];
  Weapon?: {
    Id?: number;
    Level?: number;
    UpgradeLevel?: number;
  };
  EquippedList?: EnkaZzzEquip[];
};

type EnkaZzzResponse = {
  PlayerInfo?: {
    SocialDetail?: {
      ProfileDetail?: {
        Nickname?: string;
        Level?: number;
      };
      Desc?: string;
    };
    ShowcaseDetail?: {
      AvatarList?: EnkaZzzAvatar[];
    };
  };
};

type StoreAvatars = Record<
  string,
  {
    Name?: string;
    Rarity?: number;
    ProfessionType?: string;
    ElementTypes?: string[];
    Image?: string;
    CircleIcon?: string;
    BaseProps?: Record<string, number>;
  }
>;

type StoreWeapons = Record<
  string,
  {
    ItemName?: string;
    Rarity?: number;
    ImagePath?: string;
    Icon?: string;
    MainStat?: { PropertyId?: number; PropertyValue?: number };
  }
>;

type StoreSuits = Record<
  string,
  {
    Name?: string;
    Icon?: string;
    ImagePath?: string;
  }
>;

type HakushItem = {
  icon?: string;
  JP?: string;
  EN?: string;
  code?: string;
};

type StoreLocs = {
  ja?: Record<string, string>;
  en?: Record<string, string>;
};

type StoreEquipmentsRaw = {
  Suits?: StoreSuits;
  Items?: Record<string, { SuitId?: number; Rarity?: number }>;
} & StoreSuits;

let storeCache: {
  ts: number;
  avatars: StoreAvatars;
  weapons: StoreWeapons;
  suits: StoreSuits;
  equipItems: Record<string, { SuitId?: number; Rarity?: number }>;
  locs: Record<string, string>;
  hakushChars: Record<string, HakushItem>;
  hakushWeapons: Record<string, HakushItem>;
  hakushEquips: Record<string, HakushItem>;
} | null = null;

async function fetchJsonSafe<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url, { next: { revalidate: 21600 } });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

async function getZzzStore() {
  if (storeCache && Date.now() - storeCache.ts < 3600_000) {
    return storeCache;
  }
  const base =
    "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/zzz";
  const hakush = "https://api.hakush.in/zzz/data";
  const [
    avatars,
    weapons,
    equipRaw,
    locsAll,
    hakushChars,
    hakushWeapons,
    hakushEquips,
  ] = await Promise.all([
    fetchJsonSafe<StoreAvatars>(`${base}/avatars.json`, {}),
    fetchJsonSafe<StoreWeapons>(`${base}/weapons.json`, {}),
    fetchJsonSafe<StoreEquipmentsRaw>(`${base}/equipments.json`, {}),
    fetchJsonSafe<StoreLocs>(`${base}/locs.json`, {}),
    fetchJsonSafe<Record<string, HakushItem>>(`${hakush}/character.json`, {}),
    fetchJsonSafe<Record<string, HakushItem>>(`${hakush}/weapon.json`, {}),
    fetchJsonSafe<Record<string, HakushItem>>(`${hakush}/equipment.json`, {}),
  ]);
  const suits: StoreSuits = equipRaw.Suits ?? equipRaw;
  const equipItems = equipRaw.Items ?? {};
  const locs = { ...(locsAll.en ?? {}), ...(locsAll.ja ?? {}) };
  storeCache = {
    ts: Date.now(),
    avatars,
    weapons,
    suits,
    equipItems,
    locs,
    hakushChars,
    hakushWeapons,
    hakushEquips,
  };
  return storeCache;
}

const PROP_META: Record<
  number,
  { field: string; label: string; isPercent: boolean; scale: number }
> = {
  11101: { field: "hp", label: "基礎HP", isPercent: false, scale: 1 },
  11102: { field: "hp_pct", label: "HP%", isPercent: true, scale: 0.01 },
  11103: { field: "hp", label: "HP", isPercent: false, scale: 1 },
  12101: { field: "atk", label: "基礎攻撃力", isPercent: false, scale: 1 },
  12102: { field: "atk_pct", label: "攻撃力%", isPercent: true, scale: 0.01 },
  12103: { field: "atk", label: "攻撃力", isPercent: false, scale: 1 },
  13101: { field: "def", label: "基礎防御力", isPercent: false, scale: 1 },
  13102: { field: "def_pct", label: "防御力%", isPercent: true, scale: 0.01 },
  13103: { field: "def", label: "防御力", isPercent: false, scale: 1 },
  12202: { field: "impact_pct", label: "衝撃力%", isPercent: true, scale: 0.01 },
  20103: { field: "crit_rate", label: "会心率", isPercent: true, scale: 0.01 },
  21103: { field: "crit_dmg", label: "会心ダメージ", isPercent: true, scale: 0.01 },
  23103: { field: "pen_ratio", label: "貫通率", isPercent: true, scale: 0.01 },
  23203: { field: "pen", label: "貫通値", isPercent: false, scale: 1 },
  30502: { field: "er_pct", label: "エネルギー自動回復%", isPercent: true, scale: 0.01 },
  31203: { field: "anomaly_prof", label: "異常マスタリー", isPercent: false, scale: 1 },
  31402: { field: "anomaly_mastery", label: "異常掌握%", isPercent: true, scale: 0.01 },
  31503: { field: "phys_dmg", label: "物理属性ダメージ", isPercent: true, scale: 0.01 },
  31603: { field: "fire_dmg", label: "炎属性ダメージ", isPercent: true, scale: 0.01 },
  31703: { field: "ice_dmg", label: "氷属性ダメージ", isPercent: true, scale: 0.01 },
  31803: { field: "elec_dmg", label: "電気属性ダメージ", isPercent: true, scale: 0.01 },
  31903: { field: "ether_dmg", label: "エーテル属性ダメージ", isPercent: true, scale: 0.01 },
};

const ELEM_MAP: Record<string, { type: ZzzElementType; label: string }> = {
  Physics: { type: "Physical", label: "物理" },
  Physical: { type: "Physical", label: "物理" },
  HonedEdge: { type: "Physical", label: "凛刃" },
  Fire: { type: "Fire", label: "炎" },
  Blaze: { type: "Fire", label: "燎源" },
  Ice: { type: "Ice", label: "氷" },
  Frost: { type: "Frost", label: "霜烈" },
  IceFrost: { type: "Frost", label: "霜烈" },
  Elec: { type: "Electric", label: "電気" },
  Electric: { type: "Electric", label: "電気" },
  Ether: { type: "Ether", label: "エーテル" },
  AuricInk: { type: "AuricInk", label: "玄墨" },
  Auric: { type: "AuricInk", label: "玄墨" },
  Ink: { type: "AuricInk", label: "玄墨" },
  XuanMo: { type: "AuricInk", label: "玄墨" },
  Wind: { type: "Wind", label: "風" },
  Anemo: { type: "Wind", label: "風" },
  Gale: { type: "Wind", label: "風" },
  Lumina: { type: "Lumina", label: "流明" },
  Lumen: { type: "Lumina", label: "流明" },
  Light: { type: "Lumina", label: "流明" },
  Flux: { type: "Lumina", label: "流明" },
  Radiant: { type: "Lumina", label: "流明" },
  LiuMing: { type: "Lumina", label: "流明" },
  FlowLight: { type: "Lumina", label: "流明" },
};

const SPEC_MAP: Record<string, { type: ZzzSpecialtyType; label: string }> = {
  Attack: { type: "Attack", label: "強攻" },
  Anomaly: { type: "Anomaly", label: "異常" },
  Stun: { type: "Stun", label: "撃破" },
  Support: { type: "Support", label: "支援" },
  Defense: { type: "Defense", label: "防護" },
  Rupture: { type: "Rupture", label: "命破" },
  Sheer: { type: "Rupture", label: "命破" },
  Sharp: { type: "Sharp", label: "鋭御" },
  Vanguard: { type: "Sharp", label: "鋭御" },
  Blade: { type: "Sharp", label: "鋭御" },
  Edge: { type: "Sharp", label: "鋭御" },
};

function resolveElementInfo(
  rawKey: string | undefined,
  charName: string,
  locs: Record<string, string>
): { type: ZzzElementType; label: string } {
  if (rawKey) {
    if (ELEM_MAP[rawKey]) return ELEM_MAP[rawKey];
    const lower = rawKey.toLowerCase();
    for (const [k, v] of Object.entries(ELEM_MAP)) {
      if (k.toLowerCase() === lower) return v;
    }
    if (lower.includes("wind") || lower.includes("gale") || lower.includes("anemo")) {
      return { type: "Wind", label: "風" };
    }
    if (lower.includes("lum") || lower.includes("light") || lower.includes("radiant") || lower.includes("flux")) {
      return { type: "Lumina", label: "流明" };
    }
    if (lower.includes("ink") || lower.includes("auric") || lower.includes("xuan")) {
      return { type: "AuricInk", label: "玄墨" };
    }
    if (lower.includes("frost")) {
      return { type: "Frost", label: "霜烈" };
    }
    if (lower.includes("edge") || lower.includes("blade") || lower.includes("honed") || lower.includes("sword")) {
      return { type: "Physical", label: "凛刃" };
    }
  }
  if (charName.includes("瞬光")) return { type: "Physical", label: "凛刃" };
  if (charName.includes("レミエール")) return { type: "Lumina", label: "流明" };
  if (charName.includes("儀玄") || charName.includes("イーシェン")) {
    return { type: "AuricInk", label: "玄墨" };
  }
  if (charName.includes("雅")) return { type: "Frost", label: "霜烈" };
  if (rawKey) {
    return { type: "Unknown", label: locs[rawKey] || rawKey };
  }
  return { type: "Unknown", label: "属性" };
}

function resolveSpecialtyInfo(
  rawSpec: string | undefined,
  charName: string,
  locs: Record<string, string>
): { type: ZzzSpecialtyType; label: string } {
  if (rawSpec) {
    if (SPEC_MAP[rawSpec]) return SPEC_MAP[rawSpec];
    const lower = rawSpec.toLowerCase();
    if (lower.includes("sharp") || lower.includes("vanguard") || lower.includes("edge") || lower.includes("eigyo")) {
      return { type: "Sharp", label: "鋭御" };
    }
    if (lower.includes("rupture") || lower.includes("sheer")) {
      return { type: "Rupture", label: "命破" };
    }
  }
  if (charName.includes("瞬光")) return { type: "Attack", label: "強攻" };
  if (charName.includes("レミエール")) return { type: "Anomaly", label: "異常" };
  if (charName.includes("儀玄") || charName.includes("イーシェン")) {
    return { type: "Rupture", label: "命破" };
  }
  if (rawSpec) {
    return { type: "Unknown", label: locs[rawSpec] || rawSpec };
  }
  return { type: "Unknown", label: "特性" };
}

function proxyZzzImage(path?: string): string {
  if (!path) return "";
  const clean = path.replace(/^\/+/, "");
  return `/api/zzz/image?path=${encodeURIComponent(clean)}`;
}

function parseProp(p?: EnkaZzzProp): ZzzStatItem {
  const id = Number(p?.PropertyId ?? 0);
  const meta = PROP_META[id] ?? {
    field: `prop_${id}`,
    label: `ステ(${id})`,
    isPercent: false,
    scale: 1,
  };
  const rolls = Math.max(1, Number(p?.PropertyLevel ?? 1));
  const rawVal = Number(p?.PropertyValue ?? 0) * rolls * meta.scale;
  const value = meta.isPercent
    ? Math.round(rawVal * 10) / 10
    : Math.round(rawVal);
  return {
    propId: id,
    field: meta.field,
    label: meta.label,
    value,
    display: meta.isPercent ? `${value.toFixed(1)}%` : value.toLocaleString(),
    isPercent: meta.isPercent,
    rolls,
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
    const [res, store] = await Promise.all([
      fetch(`https://enka.network/api/zzz/uid/${cleaned}`, {
        headers: {
          "User-Agent": "NSproduceLab-ZZZ/1.0 (https://lab.nsproduce.com/zzz)",
          Accept: "application/json",
        },
        next: { revalidate: 60 },
      }),
      getZzzStore(),
    ]);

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
        { error: `Enka ZZZ APIエラー（HTTP ${res.status}）` },
        { status: res.status }
      );
    }

    const data = (await res.json()) as EnkaZzzResponse;
    const rawList = data.PlayerInfo?.ShowcaseDetail?.AvatarList ?? [];
    if (rawList.length === 0) {
      return NextResponse.json(
        {
          error:
            "公開エージェントが見つかりません。ゲーム内のプロフィール設定でエージェントを公開設定にしてください。",
        },
        { status: 404 }
      );
    }

    const agents: ZzzAgent[] = rawList.map((av) => {
      const id = Number(av.Id ?? 0);
      const meta = store.avatars[String(id)];
      const hChar = store.hakushChars[String(id)];
      const rawNameKey = meta?.Name ?? "";
      const name =
        store.locs[rawNameKey] ||
        hChar?.JP ||
        rawNameKey ||
        hChar?.EN ||
        `Agent:${id}`;
      const elemInfo = resolveElementInfo(
        meta?.ElementTypes?.[0],
        name,
        store.locs
      );
      const specInfo = resolveSpecialtyInfo(
        meta?.ProfessionType,
        name,
        store.locs
      );

      const discs: ZzzDisc[] = (av.EquippedList ?? [])
        .map((eq, idx) => {
          const slot = Number(eq.Slot ?? idx + 1);
          const d = eq.Equipment;
          const discId = Number(d?.Id ?? 0);
          const itemMeta = store.equipItems[String(discId)];
          const suitIdCandidates = [
            itemMeta?.SuitId ? String(itemMeta.SuitId) : "",
            String(Math.floor(discId / 100) * 100),
            String(Math.floor(discId / 1000) * 1000),
            String(discId),
          ].filter(Boolean);
          const suitMeta = suitIdCandidates
            .map((k) => store.suits[k])
            .find(Boolean);
          const hSuit = suitIdCandidates
            .map((k) => store.hakushEquips[k])
            .find(Boolean);
          const suitNameKey = suitMeta?.Name ?? "";
          const setName =
            store.locs[suitNameKey] ||
            hSuit?.JP ||
            suitNameKey ||
            hSuit?.EN ||
            `DiscSet`;
          const discIconPath =
            suitMeta?.Icon ||
            suitMeta?.ImagePath ||
            (hSuit?.icon ? `hakush:${hSuit.icon}` : "");

          return {
            slot,
            slotLabel: `DISC [${slot}]`,
            name: `${setName} [${slot}]`,
            setName,
            rarity: 4,
            level: Number(d?.Level ?? 0),
            iconUrl: proxyZzzImage(discIconPath),
            mainStat: parseProp(d?.MainPropertyList?.[0]),
            substats: (d?.RandomPropertyList ?? []).map((s) => parseProp(s)),
          };
        })
        .sort((a, b) => a.slot - b.slot);

      // セット集計
      const setMap = new Map<string, number>();
      for (const d of discs) {
        setMap.set(d.setName, (setMap.get(d.setName) ?? 0) + 1);
      }
      const setBonuses = Array.from(setMap.entries())
        .filter(([, c]) => c >= 2)
        .map(([n, c]) => ({ name: n, count: c >= 4 ? 4 : 2 }));

      // ディスク由来の主要ステ合算（ベース＋ディスク概算）
      let critRate = 5.0;
      let critDmg = 50.0;
      let atkPct = 0;
      let atkFlat = 0;
      let hpPct = 0;
      let hpFlat = 0;
      let defPct = 0;
      let defFlat = 0;
      let anomalyProf = 90;
      let penRatio = 0;
      let elemDmgBonus = 0;
      let elemDmgLabel = `${elemInfo.label}属性ダメージ`;

      const applyItem = (st: ZzzStatItem) => {
        if (st.field === "crit_rate") critRate += st.value;
        else if (st.field === "crit_dmg") critDmg += st.value;
        else if (st.field === "atk_pct") atkPct += st.value;
        else if (st.field === "atk") atkFlat += st.value;
        else if (st.field === "hp_pct") hpPct += st.value;
        else if (st.field === "hp") hpFlat += st.value;
        else if (st.field === "def_pct") defPct += st.value;
        else if (st.field === "def") defFlat += st.value;
        else if (st.field === "anomaly_prof") anomalyProf += st.value;
        else if (st.field === "pen_ratio") penRatio += st.value;
        else if (st.field.endsWith("_dmg") && st.value > elemDmgBonus) {
          elemDmgBonus = st.value;
          elemDmgLabel = st.label;
        }
      };

      for (const d of discs) {
        applyItem(d.mainStat);
        d.substats.forEach(applyItem);
      }

      const wRaw = av.Weapon;
      const wMeta = wRaw?.Id ? store.weapons[String(wRaw.Id)] : undefined;
      const hWeapon = wRaw?.Id ? store.hakushWeapons[String(wRaw.Id)] : undefined;
      const wNameKey = wMeta?.ItemName ?? "";
      const wName =
        store.locs[wNameKey] ||
        hWeapon?.JP ||
        wNameKey ||
        hWeapon?.EN ||
        `音動機:${wRaw?.Id ?? ""}`;
      const wIconPath =
        wMeta?.ImagePath ||
        wMeta?.Icon ||
        (hWeapon?.icon ? `hakush:${hWeapon.icon}` : "");
      const charIconPath =
        meta?.CircleIcon ||
        meta?.Image ||
        (hChar?.icon ? `hakush:${hChar.icon}` : "");
      const charPortraitPath =
        meta?.Image ||
        meta?.CircleIcon ||
        (hChar?.icon ? `hakush:${hChar.icon}` : "");

      const baseAtk = 850 + (wMeta?.MainStat?.PropertyValue ? 650 : 500);
      const baseHp = 7400;
      const baseDef = 600;

      return {
        id,
        name,
        rarity: Number(meta?.Rarity ?? 4),
        level: Number(av.Level ?? 60),
        mindscape: Number(av.TalentLevel ?? 0),
        element: elemInfo.type,
        elementLabel: elemInfo.label,
        specialty: specInfo.type,
        specialtyLabel: specInfo.label,
        iconUrl: proxyZzzImage(charIconPath),
        portraitUrl: proxyZzzImage(charPortraitPath),
        coreLevel: Number(av.CoreSkillEnhancement ?? 0),
        skillLevels: (av.SkillLevelList ?? []).slice(0, 5).map((s) => Number(s.Level ?? 1)),
        stats: {
          hp: Math.round(baseHp * (1 + hpPct / 100) + hpFlat),
          atk: Math.round(baseAtk * (1 + atkPct / 100) + atkFlat),
          def: Math.round(baseDef * (1 + defPct / 100) + defFlat),
          impact: 95,
          critRate: Math.round(critRate * 10) / 10,
          critDmg: Math.round(critDmg * 10) / 10,
          anomalyMastery: 110,
          anomalyProficiency: Math.round(anomalyProf),
          penRatio: Math.round(penRatio * 10) / 10,
          energyRegen: 1.2,
          elemDmgBonus: Math.round(elemDmgBonus * 10) / 10,
          elemDmgLabel,
        },
        weapon: wRaw?.Id
          ? {
              id: Number(wRaw.Id),
              name: wName,
              rarity: Number(wMeta?.Rarity ?? 4),
              level: Number(wRaw.Level ?? 1),
              star: Number(wRaw.UpgradeLevel ?? 1),
              iconUrl: proxyZzzImage(wIconPath),
              mainStatLabel: "音動機",
              mainStatValue: `Lv.${wRaw.Level ?? 1}`,
            }
          : null,
        discs,
        setBonuses,
      };
    });

    const response: ZzzPlayerResponse = {
      uid: cleaned,
      nickname:
        data.PlayerInfo?.SocialDetail?.ProfileDetail?.Nickname || "プロキシ",
      level: Number(data.PlayerInfo?.SocialDetail?.ProfileDetail?.Level ?? 1),
      signature: data.PlayerInfo?.SocialDetail?.Desc || "",
      agents,
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "ZZZ APIへの接続に失敗しました。時間をおいて再度お試しください。" },
      { status: 502 }
    );
  }
}
