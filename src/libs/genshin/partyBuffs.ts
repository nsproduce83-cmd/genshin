import type { GenshinCharacter, ScalingStat } from "./types";

export type PartyBuffSource = {
  source: string;
  category: "resonance" | "character" | "artifact" | "weapon";
  effect: string;
};

export type PartyBuffSummary = {
  /** 1番目キャラの参照ステータスに対応する追加固定値バフ */
  extraFlatBuff: number;
  /** 1番目キャラの参照ステータスに対応する追加%バフ */
  extraPercentBuff: number;
  /** 各ステータス別のバフ合計（現在ステータスとの比較表示用） */
  atkFlat: number;
  atkPct: number;
  hpPct: number;
  defFlat: number;
  defPct: number;
  emFlat: number;
  critRate: number;
  critDmg: number;
  dmgBonus: number;
  resShred: number;
  defShred: number;
  sources: PartyBuffSource[];
};

const SWIRLABLE_ELEMENTS = new Set(["Pyro", "Hydro", "Electro", "Cryo"]);

function get4pcSetNames(mate: GenshinCharacter): string[] {
  const fromBonuses = (mate.setBonuses ?? [])
    .filter((b) => b.count >= 4)
    .map((b) => b.name);
  if (fromBonuses.length > 0) return fromBonuses;

  // setBonuses が未設定の場合のフォールバック（artifacts から4セットを集計）
  const counts = new Map<string, number>();
  for (const art of mate.artifacts ?? []) {
    if (!art.setName) continue;
    counts.set(art.setName, (counts.get(art.setName) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, c]) => c >= 4)
    .map(([name]) => name);
}

/**
 * 編成メンバー（先頭がメイン／1番目キャラ）から、
 * 元素共鳴・2〜4番目キャラの固有バフ/デバフ・装備聖遺物4セット・サポート武器を集計し、
 * 1番目キャラに適用される理論値バフ/デバフを算出する。
 */
