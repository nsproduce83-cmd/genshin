"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type {
  CharacterRankingEntry,
  PartyRankingEntry,
} from "@/app/api/genshin/ranking/route";
import {
  SCORE_BASIS_OPTIONS,
  calcArtifactScore,
  getElementalResonances,
  getTotalRank,
  inferCharacterPreset,
} from "@/libs/genshin/calculator";
import {
  type EffectiveStatKey,
  calcCustomArtifactScore,
} from "@/libs/genshin/effectiveStats";
import type { SavedBuildEntry } from "@/libs/genshin/storage";
import type {
  GenshinCharacter,
  GenshinPlayerResponse,
  ScoreBasis,
} from "@/libs/genshin/types";

type RankingTab = "mine" | "characters" | "parties";

type Props = {
  player: GenshinPlayerResponse | null;
  selectedChar: GenshinCharacter | null;
  scoreBasis: ScoreBasis;
  totalScore: number;
  partyMembers: GenshinCharacter[];
  partyName: string;
  savedBuilds?: SavedBuildEntry[];
  onSelectCharacterIndex: (index: number) => void;
  onLoadSavedBuild?: (entry: SavedBuildEntry) => void;
  onInspectUid?: (uid: string) => void;
  defaultOpen?: boolean;
};

function getMedalLabel(index: number): string {
  if (index === 0) return "1";
  if (index === 1) return "2";
  if (index === 2) return "3";
  return String(index + 1);
}

