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
    for (const bonus of mate.setBonuses) {
      if (bonus.count < 4 || appliedSets.has(bonus.name)) continue;

      if (bonus.name.includes("翠緑の影") && SWIRLABLE_ELEMENTS.has(main.element)) {
        appliedSets.add(bonus.name);
        result.resShred += 40;
        result.sources.push({
          source: `${mate.name}・翠緑の影(4)`,
          category: "artifact",
          effect: "対応元素耐性 -40%",
        });
      } else if (bonus.name.includes("旧貴族のしつけ")) {
        appliedSets.add(bonus.name);
        result.atkPct += 20;
        result.sources.push({
          source: `${mate.name}・旧貴族(4)`,
          category: "artifact",
          effect: "攻撃力 +20%",
        });
      } else if (bonus.name.includes("千岩牢固")) {
        appliedSets.add(bonus.name);
        result.atkPct += 20;
        result.sources.push({
          source: `${mate.name}・千岩牢固(4)`,
          category: "artifact",
          effect: "攻撃力 +20%",
        });
      } else if (bonus.name.includes("絵巻")) {
        appliedSets.add(bonus.name);
        result.dmgBonus += 40;
        result.sources.push({
          source: `${mate.name}・絵巻(4)`,
          category: "artifact",
          effect: "元素ダメバフ +40%",
        });
      } else if (bonus.name.includes("深林の記憶") && main.element === "Dendro") {
        appliedSets.add(bonus.name);
        result.resShred += 30;
        result.sources.push({
          source: `${mate.name}・深林の記憶(4)`,
          category: "artifact",
          effect: "草元素耐性 -30%",
        });
      } else if (bonus.name.includes("教官")) {
        appliedSets.add(bonus.name);
        result.emFlat += 120;
        result.sources.push({
          source: `${mate.name}・教官(4)`,
          category: "artifact",
          effect: "元素熟知 +120",
        });
      } else if (bonus.name.includes("悠久の磐岩") && SWIRLABLE_ELEMENTS.has(main.element)) {
        appliedSets.add(bonus.name);
        result.dmgBonus += 35;
        result.sources.push({
          source: `${mate.name}・悠久の磐岩(4)`,
          category: "artifact",
          effect: "元素ダメバフ +35%",
        });
      }
    }
  }

  // 3. 2〜4番目キャラの装備サポート武器
  const appliedWeapons = new Set<string>();
  for (const mate of teammates) {
    const wName = mate.weapon?.name ?? "";
    if (!wName) continue;
    if (wName.includes("龍殺し") && !appliedWeapons.has("ttds")) {
      appliedWeapons.add("ttds");
      result.atkPct += 48;
      result.sources.push({
        source: `${mate.name}・龍殺し`,
        category: "weapon",
        effect: "攻撃力 +48%",
      });
    } else if (wName.includes("終焉を嘆く詩") && !appliedWeapons.has("elegy")) {
      appliedWeapons.add("elegy");
      result.atkPct += 20;
      result.emFlat += 100;
      result.sources.push({
        source: `${mate.name}・終焉を嘆く詩`,
        category: "weapon",
        effect: "攻撃力 +20% / 熟知 +100",
      });
    } else if (wName.includes("蒼古なる自由") && !appliedWeapons.has("freedom")) {
      appliedWeapons.add("freedom");
      result.atkPct += 20;
      result.dmgBonus += 16;
      result.sources.push({
        source: `${mate.name}・蒼古`,
        category: "weapon",
        effect: "攻撃力 +20% / 通常重撃等 +16%",
      });
    } else if (wName.includes("岩峰を巡る歌") && !appliedWeapons.has("peak")) {
      appliedWeapons.add("peak");
      result.dmgBonus += 25.6;
      result.sources.push({
        source: `${mate.name}・岩峰を巡る歌`,
        category: "weapon",
        effect: "全元素ダメ +25.6%",
      });
    } else if (wName.includes("祭星者の眺め") && !appliedWeapons.has("starcaller")) {
      appliedWeapons.add("starcaller");
      result.dmgBonus += 28;
      result.sources.push({
        source: `${mate.name}・祭星者の眺め`,
        category: "weapon",
        effect: "ダメバフ +28%",
      });
    } else if (wName.includes("千夜に浮かぶ夢") && !appliedWeapons.has("floating")) {
      appliedWeapons.add("floating");
      result.emFlat += 40;
      result.sources.push({
        source: `${mate.name}・千夜に浮かぶ夢`,
        category: "weapon",
        effect: "元素熟知 +40",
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
        parts.push("熟知 +200");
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
      result.dmgBonus += 35;
      result.sources.push({
        source: "夜蘭",
        category: "character",
        effect: "ダメバフ +35%（平均値）",
      });
    } else if (n.includes("九条裟羅")) {
      const flat = Math.round(mate.stats.baseAtk * 0.85);
      result.atkFlat += flat;
      const parts = [`攻撃力 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6 && main.element === "Electro") {
        result.critDmg += 60;
        parts.push("雷会心ダメ +60%");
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
      result.sources.push({
        source: "マーヴィカ",
        category: "character",
        effect: "ダメバフ +40%（最大）",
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
      result.sources.push({
        source: `スクロース(熟知${Math.round(mate.stats.em)})`,
        category: "character",
        effect: `元素熟知 +${emBonus}`,
      });
    } else if (n.includes("申鶴") && main.element === "Cryo") {
      result.resShred += 15;
      result.dmgBonus += 15;
      result.sources.push({
        source: "申鶴",
        category: "character",
        effect: "氷耐性 -15% / 氷ダメ +15%",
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

  return result;
}
