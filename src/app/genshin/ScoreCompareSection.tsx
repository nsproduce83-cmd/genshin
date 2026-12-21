"use client";

import { useEffect, useMemo, useState } from "react";
import type { CharacterRankingEntry } from "@/app/api/genshin/ranking/route";
import {
  getTheoreticalMaxScore,
  getTotalRank,
} from "@/libs/genshin/calculator";
import type {
  GenshinArtifact,
  GenshinCharacter,
  ScoreBasis,
} from "@/libs/genshin/types";

type Props = {
  character: GenshinCharacter;
  scoreBasis: ScoreBasis;
  totalScore: number;
  artifactScores: { artifact: GenshinArtifact; score: number }[];
  onInspectUid?: (uid: string) => void;
  embedded?: boolean;
};

export default function ScoreCompareSection({
  character,
  scoreBasis,
  totalScore,
  artifactScores,
  onInspectUid,
  embedded = false,
}: Props) {
  const [open, setOpen] = useState(embedded);
  const [rankings, setRankings] = useState<CharacterRankingEntry[]>([]);
  const [selectedRivalId, setSelectedRivalId] = useState<string>("auto");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/genshin/ranking");
        if (!res.ok) return;
        const data = (await res.json()) as {
          characters?: CharacterRankingEntry[];
        };
        if (Array.isArray(data.characters)) {
          setRankings(data.characters);
        }
      } catch {
        // ignore
      }
    };
    load();
  }, [open]);

  const theoretical = useMemo(
    () => getTheoreticalMaxScore(scoreBasis),
    [scoreBasis]
  );

  const totalPercent = Math.min(
    100,
    Math.round((totalScore / theoretical.totalMax) * 1000) / 10
  );
  const gapToTheory = Math.max(
    0,
    Math.round((theoretical.totalMax - totalScore) * 10) / 10
  );

  const pieceBreakdown = useMemo(() => {
    return artifactScores.map(({ artifact, score }) => {
      const max =
        artifact.slot === "EQUIP_DRESS"
          ? theoretical.circletMax
          : theoretical.normalPieceMax;
      const pct = Math.min(100, Math.round((score / max) * 1000) / 10);
      const room = Math.max(0, Math.round((max - score) * 10) / 10);
      return { artifact, score, max, pct, room };
    });
  }, [artifactScores, theoretical]);

  const weakestPiece = useMemo(() => {
    if (pieceBreakdown.length === 0) return null;
    return [...pieceBreakdown].sort((a, b) => a.pct - b.pct)[0];
  }, [pieceBreakdown]);

  // 比較対象のランカー（デフォルトは同キャラ1位 → いなければ全国総合1位）
  const sameCharTop = useMemo(
    () => rankings.find((r) => r.avatarId === character.avatarId) ?? null,
    [rankings, character.avatarId]
  );

  const activeRival = useMemo(() => {
    if (rankings.length === 0) return null;
    if (selectedRivalId !== "auto") {
      return rankings.find((r) => r.id === selectedRivalId) ?? sameCharTop ?? rankings[0];
    }
    return sameCharTop ?? rankings[0];
  }, [rankings, selectedRivalId, sameCharTop]);

  const myRank = getTotalRank(totalScore);
  const rivalDiff = activeRival
    ? Math.round((totalScore - activeRival.score) * 10) / 10
    : null;

  const isExpanded = embedded || open;

  return (
    <section className={`g-panel ${embedded ? "g-compare-embedded" : "g-acc-panel"} g-compare-panel`}>
      {!embedded && (
        <button
          type="button"
          className="g-acc-trigger"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <div className="g-acc-trigger__left">
            <span className="g-acc-icon is-elem" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </span>
            <div className="g-acc-trigger__titles">
              <span className="g-kicker">BENCHMARK &amp; COMPARE</span>
              <h3 className="g-panel-title">理論値＆上位ランカー比較</h3>
            </div>
          </div>
          <div className="g-acc-trigger__right">
            <span className="g-acc-summary is-strong">
              理論値 {totalPercent.toFixed(1)}%
            </span>
            <span
              className={`g-acc-chevron ${open ? "is-open" : ""}`}
              aria-hidden="true"
            >
              ▾
            </span>
          </div>
        </button>
      )}

      {isExpanded && (
        <div className={embedded ? "g-compare-stack" : "g-acc-body"}>
          {/* 1. 理論値比較＆伸びしろ診断 */}
          <div className="g-compare-box">
            <div className="g-compare-box__head">
              <div>
                <span className="g-kicker">THEORETICAL MAX</span>
                <h4>聖遺物「理論値」達成率</h4>
              </div>
              <div className="g-compare-pct">
                <strong>{totalPercent.toFixed(1)}%</strong>
                <small>
                  {totalScore.toFixed(1)} / {theoretical.totalMax.toFixed(1)} pt
                </small>
              </div>
            </div>

            <div className="g-progress-track">
              <div
                className="g-progress-fill"
                style={{ width: `${totalPercent}%` }}
              />
            </div>

            <p className="g-compare-note">
              ★5初期4オプ全最大伸び理論値まであと{" "}
              <strong>{gapToTheory.toFixed(1)} pt</strong>
              {weakestPiece && (
                <>
                  {" ／ "}一番伸びしろが大きい部位：
                  <strong>
                    {weakestPiece.artifact.slotLabel}（{weakestPiece.score.toFixed(1)}pt・達成率{" "}
                    {weakestPiece.pct.toFixed(0)}%）
                  </strong>
                </>
              )}
            </p>

            {/* 5部位別達成率バー */}
            <div className="g-piece-bars">
              {pieceBreakdown.map(({ artifact, score, max, pct }) => {
                const isWeakest = weakestPiece?.artifact.slot === artifact.slot;
                return (
                  <div
                    key={artifact.slot}
                    className={`g-piece-bar-row ${isWeakest ? "is-weakest" : ""}`}
                  >
                    <span className="g-piece-bar-label">
                      {artifact.slotLabel}
                      {isWeakest && <small>狙い目</small>}
                    </span>
                    <div className="g-progress-track is-sm">
                      <div
                        className="g-progress-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="g-piece-bar-val">
                      {score.toFixed(1)}/{max}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. 全国ランキング上位者との VS 比較 */}
          <div className="g-compare-box">
            <div className="g-compare-box__head">
              <div>
                <span className="g-kicker">VS TOP RANKER</span>
                <h4>
                  {sameCharTop && selectedRivalId === "auto"
                    ? `${character.name} 全国1位との比較`
                    : "全国ランキング上位者との比較"}
                </h4>
              </div>
              {rankings.length > 0 && (
                <select
                  className="g-compare-select"
                  value={selectedRivalId}
                  onChange={(e) => setSelectedRivalId(e.target.value)}
                  aria-label="比較するランカーを選択"
                >
                  <option value="auto">
                    {sameCharTop
                      ? `同キャラ1位（${sameCharTop.nickname}）`
                      : `全国総合1位（${rankings[0].charName}）`}
                  </option>
                  {rankings.map((r, i) => (
                    <option key={r.id} value={r.id}>
                      {i + 1}位：{r.charName} {r.score.toFixed(1)}pt（
                      {r.nickname}）
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeRival ? (
              <>
                <div className="g-vs-grid">
                  <div className="g-vs-side is-me">
                    <span className="g-vs-label">あなた（選択中）</span>
                    <div className="g-vs-char">
                      {character.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={character.iconUrl} alt={character.name} />
                      )}
                      <div>
                        <strong>{character.name}</strong>
                        <small>
                          Lv.{character.level} / {character.constellation}凸
                        </small>
                      </div>
                    </div>
                    <div className="g-vs-score">
                      <strong>{totalScore.toFixed(1)}</strong>
                      <span>pt</span>
                      <span className={`g-rank-badge is-sm is-${myRank.tone}`}>
                        {myRank.rank}
                      </span>
                    </div>
                  </div>

                  <div className="g-vs-center">
                    <span className="g-vs-badge">VS</span>
                    {rivalDiff !== null && (
                      <strong
                        className={`g-vs-diff ${
                          rivalDiff >= 0 ? "is-win" : "is-chase"
                        }`}
                      >
                        {rivalDiff > 0
                          ? `+${rivalDiff.toFixed(1)} pt`
                          : rivalDiff === 0
                            ? "±0.0 pt"
                            : `${rivalDiff.toFixed(1)} pt`}
                      </strong>
                    )}
                  </div>

                  <div className="g-vs-side is-rival">
                    <span className="g-vs-label">{activeRival.nickname}</span>
                    <div className="g-vs-char">
                      {activeRival.iconUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeRival.iconUrl}
                          alt={activeRival.charName}
                        />
                      )}
                      <div>
                        <strong>{activeRival.charName}</strong>
                        <small>
                          Lv.{activeRival.level} / {activeRival.constellation}凸
                        </small>
                      </div>
                    </div>
                    <div className="g-vs-score">
                      <strong>{activeRival.score.toFixed(1)}</strong>
                      <span>pt</span>
                      <span
                        className={`g-rank-badge is-sm is-${
                          getTotalRank(activeRival.score).tone
                        }`}
                      >
                        {activeRival.rank}
                      </span>
                    </div>
                  </div>
                </div>

                {activeRival.uid && onInspectUid && (
                  <div className="g-vs-footer">
                    <button
                      type="button"
                      className="g-ranking-uid-btn"
                      onClick={() => onInspectUid(activeRival.uid)}
                    >
                      相手のビルドを読み込んで詳しく見る（UID: {activeRival.uid}）↗
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="g-resonance-empty">
                まだ全国ランキングにエントリーがありません。下の「最大スコアランキング」から最初のランカーとして登録すると、ここで比較できるようになります！
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
