import {
  isHexereiChar,
  isMoonsignChar,
  isStellarChar,
} from "./calculator";
import type { GenshinCharacter, ScalingStat } from "./types";

export type PartyBuffSource = {
  source: string;
  category: "resonance" | "self" | "character" | "artifact" | "weapon";
  effect: string;
};

export type PartyMemberBreakdown = {
  slot: number;
  name: string;
  weaponName: string;
  set4pc: string;
  effects: string[];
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
  memberBreakdowns: PartyMemberBreakdown[];
};

const SWIRLABLE_ELEMENTS = new Set(["Pyro", "Hydro", "Electro", "Cryo"]);

function get4pcSetNames(char: GenshinCharacter): string[] {
  const fromBonuses = (char.setBonuses ?? [])
    .filter((b) => b.count >= 4)
    .map((b) => b.name);
  if (fromBonuses.length > 0) return fromBonuses;

  const counts = new Map<string, number>();
  for (const art of char.artifacts ?? []) {
    if (!art.setName) continue;
    counts.set(art.setName, (counts.get(art.setName) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, c]) => c >= 4)
    .map(([name]) => name);
}

/** 精錬ランク R1〜R5 の線形補間（通常 R5 = R1 × 2） */
function refineScale(baseAtR1: number, refinement?: number): number {
  const r = Math.min(5, Math.max(1, refinement ?? 1));
  return Math.round(baseAtR1 * (1 + (r - 1) * 0.25) * 10) / 10;
}

