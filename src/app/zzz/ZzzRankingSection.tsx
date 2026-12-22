"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type {
  ZzzAgentRankingEntry,
  ZzzSquadRankingEntry,
} from "@/app/api/zzz/ranking/route";
import {
  ZZZ_ELEMENT_COLORS,
  ZZZ_SCORE_BASIS_OPTIONS,
  calcZzzDiscScore,
  getZzzTotalRank,
  inferZzzPreset,
} from "@/libs/zzz/calculator";
import type {
  ZzzAgent,
  ZzzPlayerResponse,
  ZzzScoreBasis,
} from "@/libs/zzz/types";

type RankingTab = "mine" | "agents" | "squads";

type Props = {
  player: ZzzPlayerResponse | null;
  selectedAgent: ZzzAgent | null;
  scoreBasis: ZzzScoreBasis;
  totalScore: number;
  squadMembers: ZzzAgent[];
  onSelectAgentIndex: (idx: number) => void;
  onInspectUid: (uid: string) => void;
};

export default function ZzzRankingSection({
  player,
  selectedAgent,
  scoreBasis,
  totalScore,
  squadMembers,
  onSelectAgentIndex,
  onInspectUid,
}: Props) {
  const [tab, setTab] = useState<RankingTab>("mine");
  const [agentRanking, setAgentRanking] = useState<ZzzAgentRankingEntry[]>([]);
  const [squadRanking, setSquadRanking] = useState<ZzzSquadRankingEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [confirmMode, setConfirmMode] = useState<"agent" | "squad" | null>(null);
  const [entryNickname, setEntryNickname] = useState("");
  const [squadNameInput, setSquadNameInput] = useState("");
  const [agreeUidPublic, setAgreeUidPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/zzz/ranking")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            agents?: ZzzAgentRankingEntry[];
            squads?: ZzzSquadRankingEntry[];
          } | null
        ) => {
          if (data?.agents) setAgentRanking(data.agents);
          if (data?.squads) setSquadRanking(data.squads);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const myRanking = useMemo(() => {
    if (!player) return [];
    return player.agents
      .map((agent, originalIndex) => {
        const preset = inferZzzPreset(agent);
        const score =
          Math.round(
            agent.discs.reduce(
              (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
              0
            ) * 10
          ) / 10;
        const grade = getZzzTotalRank(score);
        const basisLabel =
          ZZZ_SCORE_BASIS_OPTIONS.find((o) => o.id === preset.scoreBasis)
            ?.label ?? "";
        return { agent, originalIndex, score, grade, basisLabel };
      })
      .sort((a, b) => b.score - a.score);
  }, [player]);

  const canSubmit = Boolean(
    player && !player.isDemo && /^\d{9,10}$/.test(player.uid)
  );

  const openConfirm = (mode: "agent" | "squad") => {
    if (!player) return;
    setEntryNickname(player.nickname || "プロキシ");
    setAgreeUidPublic(false);
    setErrorMsg(null);
    setConfirmMode(mode);
  };

  const handleSubmit = async () => {
    if (!player || !confirmMode || !canSubmit || !agreeUidPublic) return;
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      if (confirmMode === "agent" && selectedAgent) {
        const grade = getZzzTotalRank(totalScore);
        const res = await fetch("/api/zzz/ranking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "agent",
            uid: player.uid,
            agreeUidPublic: true,
            nickname: entryNickname.trim() || player.nickname || "プロキシ",
            agentId: selectedAgent.id,
            agentName: selectedAgent.name,
            element: selectedAgent.element,
            specialtyLabel: selectedAgent.specialtyLabel,
            iconUrl: selectedAgent.iconUrl,
            level: selectedAgent.level,
            mindscape: selectedAgent.mindscape,
            weaponName: selectedAgent.weapon?.name ?? "",
            scoreBasis,
            score: totalScore,
            grade: grade.rank,
          }),
        });
        const data = (await res.json()) as {
          agents?: ZzzAgentRankingEntry[];
          squads?: ZzzSquadRankingEntry[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(data.error || "登録に失敗しました。");
          return;
        }
        if (data.agents) setAgentRanking(data.agents);
        if (data.squads) setSquadRanking(data.squads);
        setConfirmMode(null);
        setTab("agents");
        setStatusMsg(
          `${selectedAgent.name}（${totalScore.toFixed(1)}pt）を全国登録しました！`
        );
      } else if (confirmMode === "squad" && squadMembers.length >= 2) {
        const members = squadMembers.slice(0, 3).map((m) => {
          const preset = inferZzzPreset(m);
          const s =
            Math.round(
              m.discs.reduce(
                (acc, d) => acc + calcZzzDiscScore(d, preset.scoreBasis),
                0
              ) * 10
            ) / 10;
          return {
            id: m.id,
            name: m.name,
            element: m.element,
            iconUrl: m.iconUrl,
            score: s,
          };
        });
        const res = await fetch("/api/zzz/ranking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "squad",
            uid: player.uid,
            agreeUidPublic: true,
            nickname: entryNickname.trim() || player.nickname || "プロキシ",
            squadName: squadNameInput.trim(),
            members,
          }),
        });
        const data = (await res.json()) as {
          agents?: ZzzAgentRankingEntry[];
          squads?: ZzzSquadRankingEntry[];
          error?: string;
        };
        if (!res.ok) {
          setErrorMsg(data.error || "登録に失敗しました。");
          return;
        }
        if (data.agents) setAgentRanking(data.agents);
        if (data.squads) setSquadRanking(data.squads);
        setConfirmMode(null);
        setTab("squads");
        setStatusMsg("3人編成を全国登録しました！");
      }
    } catch {
      setErrorMsg("通信エラーが発生しました。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="z-panel">
      <div className="z-panel-head">
        <div>
          <span className="z-kicker">SCORE RANKING</span>
          <h2 className="z-panel-title">スコアランキング</h2>
        </div>
        <div className="z-rank-seg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "mine"}
            className={tab === "mine" ? "is-active" : ""}
            onClick={() => setTab("mine")}
          >
            手持ち ({myRanking.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "agents"}
            className={tab === "agents" ? "is-active" : ""}
            onClick={() => setTab("agents")}
          >
            全国キャラ ({agentRanking.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "squads"}
            className={tab === "squads" ? "is-active" : ""}
            onClick={() => setTab("squads")}
          >
            全国編成 ({squadRanking.length})
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginBottom: 12,
          padding: "10px 12px",
          borderRadius: 10,
          background: "rgba(212, 255, 0, 0.06)",
          border: "1px solid rgba(212, 255, 0, 0.2)",
        }}
      >
        {canSubmit ? (
          <>
            <button
              type="button"
              className="z-btn z-btn--primary z-btn--mini"
              disabled={!selectedAgent}
              onClick={() => openConfirm("agent")}
            >
              {selectedAgent?.name ?? "キャラ"}を登録（{totalScore.toFixed(1)}pt）
            </button>
            <button
              type="button"
              className="z-btn z-btn--mini"
              disabled={squadMembers.length < 2}
              onClick={() => openConfirm("squad")}
            >
              {squadMembers.length}人編成を登録
            </button>
          </>
        ) : (
          <p className="z-note">※自分のUID取得で全国ランキング登録可能</p>
        )}
      </div>

      {statusMsg && (
        <p className="z-note" style={{ color: "#d4ff00", marginBottom: 10 }}>
          ✦ {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="z-alert" style={{ marginBottom: 10 }}>
          {errorMsg}
        </p>
      )}

      {tab === "mine" && (
        <div className="z-rank-list">
          {myRanking.map((item, idx) => (
            <button
              key={`my-${item.agent.id}-${idx}`}
              type="button"
              className="z-rank-row is-clickable"
              onClick={() => onSelectAgentIndex(item.originalIndex)}
            >
              <span className={`z-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              <span
                className="z-char-avatar-fallback"
                style={{ background: ZZZ_ELEMENT_COLORS[item.agent.element] }}
              >
                {item.agent.name.slice(0, 1)}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 13.5 }}>
                  {item.agent.name}{" "}
                  <small className="z-note">
                    Lv.{item.agent.level} / M{item.agent.mindscape}
                  </small>
                </strong>
                <span className="z-note">基準：{item.basisLabel}</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <strong className="z-num" style={{ display: "block" }}>
                  {item.score.toFixed(1)} pt
                </strong>
                <span className={`z-rank is-sm is-${item.grade.tone}`}>
                  {item.grade.rank}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === "agents" && (
        <div className="z-rank-list">
          {!loading && agentRanking.length === 0 && (
            <p className="z-note">まだ登録がありません。</p>
          )}
          {agentRanking.map((entry, idx) => (
            <div key={entry.id} className="z-rank-row">
              <span className={`z-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 13.5 }}>
                  {entry.agentName}{" "}
                  <small className="z-note">
                    Lv.{entry.level} / M{entry.mindscape}
                  </small>
                </strong>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 11.5, color: "#9ca3af" }}>
                  <span>{entry.nickname}</span>
                  <button
                    type="button"
                    className="z-btn z-btn--mini"
                    style={{ padding: "1px 7px", fontSize: 11 }}
                    onClick={() => onInspectUid(entry.uid)}
                  >
                    UID: {entry.uid} ↗
                  </button>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <strong className="z-num" style={{ display: "block" }}>
                  {entry.score.toFixed(1)} pt
                </strong>
                <span className="z-rank is-sm is-ss">{entry.grade}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "squads" && (
        <div className="z-rank-list">
          {!loading && squadRanking.length === 0 && (
            <p className="z-note">まだ編成の登録がありません。</p>
          )}
          {squadRanking.map((entry, idx) => (
            <div key={entry.id} className="z-rank-row">
              <span className={`z-rank-medal is-pos-${idx + 1}`}>{idx + 1}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 13.5 }}>
                  {entry.squadName}
                </strong>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 11.5, color: "#9ca3af" }}>
                  <span>{entry.members.map((m) => m.name).join(" / ")}</span>
                  <button
                    type="button"
                    className="z-btn z-btn--mini"
                    style={{ padding: "1px 7px", fontSize: 11 }}
                    onClick={() => onInspectUid(entry.uid)}
                  >
                    UID: {entry.uid} ↗
                  </button>
                </div>
              </div>
              <strong className="z-num">{entry.totalScore.toFixed(1)} pt</strong>
            </div>
          ))}
        </div>
      )}

      {confirmMode &&
        player &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="z-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmMode(null);
            }}
          >
            <div className="z-modal" style={{ maxWidth: 460 }}>
              <div className="z-modal__head">
                <h3 className="z-panel-title">全国ランキング登録の確認</h3>
                <button
                  type="button"
                  className="z-btn z-btn--mini"
                  onClick={() => setConfirmMode(null)}
                >
                  ✕
                </button>
              </div>
              <p className="z-note" style={{ marginBottom: 12 }}>
                公平性のため <strong style={{ color: "#d4ff00" }}>UID（{player.uid}）</strong> が公開されます。
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label className="z-field">
                  <span>表示名（ニックネーム）</span>
                  <input
                    type="text"
                    value={entryNickname}
                    onChange={(e) => setEntryNickname(e.target.value)}
                    maxLength={20}
                  />
                </label>
                {confirmMode === "squad" && (
                  <label className="z-field">
                    <span>編成名（任意）</span>
                    <input
                      type="text"
                      value={squadNameInput}
                      onChange={(e) => setSquadNameInput(e.target.value)}
                      maxLength={24}
                      placeholder="例：雅・柳・シーザー編成"
                    />
                  </label>
                )}
                <label style={{ display: "flex", gap: 8, fontSize: 12.5, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={agreeUidPublic}
                    onChange={(e) => setAgreeUidPublic(e.target.checked)}
                  />
                  <span>UID公開に同意して登録する</span>
                </label>
              </div>
              <div className="z-modal__actions" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="z-btn" onClick={() => setConfirmMode(null)}>
                  キャンセル
                </button>
                <button
                  type="button"
                  className="z-btn z-btn--primary"
                  disabled={!agreeUidPublic || submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? "登録中..." : "同意して登録"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
