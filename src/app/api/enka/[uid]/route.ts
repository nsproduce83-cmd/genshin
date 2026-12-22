import { NextRequest, NextResponse } from "next/server";
import { guardSameOrigin } from "@/libs/security/originGuard";
import type {
  ArtifactSlot,
  ElementType,
  GenshinArtifact,
  GenshinCharacter,
  GenshinPlayerResponse,
  GenshinWeapon,
  StatItem,
} from "@/libs/genshin/types";

const ENKA_CHAR_URL =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/characters.json";
const ENKA_LOC_URL =
  "https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/loc.json";
const YATTA_AVATAR_URL = "https://gi.yatta.moe/api/v2/jp/avatar";
const YATTA_WEAPON_URL = "https://gi.yatta.moe/api/v2/jp/weapon";
const YATTA_RELIQUARY_URL = "https://gi.yatta.moe/api/v2/jp/reliquary";

type EnkaCharMeta = {
  Element?: string;
  SideIconName?: string;
  NameTextMapHash?: string | number;
  SkillOrder?: number[];
  Skills?: Record<string, string>;
  Consts?: string[];
};

type YattaAvatarMeta = {
  id?: string | number;
  name?: string;
  element?: string;
  icon?: string;
};

type CachedDictionaries = {
  characters: Record<string, EnkaCharMeta>;
  jaLoc: Record<string, string>;
  yattaAvatars: Record<string, YattaAvatarMeta>;
  yattaWeaponByIcon: Record<string, string>;
  yattaReliquaryBySetId: Record<string, string>;
  fetchedAt: number;
};