/**
 * 編成メンバー（先頭がメイン／1番目キャラ）から、
 * 1) 元素共鳴
 * 2) 1番目キャラ自身の戦闘中スキル・武器効果・聖遺物4セット効果
 * 3) 2〜4番目キャラの固有スキル・聖遺物4セット・サポート武器
 * をすべて集計し、1番目キャラに適用される理論値バフ/デバフを算出する。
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
    memberBreakdowns: [],
  };

  if (members.length === 0) return result;

  const main = members[0];
  const teammates = members.slice(1);

  const elemCounts: Record<string, number> = {};
  for (const m of members) {
    elemCounts[m.element] = (elemCounts[m.element] ?? 0) + 1;
  }
  const uniqueElemCount = Object.keys(elemCounts).length;

  // =========================================================
  // 1. 元素共鳴（編成全体）
  // =========================================================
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

  // 1-b. 特殊共鳴（魔導秘儀・月兆満照・星共鳴）
  const hexereiCount = members.filter((m) => isHexereiChar(m.name)).length;
  if (hexereiCount >= 2) {
    const hasVenti = members.some((m) => m.name.includes("ウェンティ"));
    if (hasVenti) {
      result.dmgBonus += 50;
      result.sources.push({
        source: "魔導秘儀（ウェンティ）",
        category: "resonance",
        effect: "拡散後与ダメ +50%",
      });
    } else if (main.name.includes("ローエン")) {
      result.dmgBonus += 40;
      result.sources.push({
        source: "魔導秘儀（ローエン）",
        category: "resonance",
        effect: "通常・重撃ダメ +40%",
      });
    } else {
      result.sources.push({
        source: "魔導秘儀（魔導共鳴）",
        category: "resonance",
        effect: `魔導キャラ${hexereiCount}人・固有効果強化`,
      });
    }
  }

  const moonsignCount = members.filter((m) => isMoonsignChar(m.name)).length;
  if (moonsignCount >= 2) {
    // 満照時：非月兆キャラのステータスに応じて月反応ダメ最大+36%
    let bestBonus = 0;
    let bestName = "";
    for (const m of members) {
      if (isMoonsignChar(m.name)) continue;
      let ratio = 0;
      if (m.element === "Pyro" || m.element === "Electro" || m.element === "Cryo") {
        ratio = m.stats.atk / 4000;
      } else if (m.element === "Hydro") {
        ratio = m.stats.maxHp / 60000;
      } else if (m.element === "Geo") {
        ratio = m.stats.def / 3600;
      } else if (m.element === "Anemo" || m.element === "Dendro") {
        ratio = m.stats.em / 1600;
      }
      const bonus = Math.min(36, Math.round(ratio * 36 * 10) / 10);
      if (bonus > bestBonus) {
        bestBonus = bonus;
        bestName = m.name;
      }
    }
    if (bestBonus > 0) {
      result.dmgBonus += bestBonus;
      result.sources.push({
        source: `月兆・満照（${bestName}）`,
        category: "resonance",
        effect: `月反応ダメ +${bestBonus.toFixed(1)}%`,
      });
    } else {
      result.sources.push({
        source: "月兆・満照（月共鳴）",
        category: "resonance",
        effect: "月兆キャラ固有効果最大強化",
      });
    }
  }

  const stellarCount = members.filter((m) => isStellarChar(m.name)).length;
  if (stellarCount >= 1) {
    if ((elemCounts.Cryo ?? 0) >= 1 && (elemCounts.Electro ?? 0) >= 1) {
      if (main.element === "Cryo" || main.element === "Electro") {
        result.dmgBonus += 25;
        result.sources.push({
          source: "星共鳴・星電導",
          category: "resonance",
          effect: "極星フィールド 氷・雷ダメ +25%",
        });
      } else {
        result.sources.push({
          source: "星共鳴・星電導",
          category: "resonance",
          effect: "極星フィールド展開",
        });
      }
    } else if ((elemCounts.Cryo ?? 0) >= 1 && (elemCounts.Anemo ?? 0) >= 1) {
      result.sources.push({
        source: "星共鳴・星拡散",
        category: "resonance",
        effect: "星の嵐（星拡散会心・強化）",
      });
    }
  }

  // =========================================================
  // 2. 1番目キャラ自身の戦闘中スキル・武器・聖遺物4セット効果
  // =========================================================
  const mainSets = get4pcSetNames(main);
  const mainEffects: string[] = [];

  // 2-a. 1番目キャラの聖遺物4セット（戦闘中発動バフ）
  for (const rawName of mainSets) {
    const lower = rawName.toLowerCase();
    if (rawName.includes("ファントム") || lower.includes("marechaussee")) {
      result.critRate += 36;
      const ef = "会心率 +36%（最大3層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・ファントム(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("黒曜") || lower.includes("obsidian codex")) {
      result.critRate += 40;
      const ef = "会心率 +40%（夜魂消費）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・黒曜の秘典(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("絶縁") || lower.includes("emblem of severed")) {
      const bonus = Math.min(75, Math.round(main.stats.er * 0.25 * 10) / 10);
      result.dmgBonus += bonus;
      const ef = `爆発ダメ +${bonus.toFixed(1)}%（元チャ換算）`;
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・絶縁の旗印(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("黄金の劇団") || lower.includes("golden troupe")) {
      result.dmgBonus += 70;
      const ef = "スキルダメ +70%（最大）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・黄金の劇団(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("燃え盛る炎の魔女") || lower.includes("crimson witch")) {
      result.dmgBonus += 15;
      const ef = "炎ダメ +15%（反応ダメUP別枠）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・炎の魔女(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("氷風") || lower.includes("blizzard strayer")) {
      const hasHydro = (elemCounts.Hydro ?? 0) >= 1;
      const cr = hasHydro ? 40 : 20;
      result.critRate += cr;
      const ef = `会心率 +${cr}%（${hasHydro ? "凍結想定" : "氷付着想定"}）`;
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・氷風(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("諧律") || lower.includes("harmonic whimsy")) {
      result.dmgBonus += 54;
      const ef = "ダメバフ +54%（命の契約3層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・諧律奇想(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("しめ縄") || lower.includes("shimenawa")) {
      result.dmgBonus += 50;
      const ef = "通常・重撃・落下 +50%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・しめ縄(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("華館") || lower.includes("husk of opulent")) {
      result.defPct += 24;
      result.dmgBonus += 24;
      const ef = "防御 +24% / 岩ダメ +24%（4層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・華館(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("遂げられなかった想い") || lower.includes("unfinished reverie")) {
      result.dmgBonus += 50;
      const ef = "ダメバフ +50%（燃焼時）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・遂げられなかった想い(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("残響") || lower.includes("nighttime whispers")) {
      result.dmgBonus += 50;
      const ef = "岩ダメ +50%（結晶シールド）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・残響の森(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("砂上") || lower.includes("desert pavilion")) {
      result.dmgBonus += 40;
      const ef = "通常・重撃・落下 +40%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・砂上の楼閣(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("水仙") || lower.includes("nymph")) {
      result.atkPct += 25;
      result.dmgBonus += 15;
      const ef = "攻撃 +25% / 水ダメ +15%（3層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・水仙の夢(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("沈淪") || lower.includes("heart of depth")) {
      result.dmgBonus += 30;
      const ef = "通常・重撃ダメ +30%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・沈淪の心(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("金メッキ") || lower.includes("gilded dreams")) {
      const sameOther = Math.max(0, (elemCounts[main.element] ?? 1) - 1);
      const diffOther = Math.max(0, teammates.length - sameOther);
      const aPct = sameOther * 14;
      const emAdd = diffOther * 50;
      result.atkPct += aPct;
      result.emFlat += emAdd;
      const ef = [aPct > 0 ? `攻撃 +${aPct}%` : "", emAdd > 0 ? `熟知 +${emAdd}` : ""]
        .filter(Boolean)
        .join(" / ");
      if (ef) {
        mainEffects.push(`聖遺物: ${ef}`);
        result.sources.push({ source: `${main.name}・金メッキ(4)`, category: "artifact", effect: ef });
      }
    } else if (rawName.includes("長き夜") || lower.includes("long night")) {
      result.dmgBonus += 100;
      const ef = "落下ダメ +100%（最大5層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・長き夜の誓い(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("深廊") || lower.includes("finale of the deep")) {
      result.dmgBonus += 60;
      const ef = "通常/爆発ダメ +60%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・深廊の終曲(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("天穹")) {
      result.critRate += 30;
      const ef = "会心率 +30%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・天穹(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("剣闘士") || lower.includes("gladiator")) {
      result.dmgBonus += 35;
      const ef = "通常攻撃ダメ +35%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・剣闘士(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("楽団") || lower.includes("wanderer")) {
      result.dmgBonus += 35;
      const ef = "重撃ダメ +35%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・楽団(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("辰砂") || lower.includes("vermillion")) {
      result.atkPct += 48;
      const ef = "攻撃 +48%（最大4層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・辰砂往生録(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("蒼白") || lower.includes("pale flame")) {
      result.atkPct += 18;
      result.dmgBonus += 25;
      const ef = "攻撃 +18% / 物理 +25%（2層）";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・蒼白の炎(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("翠緑") && SWIRLABLE_ELEMENTS.has(main.element)) {
      result.resShred += 40;
      const ef = "対応元素耐性 -40%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・翠緑の影(4)`, category: "artifact", effect: ef });
    } else if (rawName.includes("深林") && main.element === "Dendro") {
      result.resShred += 30;
      const ef = "草元素耐性 -30%";
      mainEffects.push(`聖遺物: ${ef}`);
      result.sources.push({ source: `${main.name}・深林の記憶(4)`, category: "artifact", effect: ef });
    }
  }

  // 2-b. 1番目キャラの武器パッシブ（戦闘中発動バフ・精錬対応）
  const mw = main.weapon;
  if (mw?.name) {
    const wn = mw.name;
    const wl = wn.toLowerCase();
    const r = mw.refinement;
    if (wn.includes("霧切") || wl.includes("mistsplitter")) {
      const b = refineScale(28, r);
      result.dmgBonus += b;
      const ef = `元素ダメ +${b}%（3層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・霧切の廻光(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("護摩") || wl.includes("homa")) {
      const ratio = refineScale(0.01, r);
      const flat = Math.round(main.stats.maxHp * ratio);
      result.atkFlat += flat;
      const ef = `攻撃 +${flat.toLocaleString()}（HP50%以下追加）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・護摩の杖(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("草薙") || wl.includes("engulfing")) {
      const erOver = Math.max(0, main.stats.er + 30 - 100);
      const ratio = refineScale(0.28, r);
      const cap = refineScale(80, r);
      const pct = Math.min(cap, Math.round(erOver * ratio * 10) / 10);
      if (pct > 0) {
        result.atkPct += pct;
        const ef = `爆発時攻撃 +${pct.toFixed(1)}%`;
        mainEffects.push(`武器: ${ef}`);
        result.sources.push({ source: `${main.name}・草薙の稲光(R${r})`, category: "weapon", effect: ef });
      }
    } else if (wn.includes("久遠流転") || wl.includes("tome of the eternal")) {
      const b = refineScale(42, r);
      result.dmgBonus += b;
      const ef = `重撃ダメ +${b}%（3層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・久遠流転の大典(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("赤月") || wl.includes("crimson moon")) {
      const b = refineScale(36, r);
      result.dmgBonus += b;
      const ef = `ダメバフ +${b}%（命の契約）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・赤月のシルエット(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("千烈の日輪") || wl.includes("thousand blazing")) {
      const cd = refineScale(20, r);
      const atkP = refineScale(28, r);
      result.critDmg += cd;
      result.atkPct += atkP;
      const ef = `会心ダメ +${cd}% / 攻撃 +${atkP}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・千烈の日輪(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("若水") || wl.includes("aqua simulacra")) {
      const b = refineScale(20, r);
      result.dmgBonus += b;
      const ef = `ダメバフ +${b}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・若水(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("和璞鳶") || wl.includes("primordial jade winged")) {
      const atkP = refineScale(22.4, r);
      const b = refineScale(12, r);
      result.atkPct += atkP;
      result.dmgBonus += b;
      const ef = `攻撃 +${atkP}% / ダメ +${b}%（7層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・和璞鳶(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("冬極") || wl.includes("polar star")) {
      const atkP = refineScale(48, r);
      const b = refineScale(12, r);
      result.atkPct += atkP;
      result.dmgBonus += b;
      const ef = `攻撃 +${atkP}% / スキル爆発 +${b}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・冬極の白星(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("漁獲") || wl.includes("the catch")) {
      const b = refineScale(16, r);
      const cr = refineScale(6, r);
      result.dmgBonus += b;
      result.critRate += cr;
      const ef = `爆発ダメ +${b}% / 会心率 +${cr}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・漁獲(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("波乱") || wl.includes("haran")) {
      const b = refineScale(40, r);
      result.dmgBonus += b;
      const ef = `通常攻撃ダメ +${b}%（2層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・波乱月白経津(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("匣中滅龍") || wl.includes("dragon's bane")) {
      const b = refineScale(20, r);
      result.dmgBonus += b;
      const ef = `炎水付着ダメ +${b}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・匣中滅龍(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("黒剣") || wl.includes("black sword")) {
      const b = refineScale(20, r);
      result.dmgBonus += b;
      const ef = `通常・重撃ダメ +${b}%`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・黒剣(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("裁断") || wl.includes("verdict")) {
      const b = refineScale(36, r);
      result.dmgBonus += b;
      const ef = `スキルダメ +${b}%（2層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・裁断(R${r})`, category: "weapon", effect: ef });
    } else if (wn.includes("静水流転") || wl.includes("splendor")) {
      const b = refineScale(24, r);
      result.dmgBonus += b;
      const ef = `スキルダメ +${b}%（3層）`;
      mainEffects.push(`武器: ${ef}`);
      result.sources.push({ source: `${main.name}・静水流転の輝き(R${r})`, category: "weapon", effect: ef });
    }
  }

  // 2-c. 1番目キャラ自身のスキル・固有天賦・凸による戦闘中自己バフ
  const mn = main.name;
  if (mn.includes("胡桃")) {
    const conv = Math.min(Math.round(main.stats.baseAtk * 4), Math.round(main.stats.maxHp * 0.0626));
    result.atkFlat += conv;
    result.dmgBonus += 33;
    const ef = `スキル攻撃 +${conv.toLocaleString()} / HP50%以下炎ダメ +33%`;
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・スキル/天賦`, category: "self", effect: ef });
  } else if (mn.includes("雷電将軍")) {
    const parts: string[] = [];
    if (main.constellation >= 2) {
      result.defShred += 60;
      parts.push("C2防御無視 60%");
    }
    result.dmgBonus += 24;
    parts.push("悪曜開眼 爆発ダメ +24%");
    const ef = parts.join(" / ");
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・スキル${main.constellation >= 2 ? "/C2" : ""}`, category: "self", effect: ef });
  } else if (mn.includes("ナヴィア")) {
    const nonGeoPEHC = teammates.filter((m) => SWIRLABLE_ELEMENTS.has(m.element)).length;
    const stacks = Math.min(2, nonGeoPEHC);
    if (stacks > 0) {
      const pct = stacks * 20;
      result.atkPct += pct;
      const ef = `固有天賦 攻撃 +${pct}%（異元素${stacks}人）`;
      mainEffects.push(`固有スキル: ${ef}`);
      result.sources.push({ source: `${main.name}・固有天賦`, category: "self", effect: ef });
    }
  } else if (mn.includes("クロリンデ")) {
    result.critRate += 20;
    const ef = "固有天賦 会心率 +20%（2層）";
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・固有天賦`, category: "self", effect: ef });
  } else if (mn.includes("アルレッキーノ")) {
    result.dmgBonus += 40;
    const ef = "戦闘中 炎ダメ +40%";
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・固有天賦`, category: "self", effect: ef });
  } else if (mn.includes("マーヴィカ")) {
    result.atkPct += 30;
    result.dmgBonus += 40;
    const ef = "攻撃 +30% / 戦意ダメバフ +40%";
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・固有天賦`, category: "self", effect: ef });
  } else if (mn.includes("魈")) {
    result.dmgBonus += 95;
    const ef = "爆発中 落下ダメ +95%";
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・元素爆発`, category: "self", effect: ef });
  } else if (mn.includes("神里綾華")) {
    result.dmgBonus += 18;
    const ef = "ダッシュ後 氷ダメ +18%";
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・固有天賦`, category: "self", effect: ef });
  } else if (mn.includes("ヌヴィレット")) {
    const distinctOther = new Set(teammates.map((m) => m.element)).size;
    const layers = Math.min(3, distinctOther + (main.constellation >= 1 ? 1 : 0));
    const bonus = layers === 3 ? 60 : layers === 2 ? 25 : layers === 1 ? 10 : 0;
    if (bonus > 0) {
      result.dmgBonus += bonus;
      const ef = `遺龍の栄光 重撃実質 +${bonus}%（${layers}層）`;
      mainEffects.push(`固有スキル: ${ef}`);
      result.sources.push({ source: `${main.name}・遺龍の栄光`, category: "self", effect: ef });
    }
  } else if (mn.includes("荒瀧一斗") || mn.includes("ノエル")) {
    const conv = Math.round(main.stats.def * (mn.includes("一斗") ? 1.03 : 0.85));
    result.atkFlat += conv;
    const ef = `爆発防御変換 攻撃 +${conv.toLocaleString()}`;
    mainEffects.push(`固有スキル: ${ef}`);
    result.sources.push({ source: `${main.name}・元素爆発`, category: "self", effect: ef });
  } else if (mn.includes("放浪者")) {
    const parts: string[] = [];
    if (members.some((m) => m.element === "Pyro")) {
      result.atkPct += 30;
      parts.push("炎吸収 攻撃+30%");
    }
    if (members.some((m) => m.element === "Cryo")) {
      result.critRate += 20;
      parts.push("氷吸収 会心率+20%");
    }
    if (parts.length > 0) {
      const ef = parts.join(" / ");
      mainEffects.push(`固有スキル: ${ef}`);
      result.sources.push({ source: `${main.name}・元素吸収`, category: "self", effect: ef });
    }
  }

  result.memberBreakdowns.push({
    slot: 1,
    name: main.name,
    weaponName: main.weapon?.name ?? "未装備",
    set4pc: mainSets[0] ? `${mainSets[0]}(4)` : "4セットなし",
    effects: mainEffects,
  });

  // =========================================================
  // 3. 2〜4番目キャラ（聖遺物4セット・サポート武器・固有スキル）
  // =========================================================
  const appliedSets = new Set<string>();
  const appliedWeapons = new Set<string>();
  const isPyroElectroOnly = members.every(
    (m) => m.element === "Pyro" || m.element === "Electro"
  );
  const isCryoHydroOnly = members.every(
    (m) => m.element === "Cryo" || m.element === "Hydro"
  );

  teammates.forEach((mate, idx) => {
    const mateSets = get4pcSetNames(mate);
    const mateEffects: string[] = [];

    // 3-a. 聖遺物4セット
    for (const rawName of mateSets) {
      const lower = rawName.toLowerCase();
      if (
        (rawName.includes("翠緑") || lower.includes("viridescent")) &&
        SWIRLABLE_ELEMENTS.has(main.element) &&
        !appliedSets.has("vv")
      ) {
        appliedSets.add("vv");
        result.resShred += 40;
        mateEffects.push("翠緑(4): 耐性 -40%");
        result.sources.push({ source: `${mate.name}・翠緑の影(4)`, category: "artifact", effect: "対応元素耐性 -40%" });
      } else if (
        (rawName.includes("旧貴族") || lower.includes("noblesse")) &&
        !appliedSets.has("noblesse")
      ) {
        appliedSets.add("noblesse");
        result.atkPct += 20;
        mateEffects.push("旧貴族(4): 攻撃 +20%");
        result.sources.push({ source: `${mate.name}・旧貴族(4)`, category: "artifact", effect: "攻撃力 +20%" });
      } else if (
        (rawName.includes("千岩") || lower.includes("millelith")) &&
        !appliedSets.has("tom")
      ) {
        appliedSets.add("tom");
        result.atkPct += 20;
        mateEffects.push("千岩(4): 攻撃 +20%");
        result.sources.push({ source: `${mate.name}・千岩牢固(4)`, category: "artifact", effect: "攻撃力 +20%" });
      } else if (
        (rawName.includes("絵巻") || lower.includes("cinder city")) &&
        !appliedSets.has("scroll")
      ) {
        appliedSets.add("scroll");
        result.dmgBonus += 40;
        mateEffects.push("絵巻(4): ダメ +40%");
        result.sources.push({ source: `${mate.name}・絵巻(4)`, category: "artifact", effect: "元素ダメバフ +40%" });
      } else if (
        (rawName.includes("深林") || lower.includes("deepwood")) &&
        main.element === "Dendro" &&
        !appliedSets.has("deepwood")
      ) {
        appliedSets.add("deepwood");
        result.resShred += 30;
        mateEffects.push("深林(4): 草耐性 -30%");
        result.sources.push({ source: `${mate.name}・深林の記憶(4)`, category: "artifact", effect: "草元素耐性 -30%" });
      } else if (
        (rawName.includes("教官") || lower.includes("instructor")) &&
        !appliedSets.has("instructor")
      ) {
        appliedSets.add("instructor");
        result.emFlat += 120;
        mateEffects.push("教官(4): 熟知 +120");
        result.sources.push({ source: `${mate.name}・教官(4)`, category: "artifact", effect: "元素熟知 +120" });
      } else if (
        (rawName.includes("磐岩") || lower.includes("archaic petra")) &&
        SWIRLABLE_ELEMENTS.has(main.element) &&
        !appliedSets.has("petra")
      ) {
        appliedSets.add("petra");
        result.dmgBonus += 35;
        mateEffects.push("磐岩(4): ダメ +35%");
        result.sources.push({ source: `${mate.name}・悠久の磐岩(4)`, category: "artifact", effect: "元素ダメバフ +35%" });
      } else if (
        (rawName.includes("月を紡ぐ") || rawName.includes("夜の歌")) &&
        !appliedSets.has("silken_moon")
      ) {
        appliedSets.add("silken_moon");
        result.emFlat += 120;
        mateEffects.push("夜の歌(4): 熟知 +120");
        result.sources.push({ source: `${mate.name}・月を紡ぐ夜の歌(4)`, category: "artifact", effect: "チーム熟知 +120" });
      }
    }

    // 3-b. サポート武器
    const wName = mate.weapon?.name ?? "";
    const wLower = wName.toLowerCase();
    const r = mate.weapon?.refinement;
    if (wName) {
      if ((wName.includes("龍殺し") || wLower.includes("thrilling tales")) && !appliedWeapons.has("ttds")) {
        appliedWeapons.add("ttds");
        const pct = refineScale(24, r);
        result.atkPct += pct;
        mateEffects.push(`龍殺し: 攻撃 +${pct}%`);
        result.sources.push({ source: `${mate.name}・龍殺し(R${r ?? 5})`, category: "weapon", effect: `攻撃力 +${pct}%` });
      } else if ((wName.includes("終焉") || wLower.includes("elegy")) && !appliedWeapons.has("elegy")) {
        appliedWeapons.add("elegy");
        const pct = refineScale(20, r);
        const em = Math.round(refineScale(100, r));
        result.atkPct += pct;
        result.emFlat += em;
        mateEffects.push(`終焉: 攻撃+${pct}% / 熟知+${em}`);
        result.sources.push({ source: `${mate.name}・終焉(R${r ?? 1})`, category: "weapon", effect: `攻撃 +${pct}% / 熟知 +${em}` });
      } else if ((wName.includes("蒼古") || wLower.includes("freedom-sworn")) && !appliedWeapons.has("freedom")) {
        appliedWeapons.add("freedom");
        const pct = refineScale(20, r);
        const dmg = refineScale(16, r);
        result.atkPct += pct;
        result.dmgBonus += dmg;
        mateEffects.push(`蒼古: 攻撃+${pct}% / ダメ+${dmg}%`);
        result.sources.push({ source: `${mate.name}・蒼古(R${r ?? 1})`, category: "weapon", effect: `攻撃 +${pct}% / ダメ +${dmg}%` });
      } else if ((wName.includes("岩峰を巡る歌") || wLower.includes("peak patrol")) && !appliedWeapons.has("peak")) {
        appliedWeapons.add("peak");
        const dmg = refineScale(25.6, r);
        result.dmgBonus += dmg;
        mateEffects.push(`岩峰: ダメ +${dmg}%`);
        result.sources.push({ source: `${mate.name}・岩峰を巡る歌`, category: "weapon", effect: `全元素ダメ +${dmg}%` });
      } else if ((wName.includes("祭星者") || wLower.includes("starcaller")) && !appliedWeapons.has("starcaller")) {
        appliedWeapons.add("starcaller");
        const dmg = refineScale(28, r);
        result.dmgBonus += dmg;
        mateEffects.push(`祭星者: ダメ +${dmg}%`);
        result.sources.push({ source: `${mate.name}・祭星者の眺め`, category: "weapon", effect: `ダメバフ +${dmg}%` });
      } else if ((wName.includes("千夜に浮かぶ夢") || wLower.includes("floating dreams")) && !appliedWeapons.has("floating")) {
        appliedWeapons.add("floating");
        result.emFlat += 40;
        mateEffects.push("千夜: 熟知 +40");
        result.sources.push({ source: `${mate.name}・千夜に浮かぶ夢`, category: "weapon", effect: "元素熟知 +40" });
      } else if ((wName.includes("聖顕の鍵") || wLower.includes("khaj-nisut")) && !appliedWeapons.has("khaj")) {
        appliedWeapons.add("khaj");
        const emBonus = Math.round(mate.stats.maxHp * 0.002);
        result.emFlat += emBonus;
        mateEffects.push(`聖顕の鍵: 熟知 +${emBonus}`);
        result.sources.push({ source: `${mate.name}・聖顕の鍵`, category: "weapon", effect: `元素熟知 +${emBonus}` });
      } else if ((wName.includes("鶴鳴の余韻") || wLower.includes("crane")) && !appliedWeapons.has("crane")) {
        appliedWeapons.add("crane");
        const dmg = refineScale(28, r);
        result.dmgBonus += dmg;
        mateEffects.push(`鶴鳴: 落下ダメ +${dmg}%`);
        result.sources.push({ source: `${mate.name}・鶴鳴の余韻`, category: "weapon", effect: `落下ダメ +${dmg}%` });
      } else if ((wName.includes("香韻の奏者") || wLower.includes("symphonist")) && !appliedWeapons.has("symphonist")) {
        appliedWeapons.add("symphonist");
        const pct = refineScale(32, r);
        result.atkPct += pct;
        mateEffects.push(`香韻: 攻撃 +${pct}%`);
        result.sources.push({ source: `${mate.name}・香韻の奏者`, category: "weapon", effect: `攻撃力 +${pct}%` });
      }
    }

    // 3-c. キャラ固有スキル・デバフ
    const n = mate.name;
    const addCharEffect = (label: string, effect: string) => {
      mateEffects.push(effect);
      result.sources.push({ source: label, category: "character", effect });
    };

    if (n.includes("ベネット")) {
      const ratio = mate.constellation >= 1 ? 1.19 : 0.99;
      const flat = Math.round(mate.stats.baseAtk * ratio);
      result.atkFlat += flat;
      const parts = [`攻撃 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6 && main.element === "Pyro") {
        result.dmgBonus += 15;
        parts.push("炎ダメ +15%");
      }
      addCharEffect(`ベネット(${mate.constellation}凸)`, parts.join(" / "));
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
      if (parts.length > 0) addCharEffect(`楓原万葉(熟知${Math.round(mate.stats.em)})`, parts.join(" / "));
    } else if (n.includes("フリーナ")) {
      const bonus = mate.constellation >= 1 ? 100 : 75;
      result.dmgBonus += bonus;
      addCharEffect(`フリーナ(${mate.constellation}凸)`, `テンション最大ダメ +${bonus}%`);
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
      if (parts.length > 0) addCharEffect(`シロネン(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("鍾離")) {
      result.resShred += 20;
      addCharEffect("鍾離", "全元素耐性 -20%");
    } else if (n.includes("夜蘭")) {
      const parts = ["ダメバフ +35%（平均）"];
      result.dmgBonus += 35;
      if (mate.constellation >= 4) {
        result.hpPct += 40;
        parts.push("C4 HP +40%");
      }
      addCharEffect(`夜蘭(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("雷電将軍")) {
      result.dmgBonus += 24;
      const parts = ["爆発ダメ +24%（悪曜開眼）"];
      if (mate.constellation >= 4) {
        result.atkPct += 30;
        parts.push("C4攻撃 +30%");
      }
      addCharEffect(`雷電将軍(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("胡桃")) {
      result.critRate += 12;
      addCharEffect("胡桃", "会心率 +12%（蝶隠の時）");
    } else if (n.includes("香菱")) {
      const parts = ["トウガラシ攻撃 +10%"];
      result.atkPct += 10;
      if (mate.constellation >= 1 && main.element === "Pyro") {
        result.resShred += 15;
        parts.push("C1炎耐性 -15%");
      }
      if (mate.constellation >= 6 && main.element === "Pyro") {
        result.dmgBonus += 15;
        parts.push("C6炎ダメ +15%");
      }
      addCharEffect(`香菱(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("行秋")) {
      if (mate.constellation >= 2 && main.element === "Hydro") {
        result.resShred += 15;
        addCharEffect(`行秋(${mate.constellation}凸)`, "C2水耐性 -15%");
      }
    } else if (n.includes("九条裟羅")) {
      const flat = Math.round(mate.stats.baseAtk * 0.85);
      result.atkFlat += flat;
      const parts = [`攻撃 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6 && main.element === "Electro") {
        result.critDmg += 60;
        parts.push("C6雷会心ダメ +60%");
      }
      addCharEffect(`九条裟羅(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("ナヒーダ")) {
      result.emFlat += 250;
      const parts = ["熟知 +250"];
      if (mate.constellation >= 2 && (main.element === "Electro" || main.element === "Dendro")) {
        result.defShred += 30;
        parts.push("C2防御 -30%");
      }
      addCharEffect(`ナヒーダ(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("シュヴルーズ") && isPyroElectroOnly) {
      result.atkPct += 40;
      result.resShred += 40;
      const parts = ["攻撃 +40%", "炎雷耐性 -40%"];
      if (mate.constellation >= 6) {
        result.dmgBonus += 60;
        parts.push("C6炎雷ダメ +60%");
      }
      addCharEffect(`シュヴルーズ(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("ファルザン") && main.element === "Anemo") {
      result.dmgBonus += 32;
      result.resShred += 30;
      const parts = ["風ダメ +32%", "風耐性 -30%"];
      if (mate.constellation >= 6) {
        result.critDmg += 40;
        parts.push("C6風会心ダメ +40%");
      }
      addCharEffect(`ファルザン(${mate.constellation}凸)`, parts.join(" / "));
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
      addCharEffect(`ゴロー(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("シトラリ") && (main.element === "Pyro" || main.element === "Hydro")) {
      const shred = mate.constellation >= 2 ? 40 : 20;
      result.resShred += shred;
      const parts = [`炎水耐性 -${shred}%`];
      if (mate.constellation >= 2) {
        result.emFlat += 250;
        parts.push("C2熟知 +250");
      }
      addCharEffect(`シトラリ(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("マーヴィカ")) {
      result.dmgBonus += 40;
      const parts = ["ダメバフ +40%"];
      if (mate.constellation >= 2) {
        result.defShred += 20;
        parts.push("C2防御 -20%");
      }
      addCharEffect(`マーヴィカ(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("モナ")) {
      result.dmgBonus += 60;
      addCharEffect("モナ", "星異ダメバフ +60%");
    } else if (n.includes("スクロース")) {
      const emBonus = Math.round(50 + mate.stats.em * 0.2);
      result.emFlat += emBonus;
      const parts = [`熟知 +${emBonus}`];
      if (mate.constellation >= 6 && SWIRLABLE_ELEMENTS.has(main.element)) {
        result.dmgBonus += 20;
        parts.push("C6ダメ +20%");
      }
      addCharEffect(`スクロース(熟知${Math.round(mate.stats.em)})`, parts.join(" / "));
    } else if (n.includes("申鶴") && main.element === "Cryo") {
      result.resShred += 15;
      result.dmgBonus += 15;
      const parts = ["氷耐性 -15%", "氷ダメ +15%"];
      if (mate.constellation >= 2) {
        result.critDmg += 15;
        parts.push("C2氷会心ダメ +15%");
      }
      addCharEffect(`申鶴(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("イアンサ")) {
      const flat = Math.min(690, Math.round(mate.stats.atk * 0.27));
      result.atkFlat += flat;
      const parts = [`攻撃 +${flat.toLocaleString()}`];
      if (mate.constellation >= 6) {
        result.dmgBonus += 25;
        parts.push("C6ダメ +25%");
      }
      addCharEffect(`イアンサ(${mate.constellation}凸)`, parts.join(" / "));
    } else if (n.includes("エスコフィエ") && (main.element === "Cryo" || main.element === "Hydro")) {
      const shred = isCryoHydroOnly && members.length === 4 ? 55 : 15;
      result.resShred += shred;
      addCharEffect("エスコフィエ", `氷水耐性 -${shred}%`);
    } else if (n.includes("アルベド")) {
      result.emFlat += 125;
      addCharEffect("アルベド", "熟知 +125");
    } else if (n.includes("ロサリア")) {
      const cr = Math.min(15, Math.round(mate.stats.critRate * 0.15 * 10) / 10);
      if (cr > 0) {
        result.critRate += cr;
        addCharEffect("ロサリア", `会心率 +${cr.toFixed(1)}%`);
      }
    } else if (n.includes("ディオナ") && mate.constellation >= 6) {
      result.emFlat += 200;
      addCharEffect("ディオナ(6凸)", "熟知 +200");
    } else if (n.includes("甘雨") && main.element === "Cryo") {
      result.dmgBonus += 20;
      addCharEffect("甘雨", "氷ダメ +20%");
    } else if (n.includes("ジン") && mate.constellation >= 4 && main.element === "Anemo") {
      result.resShred += 40;
      addCharEffect("ジン(4凸)", "風耐性 -40%");
    } else if (n.includes("リネット")) {
      const atkPct = Math.min(20, 4 + uniqueElemCount * 4);
      result.atkPct += atkPct;
      addCharEffect("リネット", `攻撃 +${atkPct}%`);
    } else if (n.includes("キャンディス")) {
      const bonus = Math.round((20 + (mate.stats.maxHp / 1000) * 0.5) * 10) / 10;
      result.dmgBonus += bonus;
      addCharEffect("キャンディス", `通常元素ダメ +${bonus.toFixed(1)}%`);
    } else if (n.includes("トーマ") && mate.constellation >= 6) {
      result.dmgBonus += 15;
      addCharEffect("トーマ(6凸)", "通常・重撃・落下 +15%");
    } else if (n.includes("綺良々") && mate.constellation >= 6) {
      result.dmgBonus += 12;
      addCharEffect("綺良々(6凸)", "全元素ダメ +12%");
    } else if (n.includes("八重神子") && mate.constellation >= 4 && main.element === "Electro") {
      result.dmgBonus += 20;
      addCharEffect("八重神子(4凸)", "雷ダメ +20%");
    } else if (n.includes("ニィロウ")) {
      result.emFlat += 100;
      addCharEffect("ニィロウ", "熟知 +100");
    } else if (n.includes("コレイ") && mate.constellation >= 4) {
      result.emFlat += 60;
      addCharEffect("コレイ(4凸)", "熟知 +60");
    } else if (n.includes("閑雲")) {
      result.critRate += 10;
      addCharEffect("閑雲", "落下会心率 +10%");
    } else if (n.includes("リサ")) {
      result.defShred += 15;
      addCharEffect("リサ", "防御 -15%");
    } else if (n.includes("クレー") && mate.constellation >= 2) {
      result.defShred += 23;
      addCharEffect("クレー(2凸)", "防御 -23%");
    } else if (n.includes("イネファ")) {
      const emBonus = Math.round(mate.stats.atk * 0.06);
      result.emFlat += emBonus;
      addCharEffect("イネファ", `熟知 +${emBonus}`);
    } else if (n.includes("ラウマ") && (main.element === "Dendro" || main.element === "Hydro")) {
      result.resShred += 25;
      addCharEffect("ラウマ", "草水耐性 -25%");
    } else if (n.includes("ドゥリン")) {
      result.resShred += 20;
      addCharEffect("ドゥリン", "元素耐性 -20%");
    } else if (n.includes("コロンビーナ")) {
      result.dmgBonus += 35;
      addCharEffect("コロンビーナ", "月反応・元素ダメ +35%");
    }

    result.memberBreakdowns.push({
      slot: idx + 2,
      name: mate.name,
      weaponName: mate.weapon?.name ?? "未装備",
      set4pc: mateSets[0] ? `${mateSets[0]}(4)` : "4セットなし",
      effects: mateEffects,
    });
  });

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