export default function RankingSection({
  player,
  selectedChar,
  scoreBasis,
  totalScore,
  partyMembers,
  partyName,
  savedBuilds = [],
  onSelectCharacterIndex,
  onLoadSavedBuild,
  onInspectUid,
  defaultOpen = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<RankingTab>("mine");
  const [charRanking, setCharRanking] = useState<CharacterRankingEntry[]>([]);
  const [partyRanking, setPartyRanking] = useState<PartyRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"char" | "party" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 登録確認モーダル（UID公開同意＆ニックネーム編集）
  const [confirmMode, setConfirmMode] = useState<"char" | "party" | null>(null);
  const [entryNickname, setEntryNickname] = useState("");
  const [agreeUidPublic, setAgreeUidPublic] = useState(false);

  const openConfirmModal = (mode: "char" | "party") => {
    if (!player) return;
    setEntryNickname(player.nickname || "旅人");
    setAgreeUidPublic(false);
    setErrorMsg(null);
    setConfirmMode(mode);
  };

  useEffect(() => {
    const fetchRankings = async () => {
      try {
        const res = await fetch("/api/genshin/ranking");
        if (!res.ok) return;
        const data = (await res.json()) as {
          characters?: CharacterRankingEntry[];
          parties?: PartyRankingEntry[];
        };
        if (Array.isArray(data.characters)) setCharRanking(data.characters);
        if (Array.isArray(data.parties)) setPartyRanking(data.parties);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetchRankings();
  }, []);

  // 自分の手持ちキャラ（＋マイキャラ帳保存キャラ）を保存済み基準・カスタム有効ステ込みで自動ランキング
  const myCharacterRanking = useMemo(() => {
    const entries: Array<{
      char: GenshinCharacter;
      originalIndex: number;
      savedEntry?: SavedBuildEntry;
      score: number;
      rank: ReturnType<typeof getTotalRank>;
      basis: ScoreBasis;
      basisLabel: string;
    }> = [];
    const seenKeys = new Set<string>();

    const scoreForChar = (
      char: GenshinCharacter,
      saved?: SavedBuildEntry
    ): { score: number; basis: ScoreBasis; basisLabel: string } => {
      if (
        selectedChar &&
        char.avatarId === selectedChar.avatarId &&
        char.name === selectedChar.name &&
        char.element === selectedChar.element
      ) {
        const isCustom = Boolean(
          saved?.useCustomEffective && saved.customEffectiveStats?.length
        );
        return {
          score: Math.round(totalScore * 10) / 10,
          basis: scoreBasis,
          basisLabel: isCustom
            ? "カスタム有効ステ"
            : SCORE_BASIS_OPTIONS.find((o) => o.id === scoreBasis)?.label ??
              "攻撃力%",
        };
      }
      if (
        saved?.useCustomEffective &&
        Array.isArray(saved.customEffectiveStats) &&
        saved.customEffectiveStats.length > 0
      ) {
        const sc =
          Math.round(
            char.artifacts.reduce(
              (sum, art) =>
                sum +
                calcCustomArtifactScore(
                  art,
                  saved.customEffectiveStats as EffectiveStatKey[]
                ),
              0
            ) * 10
          ) / 10;
        return {
          score: sc,
          basis: saved.scoreBasis,
          basisLabel: "カスタム有効ステ",
        };
      }
      const basis = saved?.scoreBasis ?? inferCharacterPreset(char).scoreBasis;
      const sc =
        Math.round(
          char.artifacts.reduce(
            (sum, art) => sum + calcArtifactScore(art, basis),
            0
          ) * 10
        ) / 10;
      const basisLabel =
        SCORE_BASIS_OPTIONS.find((o) => o.id === basis)?.label ?? "攻撃力%";
      return { score: sc, basis, basisLabel };
    };

    if (player) {
      player.characters.forEach((char, originalIndex) => {
        const key = `${char.avatarId}:${char.name}:${char.element}`;
        seenKeys.add(key);
        const saved = savedBuilds.find(
          (b) =>
            b.character.avatarId === char.avatarId &&
            b.character.name === char.name &&
            b.character.element === char.element
        );
        const { score, basis, basisLabel } = scoreForChar(char, saved);
        entries.push({
          char,
          originalIndex,
          savedEntry: saved,
          score,
          rank: getTotalRank(score),
          basis,
          basisLabel,
        });
      });
    }

    for (const saved of savedBuilds) {
      const char = saved.character;
      const key = `${char.avatarId}:${char.name}:${char.element}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const { score, basis, basisLabel } = scoreForChar(char, saved);
      entries.push({
        char,
        originalIndex: -1,
        savedEntry: saved,
        score,
        rank: getTotalRank(score),
        basis,
        basisLabel: `${basisLabel}・★保存`,
      });
    }

    return entries.sort((a, b) => b.score - a.score);
  }, [player, selectedChar, scoreBasis, totalScore, savedBuilds]);

  const canSubmitGlobal = Boolean(player && !player.isDemo && /^\d{9,10}$/.test(player.uid));

  const handleRegisterCharacter = async () => {
    if (!player || !selectedChar || !canSubmitGlobal || !agreeUidPublic) return;
    setSubmitting("char");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const rank = getTotalRank(totalScore);
      const res = await fetch("/api/genshin/ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "character",
          uid: player.uid,
          agreeUidPublic: true,
          nickname: entryNickname.trim() || player.nickname || "旅人",
          avatarId: selectedChar.avatarId,
          charName: selectedChar.name,
          element: selectedChar.element,
          iconUrl: selectedChar.iconUrl,
          level: selectedChar.level,
          constellation: selectedChar.constellation,
          weaponName: selectedChar.weapon?.name ?? "",
          scoreBasis,
          score: totalScore,
          rank: rank.rank,
        }),
      });
      const data = (await res.json()) as {
        characters?: CharacterRankingEntry[];
        parties?: PartyRankingEntry[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "登録に失敗しました。");
        return;
      }
      if (Array.isArray(data.characters)) setCharRanking(data.characters);
      if (Array.isArray(data.parties)) setPartyRanking(data.parties);
      setConfirmMode(null);
      setTab("characters");
      setStatusMsg(
        `${selectedChar.name}（${totalScore.toFixed(1)}pt）を全国ランキングに登録しました！`
      );
    } catch {
      setErrorMsg("通信エラーが発生しました。");
    } finally {
      setSubmitting(null);
    }
  };

  const handleRegisterParty = async () => {
    if (!player || partyMembers.length < 2 || !canSubmitGlobal || !agreeUidPublic)
      return;
    setSubmitting("party");
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const membersPayload = partyMembers.map((m) => {
        const preset = inferCharacterPreset(m);
        const s =
          Math.round(
            m.artifacts.reduce(
              (sum, art) => sum + calcArtifactScore(art, preset.scoreBasis),
              0
            ) * 10
          ) / 10;
        return {
          avatarId: m.avatarId,
          name: m.name,
          element: m.element,
          iconUrl: m.iconUrl,
          score: s,
        };
      });
      const total =
        Math.round(
          membersPayload.reduce((acc, m) => acc + m.score, 0) * 10
        ) / 10;
      const avg = Math.round((total / membersPayload.length) * 10) / 10;
      const resonances = getElementalResonances(partyMembers).map(
        (r) => r.name
      );

      const res = await fetch("/api/genshin/ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "party",
          uid: player.uid,
          agreeUidPublic: true,
          nickname: entryNickname.trim() || player.nickname || "旅人",
          partyName:
            partyName.trim() ||
            `${partyMembers.map((m) => m.name).slice(0, 2).join("・")}編成`,
          members: membersPayload,
          resonances,
          totalScore: total,
          avgScore: avg,
        }),
      });
      const data = (await res.json()) as {
        characters?: CharacterRankingEntry[];
        parties?: PartyRankingEntry[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "登録に失敗しました。");
        return;
      }
      if (Array.isArray(data.characters)) setCharRanking(data.characters);
      if (Array.isArray(data.parties)) setPartyRanking(data.parties);
      setConfirmMode(null);
      setTab("parties");
      setStatusMsg(
        `編成（合計 ${total.toFixed(1)}pt）を全国ランキングに登録しました！`
      );
    } catch {
      setErrorMsg("通信エラーが発生しました。");
    } finally {
      setSubmitting(null);
    }
  };

  const summaryBadge =
    myCharacterRanking.length > 0
      ? `1位 ${myCharacterRanking[0].char.name} ${myCharacterRanking[0].score.toFixed(1)}pt`
      : loading
        ? "..."
        : `全国 ${charRanking.length}件`;

  return (
    <section className="g-panel g-acc-panel g-ranking-panel">
      <button
        type="button"
        className="g-acc-trigger"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="g-acc-trigger__left">
          <span className="g-acc-icon is-gold" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
          </span>
          <div className="g-acc-trigger__titles">
            <span className="g-kicker">SCORE RANKING</span>
            <h2 className="g-panel-title">最大スコアランキング（キャラ・編成）</h2>
          </div>
        </div>
        <div className="g-acc-trigger__right">
          <span className="g-acc-summary is-strong">{summaryBadge}</span>
          <span
            className={`g-acc-chevron ${open ? "is-open" : ""}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </div>
      </button>

      {open && (
        <div className="g-acc-body">
          {/* タブ切替 */}
          <div className="g-card-segmented">
            <button
              type="button"
              className={tab === "mine" ? "is-active" : ""}
              onClick={() => setTab("mine")}
            >
              自分の順位（{myCharacterRanking.length}）
            </button>
            <button
              type="button"
              className={tab === "characters" ? "is-active" : ""}
              onClick={() => setTab("characters")}
            >
              全国キャラ（{charRanking.length}）
            </button>
            <button
              type="button"
              className={tab === "parties" ? "is-active" : ""}
              onClick={() => setTab("parties")}
            >
              全国編成（{partyRanking.length}）
            </button>
          </div>

          {/* 全国ランキングへのエントリーボタン */}
          <div className="g-ranking-entry-bar">
            {canSubmitGlobal ? (
              <>
                {selectedChar && (
                  <button
                    type="button"
                    className="g-btn g-btn--card-launch"
                    disabled={submitting !== null}
                    onClick={() => openConfirmModal("char")}
                  >
                    🏆 {selectedChar.name}（{totalScore.toFixed(1)}pt）を全国登録
                  </button>
                )}
                {partyMembers.length >= 2 && (
                  <button
                    type="button"
                    className="g-btn g-btn--mini"
                    disabled={submitting !== null}
                    onClick={() => openConfirmModal("party")}
                  >
                    🏆 現在の{partyMembers.length}人編成を全国登録
                  </button>
                )}
              </>
            ) : (
              <p className="g-ranking-hint">
                ※自分の UID でビルドを取得すると、全国キャラ・編成ランキングへエントリーできます（公平性のため登録時はUID公開の確認を行います）。
              </p>
            )}
          </div>

          {statusMsg && (
            <p className="g-comment-ok" role="status">
              {statusMsg}
            </p>
          )}
          {errorMsg && (
            <p className="g-alert" role="alert">
              {errorMsg}
            </p>
          )}

          {/* タブ1：自分の手持ちキャラ内スコア順位 */}
          {tab === "mine" && (
            <div className="g-ranking-list">
              {myCharacterRanking.length > 0 ? (
                myCharacterRanking.map((item, idx) => (
                  <button
                    key={`my-rank-${item.char.avatarId}-${idx}`}
                    type="button"
                    className="g-ranking-row is-clickable"
                    onClick={() => {
                      if (item.originalIndex >= 0) {
                        onSelectCharacterIndex(item.originalIndex);
                      } else if (item.savedEntry && onLoadSavedBuild) {
                        onLoadSavedBuild(item.savedEntry);
                      }
                    }}
                  >
                    <span
                      className={`g-ranking-medal is-pos-${idx < 3 ? idx + 1 : "other"}`}
                    >
                      {getMedalLabel(idx)}
                    </span>
                    {item.char.iconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.char.iconUrl}
                        alt={item.char.name}
                        className="g-ranking-avatar"
                      />
                    )}
                    <div className="g-ranking-info">
                      <strong>
                        {item.char.name}
                        <span>
                          Lv.{item.char.level} / {item.char.constellation}凸
                        </span>
                      </strong>
                      <small>
                        {item.char.weapon?.name || "武器なし"} • 基準：
                        {item.basisLabel}
                      </small>
                    </div>
                    <div className="g-ranking-score">
                      <strong>{item.score.toFixed(1)}</strong>
                      <span
                        className={`g-rank-badge is-sm is-${item.rank.tone}`}
                      >
                        {item.rank.rank}
                      </span>
                    </div>
                  </button>
                ))
              ) : (
                <p className="g-resonance-empty">
                  UIDまたはサンプルデータを読み込むと、手持ちキャラのスコア順位がここに表示されます。
                </p>
              )}
            </div>
          )}

          {/* タブ2：全国キャラ最大スコアTOP */}
          {tab === "characters" && (
            <div className="g-ranking-list">
              {charRanking.length > 0 ? (
                charRanking.map((entry, idx) => {
                  const rankInfo = getTotalRank(entry.score);
                  return (
                    <div key={entry.id} className="g-ranking-row">
                      <span
                        className={`g-ranking-medal is-pos-${idx < 3 ? idx + 1 : "other"}`}
                      >
                        {getMedalLabel(idx)}
                      </span>
                      {entry.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.iconUrl}
                          alt={entry.charName}
                          className="g-ranking-avatar"
                        />
                      )}
                      <div className="g-ranking-info">
                        <strong>
                          {entry.charName}
                          <span>
                            Lv.{entry.level} / {entry.constellation}凸
                          </span>
                        </strong>
                        <small>
                          {entry.nickname}
                          {entry.weaponName ? ` • ${entry.weaponName}` : ""}
                        </small>
                        {entry.uid && (
                          <div className="g-ranking-uid-row">
                            {onInspectUid ? (
                              <button
                                type="button"
                                className="g-ranking-uid-btn"
                                onClick={() => onInspectUid(entry.uid)}
                                title="このUIDのビルドを読み込む"
                              >
                                UID: {entry.uid} ↗
                              </button>
                            ) : (
                              <span className="g-ranking-uid-text">
                                UID: {entry.uid}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="g-ranking-score">
                        <strong>{entry.score.toFixed(1)}</strong>
                        <span
                          className={`g-rank-badge is-sm is-${rankInfo.tone}`}
                        >
                          {entry.rank}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="g-resonance-empty">
                  まだエントリーがありません。あなたの自慢のキャラを最初の1位に登録してみませんか？
                </p>
              )}
            </div>
          )}

          {/* タブ3：全国4人編成合計スコアTOP */}
          {tab === "parties" && (
            <div className="g-ranking-list">
              {partyRanking.length > 0 ? (
                partyRanking.map((entry, idx) => (
                  <div key={entry.id} className="g-ranking-row is-party">
                    <span
                      className={`g-ranking-medal is-pos-${idx < 3 ? idx + 1 : "other"}`}
                    >
                      {getMedalLabel(idx)}
                    </span>
                    <div className="g-vault-party-icons">
                      {entry.members.slice(0, 4).map((m, i) =>
                        m.iconUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={`${m.avatarId}-${i}`}
                            src={m.iconUrl}
                            alt={m.name}
                          />
                        ) : null
                      )}
                    </div>
                    <div className="g-ranking-info">
                      <strong>{entry.partyName}</strong>
                      <small>
                        {entry.nickname} •{" "}
                        {entry.members.map((m) => m.name).join(" / ")}
                      </small>
                      {entry.uid && (
                        <div className="g-ranking-uid-row">
                          {onInspectUid ? (
                            <button
                              type="button"
                              className="g-ranking-uid-btn"
                              onClick={() => onInspectUid(entry.uid)}
                              title="このUIDのビルドを読み込む"
                            >
                              UID: {entry.uid} ↗
                            </button>
                          ) : (
                            <span className="g-ranking-uid-text">
                              UID: {entry.uid}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="g-ranking-score is-col">
                      <strong>{entry.totalScore.toFixed(1)} pt</strong>
                      <small>平均 {entry.avgScore.toFixed(1)}</small>
                    </div>
                  </div>
                ))
              ) : (
                <p className="g-resonance-empty">
                  まだ編成エントリーがありません。4人編成を組んで最初の1位に登録してみてください！
                </p>
              )}
            </div>
          )}
        </div>
      )}
      {/* 全国ランキング登録の確認モーダル（UID公開同意＆ニックネーム設定） */}
      {confirmMode &&
        player &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="g-card-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="全国ランキング登録の確認"
            onClick={() => setConfirmMode(null)}
          >
            <div
              className="g-rank-confirm-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="g-rank-confirm-modal__head">
                <div>
                  <span className="g-kicker">RANKING ENTRY</span>
                  <h3>全国ランキングへの登録確認</h3>
                </div>
                <button
                  type="button"
                  className="g-helptip-modal__close"
                  aria-label="閉じる"
                  onClick={() => setConfirmMode(null)}
                >
                  ✕
                </button>
              </div>

              <div className="g-rank-confirm-summary">
                {confirmMode === "char" && selectedChar ? (
                  <>
                    <strong>
                      {selectedChar.name}（Lv.{selectedChar.level} /{" "}
                      {selectedChar.constellation}凸）
                    </strong>
                    <span>スコア：{totalScore.toFixed(1)} pt</span>
                  </>
                ) : (
                  <>
                    <strong>
                      {partyName.trim() ||
                        `${partyMembers
                          .map((m) => m.name)
                          .slice(0, 2)
                          .join("・")}編成`}
                    </strong>
                    <span>
                      メンバー：{partyMembers.map((m) => m.name).join(" / ")}
                    </span>
                  </>
                )}
              </div>

              <label className="g-rank-confirm-field">
                <span>ランキングに表示するニックネーム（変更可）</span>
                <input
                  type="text"
                  value={entryNickname}
                  onChange={(e) => setEntryNickname(e.target.value)}
                  maxLength={20}
                  placeholder="例：旅人"
                />
              </label>

              <label className="g-rank-confirm-consent">
                <input
                  type="checkbox"
                  checked={agreeUidPublic}
                  onChange={(e) => setAgreeUidPublic(e.target.checked)}
                />
                <span>
                  公平性を保つため、ランキング上に{" "}
                  <strong>UID: {player.uid}</strong>{" "}
                  が公開されることに同意します（誰でもこのUIDのビルドを検証できるようになります）。
                </span>
              </label>

              <div className="g-rank-confirm-actions">
                <button
                  type="button"
                  className="g-btn g-btn--mini"
                  onClick={() => setConfirmMode(null)}
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  className="g-btn g-btn--primary"
                  disabled={!agreeUidPublic || submitting !== null}
                  onClick={() =>
                    confirmMode === "char"
                      ? handleRegisterCharacter()
                      : handleRegisterParty()
                  }
                >
                  {submitting
                    ? "登録中..."
                    : "🏆 同意してランキングに登録"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