let dictCache: CachedDictionaries | null = null;
const DICT_TTL_MS = 6 * 60 * 60 * 1000;

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "NSproduceLab/1.0" },
      next: { revalidate: 21600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function getEnkaDictionaries(): Promise<CachedDictionaries> {
  if (dictCache && Date.now() - dictCache.fetchedAt < DICT_TTL_MS) {
    return dictCache;
  }

  const [charactersRaw, locRaw, yattaAvRaw, yattaWpRaw, yattaRelRaw] =
    await Promise.all([
      fetchJsonSafe<Record<string, EnkaCharMeta>>(ENKA_CHAR_URL),
      fetchJsonSafe<{ ja?: Record<string, string> }>(ENKA_LOC_URL),
      fetchJsonSafe<{ data?: { items?: Record<string, YattaAvatarMeta> } }>(
        YATTA_AVATAR_URL
      ),
      fetchJsonSafe<{
        data?: { items?: Record<string, { name?: string; icon?: string }> };
      }>(YATTA_WEAPON_URL),
      fetchJsonSafe<{
        data?: { items?: Record<string, { id?: string | number; name?: string }> };
      }>(YATTA_RELIQUARY_URL),
    ]);

  if (!charactersRaw && !yattaAvRaw) {
    throw new Error("キャラクターマスターデータの取得に失敗しました。");
  }

  const yattaWeaponByIcon: Record<string, string> = {};
  for (const item of Object.values(yattaWpRaw?.data?.items ?? {})) {
    if (item?.icon && item?.name) {
      yattaWeaponByIcon[item.icon] = item.name;
    }
  }

  const yattaReliquaryBySetId: Record<string, string> = {};
  for (const [key, item] of Object.entries(yattaRelRaw?.data?.items ?? {})) {
    if (item?.name) {
      yattaReliquaryBySetId[String(item.id ?? key)] = item.name;
    }
  }

  dictCache = {
    characters: charactersRaw ?? {},
    jaLoc: locRaw?.ja ?? {},
    yattaAvatars: yattaAvRaw?.data?.items ?? {},
    yattaWeaponByIcon,
    yattaReliquaryBySetId,
    fetchedAt: Date.now(),
  };

  return dictCache;
}

const PROP_META: Record<string, { label: string; isPercent: boolean }> = {
  FIGHT_PROP_HP: { label: "HP", isPercent: false },
  FIGHT_PROP_HP_PERCENT: { label: "HP%", isPercent: true },
  FIGHT_PROP_ATTACK: { label: "攻撃力", isPercent: false },
  FIGHT_PROP_ATTACK_PERCENT: { label: "攻撃力%", isPercent: true },
  FIGHT_PROP_DEFENSE: { label: "防御力", isPercent: false },
  FIGHT_PROP_DEFENSE_PERCENT: { label: "防御力%", isPercent: true },
  FIGHT_PROP_CRITICAL: { label: "会心率", isPercent: true },
  FIGHT_PROP_CRITICAL_HURT: { label: "会心ダメージ", isPercent: true },
  FIGHT_PROP_CHARGE_EFFICIENCY: { label: "元素チャージ効率", isPercent: true },
  FIGHT_PROP_ELEMENT_MASTERY: { label: "元素熟知", isPercent: false },
  FIGHT_PROP_HEAL_ADD: { label: "与える治療効果", isPercent: true },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { label: "物理ダメージ", isPercent: true },
  FIGHT_PROP_FIRE_ADD_HURT: { label: "炎元素ダメージ", isPercent: true },
  FIGHT_PROP_WATER_ADD_HURT: { label: "水元素ダメージ", isPercent: true },
  FIGHT_PROP_ELEC_ADD_HURT: { label: "雷元素ダメージ", isPercent: true },
  FIGHT_PROP_ICE_ADD_HURT: { label: "氷元素ダメージ", isPercent: true },
  FIGHT_PROP_WIND_ADD_HURT: { label: "風元素ダメージ", isPercent: true },
  FIGHT_PROP_ROCK_ADD_HURT: { label: "岩元素ダメージ", isPercent: true },
  FIGHT_PROP_GRASS_ADD_HURT: { label: "草元素ダメージ", isPercent: true },
};

const SLOT_LABELS: Record<ArtifactSlot, string> = {
  EQUIP_BRACER: "生の花",
  EQUIP_NECKLACE: "死の羽",
  EQUIP_SHOES: "時の砂",
  EQUIP_RING: "空の杯",
  EQUIP_DRESS: "理の冠",
};

const SLOT_ORDER: ArtifactSlot[] = [
  "EQUIP_BRACER",
  "EQUIP_NECKLACE",
  "EQUIP_SHOES",
  "EQUIP_RING",
  "EQUIP_DRESS",
];

function mapElement(raw?: string): ElementType {
  switch (raw) {
    case "Fire":
      return "Pyro";
    case "Water":
      return "Hydro";
    case "Electric":
      return "Electro";
    case "Ice":
      return "Cryo";
    case "Wind":
      return "Anemo";
    case "Rock":
      return "Geo";
    case "Grass":
      return "Dendro";
    default:
      return "Unknown";
  }
}

function toStatItem(propId: string, value: number): StatItem {
  const meta = PROP_META[propId] ?? { label: propId, isPercent: false };
  return {
    propId,
    label: meta.label,
    value: Math.round(value * 10) / 10,
    isPercent: meta.isPercent,
  };
}

/** 原神 ★5 / ★4 聖遺物 appendPropIdList → サブステ種別・伸び幅（公式ReliquaryAffixテーブル） */
const RELIC_ROLL_MAP: Record<number, { propId: string; value: number }> = {
  // ★5 聖遺物 (501xxx)
  501021: { propId: "FIGHT_PROP_HP", value: 209 },
  501022: { propId: "FIGHT_PROP_HP", value: 239 },
  501023: { propId: "FIGHT_PROP_HP", value: 269 },
  501024: { propId: "FIGHT_PROP_HP", value: 299 },
  501031: { propId: "FIGHT_PROP_HP_PERCENT", value: 4.1 },
  501032: { propId: "FIGHT_PROP_HP_PERCENT", value: 4.7 },
  501033: { propId: "FIGHT_PROP_HP_PERCENT", value: 5.3 },
  501034: { propId: "FIGHT_PROP_HP_PERCENT", value: 5.8 },
  501051: { propId: "FIGHT_PROP_ATTACK", value: 14 },
  501052: { propId: "FIGHT_PROP_ATTACK", value: 16 },
  501053: { propId: "FIGHT_PROP_ATTACK", value: 18 },
  501054: { propId: "FIGHT_PROP_ATTACK", value: 19 },
  501061: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 4.1 },
  501062: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 4.7 },
  501063: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 5.3 },
  501064: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 5.8 },
  501081: { propId: "FIGHT_PROP_DEFENSE", value: 16 },
  501082: { propId: "FIGHT_PROP_DEFENSE", value: 19 },
  501083: { propId: "FIGHT_PROP_DEFENSE", value: 21 },
  501084: { propId: "FIGHT_PROP_DEFENSE", value: 23 },
  501091: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 5.1 },
  501092: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 5.8 },
  501093: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 6.6 },
  501094: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 7.3 },
  501201: { propId: "FIGHT_PROP_CRITICAL", value: 2.7 },
  501202: { propId: "FIGHT_PROP_CRITICAL", value: 3.1 },
  501203: { propId: "FIGHT_PROP_CRITICAL", value: 3.5 },
  501204: { propId: "FIGHT_PROP_CRITICAL", value: 3.9 },
  501221: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 5.4 },
  501222: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 6.2 },
  501223: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 7.0 },
  501224: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 7.8 },
  501231: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 4.5 },
  501232: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 5.2 },
  501233: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 5.8 },
  501234: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 6.5 },
  501241: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 16 },
  501242: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 19 },
  501243: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 21 },
  501244: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 23 },
  // ★4 聖遺物 (401xxx)
  401021: { propId: "FIGHT_PROP_HP", value: 167 },
  401022: { propId: "FIGHT_PROP_HP", value: 191 },
  401023: { propId: "FIGHT_PROP_HP", value: 215 },
  401024: { propId: "FIGHT_PROP_HP", value: 239 },
  401031: { propId: "FIGHT_PROP_HP_PERCENT", value: 3.3 },
  401032: { propId: "FIGHT_PROP_HP_PERCENT", value: 3.7 },
  401033: { propId: "FIGHT_PROP_HP_PERCENT", value: 4.2 },
  401034: { propId: "FIGHT_PROP_HP_PERCENT", value: 4.7 },
  401051: { propId: "FIGHT_PROP_ATTACK", value: 11 },
  401052: { propId: "FIGHT_PROP_ATTACK", value: 12 },
  401053: { propId: "FIGHT_PROP_ATTACK", value: 14 },
  401054: { propId: "FIGHT_PROP_ATTACK", value: 16 },
  401061: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 3.3 },
  401062: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 3.7 },
  401063: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 4.2 },
  401064: { propId: "FIGHT_PROP_ATTACK_PERCENT", value: 4.7 },
  401081: { propId: "FIGHT_PROP_DEFENSE", value: 13 },
  401082: { propId: "FIGHT_PROP_DEFENSE", value: 15 },
  401083: { propId: "FIGHT_PROP_DEFENSE", value: 17 },
  401084: { propId: "FIGHT_PROP_DEFENSE", value: 19 },
  401091: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 4.1 },
  401092: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 4.7 },
  401093: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 5.3 },
  401094: { propId: "FIGHT_PROP_DEFENSE_PERCENT", value: 5.8 },
  401201: { propId: "FIGHT_PROP_CRITICAL", value: 2.2 },
  401202: { propId: "FIGHT_PROP_CRITICAL", value: 2.5 },
  401203: { propId: "FIGHT_PROP_CRITICAL", value: 2.8 },
  401204: { propId: "FIGHT_PROP_CRITICAL", value: 3.1 },
  401221: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 4.4 },
  401222: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 5.0 },
  401223: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 5.6 },
  401224: { propId: "FIGHT_PROP_CRITICAL_HURT", value: 6.2 },
  401231: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 3.6 },
  401232: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 4.1 },
  401233: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 4.7 },
  401234: { propId: "FIGHT_PROP_CHARGE_EFFICIENCY", value: 5.2 },
  401241: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 13 },
  401242: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 15 },
  401243: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 17 },
  401244: { propId: "FIGHT_PROP_ELEMENT_MASTERY", value: 19 },
};