export function computePartyBuffsForMain(
  members: GenshinCharacter[],
  scalingStat: ScalingStat
): PartyBuffSummary {
  const result: PartyBuffSummary = {
    extraFlatBuff: 0,
    extraPercentBuff: 0,
    atkFlat: 0,
    atkPct: 0,
    hpPct: 0,
    defFlat: 0,
    defPct: 0,
    emFlat: 0,
    critRate: 0,
    critDmg: 0,
    dmgBonus: 0,
    resShred: 0,
    defShred: 0,
    sources: [],
  };

  if (members.length === 0) return result;

  const main = members[0];
  const teammates = members.slice(1);

  // 1. 元素共鳴（編成全体）
  const elemCounts: Record<string, number> = {};
  for (const m of members) {
    elemCounts[m.element] = (elemCounts[m.element] ?? 0) + 1;
  }
  const uniqueElemCount = Object.keys(elemCounts).length;

  if ((elemCounts.Pyro ?? 0) >= 2) {
    result.atkPct += 25;
    result.sources.push({
      source: "炎元素共鳴",
      category: "resonance",
      effect: "攻撃力 +25%",
    });
  }
  if ((elemCounts.Hydro ?? 0) >= 2) {
    result.hpPct += 25;
    result.sources.push({
      source: "水元素共鳴",
      category: "resonance",
      effect: "HP上限 +25%",
    });
  }
  if ((elemCounts.Geo ?? 0) >= 2) {
    result.dmgBonus += 15;
    if (main.element === "Geo") {
      result.resShred += 20;
      result.sources.push({
        source: "岩元素共鳴",
        category: "resonance",
        effect: "ダメバフ +15% / 岩耐性 -20%",
      });
    } else {
      result.sources.push({
        source: "岩元素共鳴",
        category: "resonance",
        effect: "シールド時ダメバフ +15%",
      });
    }
  }
  if ((elemCounts.Cryo ?? 0) >= 2) {
    result.critRate += 15;
    result.sources.push({
      source: "氷元素共鳴",
      category: "resonance",
      effect: "会心率 +15%（氷付着時）",
    });
  }
  if ((elemCounts.Dendro ?? 0) >= 2) {
    result.emFlat += 80;
    result.sources.push({
      source: "草元素共鳴",
      category: "resonance",
      effect: "元素熟知 +80（反応発動想定）",
    });
  }

  // 2. 2〜4番目キャラの装備聖遺物4セット（同名セットは重複不可）
  const appliedSets = new Set<string>();
  for (const mate of teammates) {
    const sets = get4pcSetNames(mate);
    for (const rawName of sets) {
      const lower = rawName.toLowerCase();

      if (
        (rawName.includes("翠緑") || lower.includes("viridescent")) &&
        SWIRLABLE_ELEMENTS.has(main.element) &&
        !appliedSets.has("vv")
      ) {
        appliedSets.add("vv");
        result.resShred += 40;
        result.sources.push({
          source: `${mate.name}・翠緑の影(4)`,
          category: "artifact",
          effect: "対応元素耐性 -40%",
        });
      } else if (
        (rawName.includes("旧貴族") || lower.includes("noblesse")) &&
        !appliedSets.has("noblesse")
      ) {
        appliedSets.add("noblesse");
        result.atkPct += 20;
        result.sources.push({
          source: `${mate.name}・旧貴族(4)`,
          category: "artifact",
          effect: "攻撃力 +20%",
        });
      } else if (
        (rawName.includes("千岩") || lower.includes("millelith")) &&
        !appliedSets.has("tom")
      ) {
        appliedSets.add("tom");
        result.atkPct += 20;
        result.sources.push({
          source: `${mate.name}・千岩牢固(4)`,
          category: "artifact",
          effect: "攻撃力 +20%",
        });
      } else if (
        (rawName.includes("絵巻") || lower.includes("cinder city")) &&
        !appliedSets.has("scroll")
      ) {
        appliedSets.add("scroll");
        result.dmgBonus += 40;
        result.sources.push({
          source: `${mate.name}・絵巻(4)`,
          category: "artifact",
          effect: "元素ダメバフ +40%",
        });
      } else if (
        (rawName.includes("深林") || lower.includes("deepwood")) &&
        main.element === "Dendro" &&
        !appliedSets.has("deepwood")
      ) {
        appliedSets.add("deepwood");
        result.resShred += 30;
        result.sources.push({
          source: `${mate.name}・深林の記憶(4)`,
          category: "artifact",
          effect: "草元素耐性 -30%",
        });
      } else if (
        (rawName.includes("教官") || lower.includes("instructor")) &&
        !appliedSets.has("instructor")
      ) {
        appliedSets.add("instructor");
        result.emFlat += 120;
        result.sources.push({
          source: `${mate.name}・教官(4)`,
          category: "artifact",
          effect: "元素熟知 +120",
        });
      } else if (
        (rawName.includes("磐岩") || lower.includes("archaic petra")) &&
        SWIRLABLE_ELEMENTS.has(main.element) &&
        !appliedSets.has("petra")
      ) {
        appliedSets.add("petra");
        result.dmgBonus += 35;
        result.sources.push({
          source: `${mate.name}・悠久の磐岩(4)`,
          category: "artifact",
          effect: "元素ダメバフ +35%",
        });
      } else if (
        (rawName.includes("月を紡ぐ") || rawName.includes("夜の歌")) &&
        !appliedSets.has("silken_moon")
      ) {
        appliedSets.add("silken_moon");
        result.emFlat += 120;
        result.sources.push({
          source: `${mate.name}・月を紡ぐ夜の歌(4)`,
          category: "artifact",
          effect: "チーム熟知 +120",
        });
      }
    }
  }

  // 3. 2〜4番目キャラの装備サポート武器
  const appliedWeapons = new Set<string>();
  for (const mate of teammates) {
    const wName = mate.weapon?.name ?? "";
    const wLower = wName.toLowerCase();
    if (!wName) continue;

    if (
      (wName.includes("龍殺し") || wLower.includes("thrilling tales")) &&
      !appliedWeapons.has("ttds")
    ) {
      appliedWeapons.add("ttds");
      result.atkPct += 48;
      result.sources.push({
        source: `${mate.name}・龍殺し`,
        category: "weapon",
        effect: "攻撃力 +48%",
      });
    } else if (
      (wName.includes("終焉") || wLower.includes("elegy")) &&
      !appliedWeapons.has("elegy")
    ) {
      appliedWeapons.add("elegy");
      result.atkPct += 20;
      result.emFlat += 100;
      result.sources.push({
        source: `${mate.name}・終焉を嘆く詩`,
        category: "weapon",
        effect: "攻撃力 +20% / 熟知 +100",
      });
    } else if (
      (wName.includes("蒼古") || wLower.includes("freedom-sworn")) &&
      !appliedWeapons.has("freedom")
    ) {
      appliedWeapons.add("freedom");
      result.atkPct += 20;
      result.dmgBonus += 16;
      result.sources.push({
        source: `${mate.name}・蒼古`,
        category: "weapon",
        effect: "攻撃力 +20% / 通常重撃等 +16%",
      });
    } else if (
      (wName.includes("岩峰を巡る歌") || wLower.includes("peak patrol")) &&
      !appliedWeapons.has("peak")
    ) {
      appliedWeapons.add("peak");
      result.dmgBonus += 25.6;
      result.sources.push({
        source: `${mate.name}・岩峰を巡る歌`,
        category: "weapon",
        effect: "全元素ダメ +25.6%",
      });
    } else if (
      (wName.includes("祭星者") || wLower.includes("starcaller")) &&
      !appliedWeapons.has("starcaller")
    ) {
      appliedWeapons.add("starcaller");
      result.dmgBonus += 28;
      result.sources.push({
        source: `${mate.name}・祭星者の眺め`,
        category: "weapon",
        effect: "ダメバフ +28%",
      });
    } else if (
      (wName.includes("千夜に浮かぶ夢") || wLower.includes("floating dreams")) &&
      !appliedWeapons.has("floating")
    ) {
      appliedWeapons.add("floating");
      result.emFlat += 40;
      result.sources.push({
        source: `${mate.name}・千夜に浮かぶ夢`,
        category: "weapon",
        effect: "元素熟知 +40",
      });
    } else if (
      (wName.includes("聖顕の鍵") || wLower.includes("khaj-nisut")) &&
      !appliedWeapons.has("khaj")
    ) {
      appliedWeapons.add("khaj");
      const emBonus = Math.round(mate.stats.maxHp * 0.002);
      result.emFlat += emBonus;
      result.sources.push({
        source: `${mate.name}・聖顕の鍵`,
        category: "weapon",
        effect: `元素熟知 +${emBonus}`,
      });
    } else if (
      (wName.includes("鶴鳴の余韻") || wLower.includes("crane")) &&
      !appliedWeapons.has("crane")
    ) {
      appliedWeapons.add("crane");
      result.dmgBonus += 28;
      result.sources.push({
        source: `${mate.name}・鶴鳴の余韻`,
        category: "weapon",
        effect: "落下ダメ +28%",
      });
    } else if (
      (wName.includes("香韻の奏者") || wLower.includes("symphonist")) &&
      !appliedWeapons.has("symphonist")
    ) {
      appliedWeapons.add("symphonist");
      result.atkPct += 32;
      result.sources.push({
        source: `${mate.name}・香韻の奏者`,
        category: "weapon",
        effect: "治療時攻撃力 +32%",
      });
    }
  }

  // 4. 2〜4番目キャラの固有バフ・デバフ（実ステータス＆凸数を参照した理論値）
  const isPyroElectroOnly = members.every(
    (m) => m.element === "Pyro" || m.element === "Electro"
  );
  const isCryoHydroOnly = members.every(
    (m) => m.element === "Cryo" || m.element === "Hydro"
  );

  for (const mate of teammates) {
    const n = mate.name;

    if (n.includes("ベネット")) {
      const ratio = mate.constellation >= 1 ? 1.19 : 0.99;
      const flat = Math.round(mate.stats.baseAtk * ratio);
      result.atkFlat += flat;
      const parts = [`攻撃力 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6 && main.element === "Pyro") {
        result.dmgBonus += 15;
        parts.push("炎ダメ +15%");
      }
      result.sources.push({
        source: `ベネット(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("楓原万葉") || n.includes("万葉")) {
      const parts: string[] = [];
      if (SWIRLABLE_ELEMENTS.has(main.element)) {
        const bonus = Math.round(mate.stats.em * 0.04 * 10) / 10;
        result.dmgBonus += bonus;
        parts.push(`ダメバフ +${bonus.toFixed(1)}%`);
      }
      if (mate.constellation >= 2) {
        result.emFlat += 200;
        parts.push("C2熟知 +200");
      }
      if (parts.length > 0) {
        result.sources.push({
          source: `楓原万葉(熟知${Math.round(mate.stats.em)})`,
          category: "character",
          effect: parts.join(" / "),
        });
      }
    } else if (n.includes("フリーナ")) {
      const bonus = mate.constellation >= 1 ? 100 : 75;
      result.dmgBonus += bonus;
      result.sources.push({
        source: `フリーナ(${mate.constellation}凸)`,
        category: "character",
        effect: `テンション最大ダメバフ +${bonus}%`,
      });
    } else if (n.includes("シロネン")) {
      const parts: string[] = [];
      if (SWIRLABLE_ELEMENTS.has(main.element) || main.element === "Geo") {
        result.resShred += 36;
        parts.push("耐性 -36%");
      }
      if (mate.constellation >= 2) {
        if (main.element === "Pyro") {
          result.atkPct += 45;
          parts.push("C2攻撃 +45%");
        } else if (main.element === "Hydro") {
          result.hpPct += 45;
          parts.push("C2 HP +45%");
        } else if (main.element === "Cryo") {
          result.critDmg += 60;
          parts.push("C2会心ダメ +60%");
        } else if (main.element === "Geo") {
          result.dmgBonus += 50;
          parts.push("C2岩ダメ +50%");
        }
      }
      if (parts.length > 0) {
        result.sources.push({
          source: `シロネン(${mate.constellation}凸)`,
          category: "character",
          effect: parts.join(" / "),
        });
      }
    } else if (n.includes("鍾離")) {
      result.resShred += 20;
      result.sources.push({
        source: "鍾離",
        category: "character",
        effect: "全元素耐性 -20%",
      });
    } else if (n.includes("夜蘭")) {
      const parts = ["ダメバフ +35%（平均）"];
      result.dmgBonus += 35;
      if (mate.constellation >= 4) {
        result.hpPct += 40;
        parts.push("C4 HP +40%");
      }
      result.sources.push({
        source: `夜蘭(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("雷電将軍")) {
      // 元素スキル「悪曜開眼」：元素爆発ダメージ+24%（80族想定）＋C4攻撃力+30%
      result.dmgBonus += 24;
      const parts = ["爆発ダメ +24%（悪曜開眼）"];
      if (mate.constellation >= 4) {
        result.atkPct += 30;
        parts.push("C4攻撃 +30%");
      }
      result.sources.push({
        source: `雷電将軍(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("胡桃")) {
      // 固有天賦「蝶隠の時」：チーム全員の会心率+12%
      result.critRate += 12;
      result.sources.push({
        source: "胡桃",
        category: "character",
        effect: "会心率 +12%（蝶隠の時）",
      });
    } else if (n.includes("香菱")) {
      const parts: string[] = [];
      result.atkPct += 10;
      parts.push("トウガラシ攻撃 +10%");
      if (mate.constellation >= 1 && main.element === "Pyro") {
        result.resShred += 15;
        parts.push("C1炎耐性 -15%");
      }
      if (mate.constellation >= 6 && main.element === "Pyro") {
        result.dmgBonus += 15;
        parts.push("C6炎ダメ +15%");
      }
      result.sources.push({
        source: `香菱(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("行秋")) {
      if (mate.constellation >= 2 && main.element === "Hydro") {
        result.resShred += 15;
        result.sources.push({
          source: `行秋(${mate.constellation}凸)`,
          category: "character",
          effect: "C2水耐性 -15%",
        });
      }
    } else if (n.includes("九条裟羅")) {
      const flat = Math.round(mate.stats.baseAtk * 0.85);
      result.atkFlat += flat;
      const parts = [`攻撃力 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6 && main.element === "Electro") {
        result.critDmg += 60;
        parts.push("C6雷会心ダメ +60%");
      }
      result.sources.push({
        source: `九条裟羅(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("ナヒーダ")) {
      result.emFlat += 250;
      const parts = ["熟知 +250"];
      if (
        mate.constellation >= 2 &&
        (main.element === "Electro" || main.element === "Dendro")
      ) {
        result.defShred += 30;
        parts.push("C2防御 -30%");
      }
      result.sources.push({
        source: `ナヒーダ(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("シュヴルーズ") && isPyroElectroOnly) {
      result.atkPct += 40;
      result.resShred += 40;
      const parts = ["攻撃 +40%", "炎雷耐性 -40%"];
      if (mate.constellation >= 6) {
        result.dmgBonus += 60;
        parts.push("C6炎雷ダメ +60%");
      }
      result.sources.push({
        source: `シュヴルーズ(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("ファルザン") && main.element === "Anemo") {
      result.dmgBonus += 32;
      result.resShred += 30;
      const parts = ["風ダメ +32%", "風耐性 -30%"];
      if (mate.constellation >= 6) {
        result.critDmg += 40;
        parts.push("C6風会心ダメ +40%");
      }
      result.sources.push({
        source: `ファルザン(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("ゴロー") && main.element === "Geo") {
      result.defFlat += 371;
      result.defPct += 25;
      const parts = ["防御 +371 / +25%"];
      if ((elemCounts.Geo ?? 0) >= 3) {
        result.dmgBonus += 15;
        parts.push("岩ダメ +15%");
      }
      if (mate.constellation >= 6) {
        result.critDmg += 40;
        parts.push("C6岩会心ダメ +40%");
      }
      result.sources.push({
        source: `ゴロー(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (
      n.includes("シトラリ") &&
      (main.element === "Pyro" || main.element === "Hydro")
    ) {
      const shred = mate.constellation >= 2 ? 40 : 20;
      result.resShred += shred;
      const parts = [`炎水耐性 -${shred}%`];
      if (mate.constellation >= 2) {
        result.emFlat += 250;
        parts.push("C2熟知 +250");
      }
      result.sources.push({
        source: `シトラリ(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("マーヴィカ")) {
      result.dmgBonus += 40;
      const parts = ["ダメバフ +40%（最大）"];
      if (mate.constellation >= 2) {
        result.defShred += 20;
        parts.push("C2防御 -20%");
      }
      result.sources.push({
        source: `マーヴィカ(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("モナ")) {
      result.dmgBonus += 60;
      result.sources.push({
        source: "モナ",
        category: "character",
        effect: "星異ダメバフ +60%",
      });
    } else if (n.includes("スクロース")) {
      const emBonus = Math.round(50 + mate.stats.em * 0.2);
      result.emFlat += emBonus;
      const parts = [`元素熟知 +${emBonus}`];
      if (mate.constellation >= 6 && SWIRLABLE_ELEMENTS.has(main.element)) {
        result.dmgBonus += 20;
        parts.push("C6ダメバフ +20%");
      }
      result.sources.push({
        source: `スクロース(熟知${Math.round(mate.stats.em)})`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("申鶴") && main.element === "Cryo") {
      result.resShred += 15;
      result.dmgBonus += 15;
      const parts = ["氷耐性 -15%", "氷ダメ +15%"];
      if (mate.constellation >= 2) {
        result.critDmg += 15;
        parts.push("C2氷会心ダメ +15%");
      }
      result.sources.push({
        source: `申鶴(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (n.includes("イアンサ")) {
      const flat = Math.min(690, Math.round(mate.stats.atk * 0.27));
      result.atkFlat += flat;
      const parts = [`攻撃力 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6) {
        result.dmgBonus += 25;
        parts.push("C6ダメバフ +25%");
      }
      result.sources.push({
        source: `イアンサ(${mate.constellation}凸)`,
        category: "character",
        effect: parts.join(" / "),
      });
    } else if (
      n.includes("エスコフィエ") &&
      (main.element === "Cryo" || main.element === "Hydro")
    ) {
      const shred = isCryoHydroOnly && members.length === 4 ? 55 : 15;
      result.resShred += shred;
      result.sources.push({
        source: "エスコフィエ",
        category: "character",
        effect: `氷水耐性 -${shred}%`,
      });
    } else if (n.includes("アルベド")) {
      result.emFlat += 125;
      result.sources.push({
        source: "アルベド",
        category: "character",
        effect: "元素熟知 +125（爆発）",
      });
    } else if (n.includes("ロサリア")) {
      const cr = Math.min(15, Math.round(mate.stats.critRate * 0.15 * 10) / 10);
      if (cr > 0) {
        result.critRate += cr;
        result.sources.push({
          source: "ロサリア",
          category: "character",
          effect: `会心率 +${cr.toFixed(1)}%`,
        });
      }
    } else if (n.includes("ディオナ") && mate.constellation >= 6) {
      result.emFlat += 200;
      result.sources.push({
        source: "ディオナ(6凸)",
        category: "character",
        effect: "元素熟知 +200",
      });
    } else if (n.includes("甘雨") && main.element === "Cryo") {
      result.dmgBonus += 20;
      result.sources.push({
        source: "甘雨",
        category: "character",
        effect: "氷元素ダメ +20%",
      });
    } else if (n.includes("ジン") && mate.constellation >= 4 && main.element === "Anemo") {
      result.resShred += 40;
      result.sources.push({
        source: "ジン(4凸)",
        category: "character",
        effect: "風元素耐性 -40%",
      });
    } else if (n.includes("リネット")) {
      const atkPct = Math.min(20, 4 + uniqueElemCount * 4);
      result.atkPct += atkPct;
      result.sources.push({
        source: "リネット",
        category: "character",
        effect: `攻撃力 +${atkPct}%`,
      });
    } else if (n.includes("キャンディス")) {
      const bonus = Math.round((20 + (mate.stats.maxHp / 1000) * 0.5) * 10) / 10;
      result.dmgBonus += bonus;
      result.sources.push({
        source: "キャンディス",
        category: "character",
        effect: `通常元素ダメ +${bonus.toFixed(1)}%`,
      });
    } else if (n.includes("トーマ") && mate.constellation >= 6) {
      result.dmgBonus += 15;
      result.sources.push({
        source: "トーマ(6凸)",
        category: "character",
        effect: "通常・重撃・落下ダメ +15%",
      });
    } else if (n.includes("綺良々") && mate.constellation >= 6) {
      result.dmgBonus += 12;
      result.sources.push({
        source: "綺良々(6凸)",
        category: "character",
        effect: "全元素ダメ +12%",
      });
    } else if (n.includes("八重神子") && mate.constellation >= 4 && main.element === "Electro") {
      result.dmgBonus += 20;
      result.sources.push({
        source: "八重神子(4凸)",
        category: "character",
        effect: "雷元素ダメ +20%",
      });
    } else if (n.includes("ニィロウ")) {
      result.emFlat += 100;
      result.sources.push({
        source: "ニィロウ",
        category: "character",
        effect: "元素熟知 +100",
      });
    } else if (n.includes("コレイ") && mate.constellation >= 4) {
      result.emFlat += 60;
      result.sources.push({
        source: "コレイ(4凸)",
        category: "character",
        effect: "元素熟知 +60",
      });
    } else if (n.includes("閑雲")) {
      result.critRate += 10;
      result.sources.push({
        source: "閑雲",
        category: "character",
        effect: "落下会心率 +10%（最大）",
      });
    } else if (n.includes("リサ")) {
      result.defShred += 15;
      result.sources.push({
        source: "リサ",
        category: "character",
        effect: "防御 -15%",
      });
    } else if (n.includes("クレー") && mate.constellation >= 2) {
      result.defShred += 23;
      result.sources.push({
        source: "クレー(2凸)",
        category: "character",
        effect: "防御 -23%",
      });
    } else if (n.includes("イネファ")) {
      const emBonus = Math.round(mate.stats.atk * 0.06);
      result.emFlat += emBonus;
      result.sources.push({
        source: "イネファ",
        category: "character",
        effect: `元素熟知 +${emBonus}`,
      });
    } else if (n.includes("ラウマ") && (main.element === "Dendro" || main.element === "Hydro")) {
      result.resShred += 25;
      result.sources.push({
        source: "ラウマ",
        category: "character",
        effect: "草水耐性 -25%",
      });
    } else if (n.includes("ドゥリン")) {
      result.resShred += 20;
      result.sources.push({
        source: "ドゥリン",
        category: "character",
        effect: "元素耐性 -20%",
      });
    } else if (n.includes("コロンビーナ")) {
      result.dmgBonus += 35;
      result.sources.push({
        source: "コロンビーナ",
        category: "character",
        effect: "月反応・元素ダメ +35%",
      });
    }
  }

  // 参照ステータスに応じた追加固定値・追加%バフをセット
  if (scalingStat === "atk") {
    result.extraFlatBuff = result.atkFlat;
    result.extraPercentBuff = result.atkPct;
  } else if (scalingStat === "hp") {
    result.extraFlatBuff = 0;
    result.extraPercentBuff = result.hpPct;
  } else if (scalingStat === "def") {
    result.extraFlatBuff = result.defFlat;
    result.extraPercentBuff = result.defPct;
  } else if (scalingStat === "em") {
    result.extraFlatBuff = result.emFlat;
    result.extraPercentBuff = 0;
  }

  result.dmgBonus = Math.round(result.dmgBonus * 10) / 10;
  result.resShred = Math.round(result.resShred * 10) / 10;
  result.defShred = Math.round(result.defShred * 10) / 10;
  result.critRate = Math.round(result.critRate * 10) / 10;
  result.critDmg = Math.round(result.critDmg * 10) / 10;

  return result;
}
