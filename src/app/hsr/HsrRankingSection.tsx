"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type {
  HsrCharRankingEntry,
  HsrPartyRankingEntry,
} from "@/app/api/hsr/ranking/route";
import {
  HSR_SCORE_BASIS_OPTIONS,
  calcHsrRelicScore,
  getHsrTotalRank,
  inferHsrPreset,
} from "@/libs/hsr/calculator";
import type {
  HsrCharacter,
  HsrPlayerResponse,
  HsrScoreBasis,
} from "@/libs/hsr/types";

type RankingTab = "mine" | "characters" | "parties";

type Props = {
  player: HsrPlayerResponse | null;
  selectedChar: HsrCharacter | null;
  scoreBasis: HsrScoreBasis;
  totalScore: number;
  partyMembers: HsrCharacter[];
  onSelectCharacterIndex: (idx: number) => void;
  onInspectUid: (uid: string) => void;
};

export default function HsrRankingSection({
  player,
  selectedChar,
  scoreBasis,
  totalScore,
  partyMembers,
  onSelectCharacterIndex,
  onInspectUid,
}: Props) {
  const [tab, setTab] = useState<RankingTab>("mine");
  const [charRanking, setCharRanking] = useState<HsrCharRankingEntry[]>([]);
  const [partyRanking, setPartyRanking] = useState<HsrPartyRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [confirmMode, setConfirmMode] = useState<"char" | "party" | null>(null);
  const [entryNickname, setEntryNickname] = useState("");
  const [partyNameInput, setPartyNameInput] = useState("");
  const [agreeUidPublic, setAgreeUidPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/hsr/ranking")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            characters?: HsrCharRankingEntry[];
            parties?: HsrPartyRankingEntry[];
          } | null
        ) => {
          if (data?.characters) setCharRanking(data.characters);
          if (data?.parties) setPartyRanking(data.parties);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const myCharacterRanking = useMemo(() => {
    if (!player) return [];
    return player.characters
      .map((char, originalIndex) => {
        const preset = inferHsrPreset(char);
        const score =
          Math.round(
            char.relics.reduce(
              (sum, r) => sum + calcHsrRelicScore(r, preset.scoreBasis),
              0
            ) * 10
          ) / 10;
        const grade = getHsrTotalRank(score);
        const basisLabel =
          HSR_SCORE_BASIS_OPTIONS.find((o) => o.id === preset.scoreBasis)
            ?.label ?? "";
        return { char, originalIndex, score, grade, basisLabel };
      })
      .sort((a, b) => b.score - a.score);
  }, [player]);

  const canSubmitGlobal = Boolean(
    player && !player.isDemo && /^\d{9,10}$/.test(player.uid)
  );

  const openConfirmModal = (mode: "char" | "party") => {
    if (!player) return;
    setEntryNickname(player.nickname || "開拓者");
    setAgreeUidPublic(false);
    setErrorMsg(null);
    setConfirmMode(mode);
  };

  const handleSubmit = async () => {
    if (!player || !confirmMode || !canSubmitGlobal || !agreeUidPublic) return;
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (confirmMode === "char" && selectedChar) {
        const grade = getHsrTotalRank(totalScore);
        const res = await fetch("/api/hsr/ranking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "character",
            uid: player.uid,
            agreeUidPublic: true,
            nickname: entryNickname.trim() || player.nickname || "開拓者",
            charId: selectedChar.id,
            charName: selectedChar.name,
            element: selectedChar.element,
            pathLabel: selectedChar.pathLabel,
            iconUrl: selectedChar.iconUrl,
            level: selectedChar.level,
            rankNum: selectedChar.rank,
            lightConeName: selectedChar.lightCone?.name ?? "",
            spd: selectedChar.stats.spd,
            scoreBasis,
            score: totalScore,
            grade: grade.rank,
          }),
        });
        const data = (await res.json()) as {
          characters?: HsrCharRankingEntry[];
          parties?: HsrPartyRankingEntry[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(data.error || "登録に失敗しました。");
          return;
        }
        if (data.characters) setCharRanking(data.characters);
        if (data.parties) setPartyRanking(data.parties);
        setConfirmMode(null);
        setTab("characters");
        setStatusMsg(
          `${selectedChar.name}（${totalScore.toFixed(1)}pt）を全国ランキングに登録しました！`
        );
      } else if (confirmMode === "party" && partyMembers.length >= 2) {
        const membersPayload = partyMembers.slice(0, 4).map((m) => {
          const preset = inferHsrPreset(m);
          const s =
            Math.round(
              m.relics.reduce(
                (acc, r) => acc + calcHsrRelicScore(r, preset.scoreBasis),
                0
              ) * 10
            ) / 10;
          return {
            id: m.id,
            name: m.name,
            element: m.element,
            iconUrl: m.iconUrl,
            spd: m.stats.spd,
            score: s,
          };
        });
        const res = await fetch("/api/hsr/ranking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "party",
            uid: player.uid,
            agreeUidPublic: true,
            nickname: entryNickname.trim() || player.nickname || "開拓者",
            partyName: partyNameInput.trim(),
            members: membersPayload,
          }),
        });
        const data = (await res.json()) as {
          characters?: HsrCharRankingEntry[];
          parties?: HsrPartyRankingEntry[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(data.error || "登録に失敗しました。");
          return;
        }
        if (data.characters) setCharRanking(data.characters);
        if (data.parties) setPartyRanking(data.parties);
        setConfirmMode(null);
        setTab("parties");
        setStatusMsg("現在の編成を全国ランキングに登録しました！");
      }
    } catch {
      setErrorMsg("通信エラーが発生しました。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="h-panel">
      <div className="h-panel-head">
        <div>
          <span className="h-kicker">SCORE RANKING</span>
          <h2 className="h-panel-title">キャラ＆編成スコアランキング</h2>
        </div>
        <div className="h-rank-seg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "mine"}
            className={tab === "mine" ? "is-active" : ""}
            onClick={() => setTab("mine")}
          >
            自分のキャラ ({myCharacterRanking.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "characters"}
            className={tab === "characters" ? "is-active" : ""}
            onClick={() => setTab("characters")}
          >
            全国キャラ ({charRanking.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "parties"}
            className={tab === "parties" ? "is-active" : ""}
            onClick={() => setTab("parties")}
          >
            全国編成 ({partyRanking.length})
          </button>
        </div>
      </div>

      {/* 全国ランキング登録バー */}
      <div className="h-rank-submit-bar">
        {canSubmitGlobal ? (
          <>
            <button
              type="button"
              className="h-btn h-btn--primary h-btn--mini"
              disabled={!selectedChar}
              onClick={() => openConfirmModal("char")}
            >
              🏆 {selectedChar?.name ?? "選択キャラ"} を全国登録（{totalScore.toFixed(1)}pt）
            </button>
            <button
              type="button"
              className="h-btn h-btn--mini"
              disabled={partyMembers.length < 2}
              onClick={() => openConfirmModal("party")}
            >
              ⚔ 現在の{partyMembers.length}人編成を全国登録
            </button>
          </>
        ) : (
          <p className="h-note">
            ※ご自身のUIDを取得すると、キャラや4人編成を全国ランキングへ登録できます（デモ表示中は登録不可）。
          </p>
        )}
      </div>

      {statusMsg && (
        <p className="h-note" style={{ color: "#6ee7b7", marginBottom: 10 }}>
          ✦ {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="h-alert" style={{ marginBottom: 10 }}>
          {errorMsg}
        </p>
      )}

      {/* タブ1：自分のキャラ順位 */}
      {tab === "mine" && (
        <div className="h-rank-list">
          {myCharacterRanking.map((item, idx) => (
            <button
              key={`my-${item.char.id}-${idx}`}
              type="button"
              className="h-rank-row is-clickable"
              onClick={() => onSelectCharacterIndex(item.originalIndex)}
            >
              <span className={`h-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              {item.char.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.char.iconUrl}
                  alt={item.char.name}
                  className="h-rank-avatar"
                />
              )}
              <div className="h-rank-info">
                <strong>
                  {item.char.name}{" "}
                  <small className="h-note">
                    Lv.{item.char.level} / {item.char.rank}凸・SPD{" "}
                    {item.char.stats.spd.toFixed(1)}
                  </small>
                </strong>
                <span className="h-note">基準：{item.basisLabel}</span>
              </div>
              <div className="h-rank-score-col">
                <strong className="h-num">{item.score.toFixed(1)} pt</strong>
                <span className={`h-rank is-sm is-${item.grade.tone}`}>
                  {item.grade.rank}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* タブ2：全国キャラランキング */}
      {tab === "characters" && (
        <div className="h-rank-list">
          {!loading && charRanking.length === 0 && (
            <p className="h-note">
              まだ登録がありません。最初の開拓者としてキャラを登録してみましょう！
            </p>
          )}
          {charRanking.map((entry, idx) => (
            <div key={entry.id} className="h-rank-row">
              <span className={`h-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              {entry.iconUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.iconUrl}
                  alt={entry.charName}
                  className="h-rank-avatar"
                />
              )}
              <div className="h-rank-info">
                <strong>
                  {entry.charName}{" "}
                  <small className="h-note">
                    Lv.{entry.level} / {entry.rankNum}凸・SPD {entry.spd.toFixed(1)}
                  </small>
                </strong>
                <div className="h-rank-submeta">
                  <span>{entry.nickname}</span>
                  <button
                    type="button"
                    className="h-rank-uid-btn"
                    onClick={() => onInspectUid(entry.uid)}
                    title="このUIDのビルドを見る"
                  >
                    UID: {entry.uid} ↗
                  </button>
                  {entry.lightConeName && <span>{entry.lightConeName}</span>}
                </div>
              </div>
              <div className="h-rank-score-col">
                <strong className="h-num">{entry.score.toFixed(1)} pt</strong>
                <span className="h-rank is-sm is-ss">{entry.grade}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* タブ3：全国編成ランキング */}
      {tab === "parties" && (
        <div className="h-rank-list">
          {!loading && partyRanking.length === 0 && (
            <p className="h-note">
              まだ編成の登録がありません。4人編成タブでメンバーを選んで登録してみましょう！
            </p>
          )}
          {partyRanking.map((entry, idx) => (
            <div key={entry.id} className="h-rank-row">
              <span className={`h-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              <div className="h-rank-party-icons">
                {entry.members.map((m, mi) =>
                  m.iconUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${m.id}-${mi}`}
                      src={m.iconUrl}
                      alt={m.name}
                      title={`${m.name} (${m.score.toFixed(1)}pt)`}
                    />
                  ) : null
                )}
              </div>
              <div className="h-rank-info">
                <strong>{entry.partyName}</strong>
                <div className="h-rank-submeta">
                  <span>{entry.nickname}</span>
                  <button
                    type="button"
                    className="h-rank-uid-btn"
                    onClick={() => onInspectUid(entry.uid)}
                  >
                    UID: {entry.uid} ↗
                  </button>
                  <span>平均 {entry.avgScore.toFixed(1)}pt</span>
                </div>
              </div>
              <div className="h-rank-score-col">
                <strong className="h-num">{entry.totalScore.toFixed(1)} pt</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* UID公開同意＆ニックネーム編集モーダル */}
      {confirmMode &&
        player &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="h-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="全国ランキング登録の確認"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmMode(null);
            }}
          >
            <div className="h-modal" style={{ maxWidth: 480 }}>
              <div className="h-modal__head">
                <h3 className="h-panel-title">
                  ✦ 全国ランキング登録の確認
                </h3>
                <button
                  type="button"
                  className="h-btn h-btn--mini"
                  onClick={() => setConfirmMode(null)}
                >
                  ✕
                </button>
              </div>

              <p className="h-note" style={{ marginBottom: 12 }}>
                公平性確保のため、全国ランキングには
                <strong style={{ color: "#f3dc9b" }}> UID（{player.uid}）</strong>
                が公開されます。よろしければ登録名を入力し、チェックを入れて登録してください。
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label className="h-field">
                  <span>ランキング表示名（ニックネーム）</span>
                  <input
                    type="text"
                    value={entryNickname}
                    onChange={(e) => setEntryNickname(e.target.value)}
                    maxLength={20}
                    placeholder="開拓者"
                  />
                </label>

                {confirmMode === "party" && (
                  <label className="h-field">
                    <span>編成名（任意）</span>
                    <input
                      type="text"
                      value={partyNameInput}
                      onChange={(e) => setPartyNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="例：黄泉ハイパーキャリー"
                    />
                  </label>
                )}

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    fontSize: 12.5,
                    color: "#f4f1e8",
                    cursor: "pointer",
                    marginTop: 4,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreeUidPublic}
                    onChange={(e) => setAgreeUidPublic(e.target.checked)}
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    UID（{player.uid}）が全国ランキング上に公開されることに同意して登録する
                  </span>
                </label>
              </div>

              {errorMsg && (
                <p className="h-alert" style={{ marginTop: 10 }}>
                  {errorMsg}
                </p>
              )}

              <div className="h-modal__actions" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="h-btn"
                  onClick={() => setConfirmMode(null)}
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  className="h-btn h-btn--primary"
                  disabled={!agreeUidPublic || submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? "登録中..." : "同意して登録する"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