function extractElemDmg(
  fightPropMap: Record<string, number>,
  element: ElementType
): { value: number; label: string } {
  const mapByElement: Partial<
    Record<ElementType, { key: string; label: string }>
  > = {
    Pyro: { key: "40", label: "炎元素ダメージ" },
    Electro: { key: "41", label: "雷元素ダメージ" },
    Hydro: { key: "42", label: "水元素ダメージ" },
    Dendro: { key: "43", label: "草元素ダメージ" },
    Anemo: { key: "44", label: "風元素ダメージ" },
    Geo: { key: "45", label: "岩元素ダメージ" },
    Cryo: { key: "46", label: "氷元素ダメージ" },
  };
  const target = mapByElement[element];
  if (target) {
    return {
      value: Math.round((fightPropMap[target.key] ?? 0) * 1000) / 10,
      label: target.label,
    };
  }
  return {
    value: Math.round((fightPropMap["30"] ?? 0) * 1000) / 10,
    label: "物理ダメージ",
  };
}

type EnkaRawResponse = {
  playerInfo?: {
    nickname?: string;
    level?: number;
    worldLevel?: number;
    signature?: string;
  };
  ttl?: number;
  avatarInfoList?: Array<{
    avatarId: number;
    skillDepotId?: number;
    propMap?: Record<string, { val?: string }>;
    talentIdList?: number[];
    fetterInfo?: { expLevel?: number };
    skillLevelMap?: Record<string, number>;
    fightPropMap?: Record<string, number>;
    equipList?: Array<{
      weapon?: {
        level?: number;
        affixMap?: Record<string, number>;
      };
      reliquary?: {
        level?: number;
        appendPropIdList?: number[];
      };
      flat?: {
        itemType?: string;
        nameTextMapHash?: string;
        setNameTextMapHash?: string;
        rankLevel?: number;
        icon?: string;
        equipType?: string;
        weaponStats?: Array<{ appendPropId: string; statValue: number }>;
        reliquaryMainstat?: { mainPropId: string; statValue: number };
        reliquarySubstats?: Array<{ appendPropId: string; statValue: number }>;
      };
    }>;
  }>;
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  const blocked = guardSameOrigin(req);
  if (blocked) return blocked;

  const { uid } = await context.params;
  const cleanUid = uid.trim();

  if (!/^\d{9,10}$/.test(cleanUid)) {
    return NextResponse.json(
      { error: "UID は9〜10桁の半角数字で入力してください。" },
      { status: 400 }
    );
  }

  try {
    const [enkaRes, dicts] = await Promise.all([
      fetch(`https://enka.network/api/uid/${cleanUid}/`, {
        headers: {
          "User-Agent": "NSproduceLab/1.0 (https://lab.nsproduce.com)",
          Accept: "application/json",
        },
        next: { revalidate: 60 },
      }),
      getEnkaDictionaries(),
    ]);

    if (!enkaRes.ok) {
      const errorMap: Record<number, string> = {
        400: "UID の形式が正しくありません。",
        404: "該当するプレイヤーが見つかりませんでした。",
        424: "原神のゲームメンテナンス中のため取得できません。",
        429: "アクセスが集中しています。少し時間を置いて再度お試しください。",
        500: "Enka.Network サーバーで一時的なエラーが発生しています。",
        503: "Enka.Network が一時的に利用できません。",
      };
      return NextResponse.json(
        {
          error:
            errorMap[enkaRes.status] ||
            `データ取得に失敗しました（ステータス: ${enkaRes.status}）`,
        },
        { status: enkaRes.status === 404 ? 404 : 502 }
      );
    }

    const raw = (await enkaRes.json()) as EnkaRawResponse;
    const avatarList = raw.avatarInfoList ?? [];

    if (avatarList.length === 0) {
      return NextResponse.json(
        {
          error:
            "キャラクター詳細が非公開になっています。原神ゲーム内のプロフィール設定で「キャラクター詳細を公開」をオンにしてください。",
        },
        { status: 404 }
      );
    }

    const characters: GenshinCharacter[] = await Promise.all(
      avatarList.map(async (av) => {
      const depotKey = av.skillDepotId
        ? `${av.avatarId}-${av.skillDepotId}`
        : String(av.avatarId);
      const charMeta =
        dicts.characters[depotKey] ?? dicts.characters[String(av.avatarId)];
      const yattaMeta = dicts.yattaAvatars[String(av.avatarId)];

      const nameHash = charMeta?.NameTextMapHash
        ? String(charMeta.NameTextMapHash)
        : "";
      const name =
        (nameHash && dicts.jaLoc[nameHash]) ||
        yattaMeta?.name ||
        `ID:${av.avatarId}`;
      const element = mapElement(charMeta?.Element ?? yattaMeta?.element);

      const enkaIconName = charMeta?.SideIconName
        ? charMeta.SideIconName.replace("UI_AvatarIcon_Side_", "UI_AvatarIcon_")
        : "";
      const iconName = enkaIconName || yattaMeta?.icon || "";
      const iconUrl = iconName
        ? `/api/enka/image?url=${encodeURIComponent(
            `https://enka.network/ui/${iconName}.png`
          )}`
        : "";

      const level = Number(av.propMap?.["4001"]?.val ?? 1);
      const constellation = av.talentIdList?.length ?? 0;
      const friendship = av.fetterInfo?.expLevel ?? 1;

      const skillOrder = charMeta?.SkillOrder ?? [];
      const skillMap = av.skillLevelMap ?? {};
      const talents =
        skillOrder.length > 0
          ? skillOrder.slice(0, 3).map((id) => skillMap[String(id)] ?? 1)
          : Object.values(skillMap).slice(0, 3);

      const toEnkaImg = (name?: string) =>
        name
          ? `/api/enka/image?url=${encodeURIComponent(
              `https://enka.network/ui/${name}.png`
            )}`
          : "";

      let talentIcons =
        skillOrder.length > 0 && charMeta?.Skills
          ? skillOrder
              .slice(0, 3)
              .map((id) => toEnkaImg(charMeta.Skills?.[String(id)]))
              .filter(Boolean)
          : [];

      let constellationIcons = (charMeta?.Consts ?? [])
        .slice(0, 6)
        .map((name) => toEnkaImg(name))
        .filter(Boolean);

      // Enka の characters.json に未登録の新キャラは Yatta 詳細APIから凸＆天賦アイコンを取得
      if (constellationIcons.length === 0 || talentIcons.length === 0) {
        const yattaDetail = await fetchJsonSafe<{
          data?: {
            constellation?: Record<string, { icon?: string }>;
            talent?: Record<string, { icon?: string; type?: number }>;
          };
        }>(`https://gi.yatta.moe/api/v2/jp/avatar/${av.avatarId}`);
        if (constellationIcons.length === 0 && yattaDetail?.data?.constellation) {
          constellationIcons = Object.entries(yattaDetail.data.constellation)
            .sort(([a], [b]) => Number(a) - Number(b))
            .slice(0, 6)
            .map(([, item]) => toEnkaImg(item?.icon))
            .filter(Boolean);
        }
        if (talentIcons.length === 0 && yattaDetail?.data?.talent) {
          talentIcons = Object.entries(yattaDetail.data.talent)
            .filter(([, item]) => item?.type === 0 || item?.type === 1)
            .sort(([a], [b]) => Number(a) - Number(b))
            .slice(0, 3)
            .map(([, item]) => toEnkaImg(item?.icon))
            .filter(Boolean);
        }
      }

      const fp = av.fightPropMap ?? {};
      const elemDmg = extractElemDmg(fp, element);

      let weapon: GenshinWeapon | null = null;
      const artifacts: GenshinArtifact[] = [];
      const setCountMap = new Map<string, number>();

      for (const eq of av.equipList ?? []) {
        const flat = eq.flat;
        if (!flat) continue;

        if (flat.itemType === "ITEM_WEAPON" && eq.weapon) {
          const wName =
            (flat.nameTextMapHash && dicts.jaLoc[flat.nameTextMapHash]) ||
            (flat.icon && dicts.yattaWeaponByIcon[flat.icon]) ||
            "武器";
          const stats = flat.weaponStats ?? [];
          const baseAtk = stats[0]?.statValue ?? 0;
          const sub = stats[1]
            ? toStatItem(stats[1].appendPropId, stats[1].statValue)
            : undefined;
          const affixVals = Object.values(eq.weapon.affixMap ?? {});
          const refinement = (affixVals[0] ?? 0) + 1;

          weapon = {
            name: wName,
            iconUrl: flat.icon
              ? `/api/enka/image?url=${encodeURIComponent(
                  `https://enka.network/ui/${flat.icon}.png`
                )}`
              : "",
            level: eq.weapon.level ?? 1,
            refinement,
            rarity: flat.rankLevel ?? 4,
            baseAtk: Math.round(baseAtk),
            subStat: sub,
          };
        } else if (flat.itemType === "ITEM_RELIQUARY" && eq.reliquary) {
          const slot = flat.equipType as ArtifactSlot;
          if (!SLOT_LABELS[slot]) continue;

          const relicSetMatch = flat.icon?.match(/UI_RelicIcon_(\d+)_/);
          const relicSetId = relicSetMatch?.[1] ?? "";

          const aName =
            (flat.nameTextMapHash && dicts.jaLoc[flat.nameTextMapHash]) ||
            SLOT_LABELS[slot];
          const setName =
            (flat.setNameTextMapHash && dicts.jaLoc[flat.setNameTextMapHash]) ||
            (relicSetId && dicts.yattaReliquaryBySetId[relicSetId]) ||
            "聖遺物";

          setCountMap.set(setName, (setCountMap.get(setName) ?? 0) + 1);

          const mainStat = flat.reliquaryMainstat
            ? toStatItem(
                flat.reliquaryMainstat.mainPropId,
                flat.reliquaryMainstat.statValue
              )
            : { propId: "", label: "-", value: 0, isPercent: false };

          const rollsByProp = new Map<string, number[]>();
          for (const rollId of eq.reliquary.appendPropIdList ?? []) {
            const r = RELIC_ROLL_MAP[rollId];
            if (!r) continue;
            const arr = rollsByProp.get(r.propId) ?? [];
            arr.push(r.value);
            rollsByProp.set(r.propId, arr);
          }

          const substats = (flat.reliquarySubstats ?? []).map((s) => {
            const item = toStatItem(s.appendPropId, s.statValue);
            const rolls = rollsByProp.get(s.appendPropId);
            if (rolls && rolls.length > 0) {
              rolls.sort((a, b) => a - b);
              item.rolls = rolls;
            }
            return item;
          });

          artifacts.push({
            slot,
            slotLabel: SLOT_LABELS[slot],
            name: aName,
            setName,
            iconUrl: flat.icon
              ? `/api/enka/image?url=${encodeURIComponent(
                  `https://enka.network/ui/${flat.icon}.png`
                )}`
              : "",
            level: Math.max(0, (eq.reliquary.level ?? 1) - 1),
            rarity: flat.rankLevel ?? 5,
            mainStat,
            substats,
          });
        }
      }

      artifacts.sort(
        (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)
      );

      const setBonuses = Array.from(setCountMap.entries())
        .filter(([, count]) => count >= 2)
        .map(([setName, count]) => ({
          name: setName,
          count: count >= 4 ? 4 : 2,
        }));

      return {
        avatarId: av.avatarId,
        name,
        element,
        level,
        constellation,
        friendship,
        iconUrl,
        talents,
        talentIcons,
        constellationIcons,
        stats: {
          maxHp: Math.round(fp["2000"] ?? 0),
          baseHp: Math.round(fp["1"] ?? 0),
          atk: Math.round(fp["2001"] ?? 0),
          baseAtk: Math.round(fp["4"] ?? 0),
          def: Math.round(fp["2002"] ?? 0),
          baseDef: Math.round(fp["7"] ?? 0),
          em: Math.round(fp["28"] ?? 0),
          critRate: Math.round((fp["20"] ?? 0) * 1000) / 10,
          critDmg: Math.round((fp["22"] ?? 0) * 1000) / 10,
          er: Math.round((fp["23"] ?? 1) * 1000) / 10,
          elemDmgBonus: elemDmg.value,
          elemDmgLabel: elemDmg.label,
        },
        weapon,
        artifacts,
        setBonuses,
      };
      })
    );

    const response: GenshinPlayerResponse = {
      uid: cleanUid,
      nickname: raw.playerInfo?.nickname || "旅人",
      level: raw.playerInfo?.level ?? 0,
      worldLevel: raw.playerInfo?.worldLevel ?? 0,
      signature: raw.playerInfo?.signature || "",
      ttl: raw.ttl ?? 60,
      characters,
    };

    return NextResponse.json(response);
  } catch (err) {
    console.error("Enka API proxy error:", err);
    return NextResponse.json(
      {
        error:
          "通信中にエラーが発生しました。時間をおいて再度お試しください。",
      },
      { status: 500 }
    );
  }
}
