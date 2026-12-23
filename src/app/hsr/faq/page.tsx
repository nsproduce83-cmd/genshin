import type { Metadata } from "next";
import Link from "next/link";
import HsrFloatingShareWidget from "../HsrFloatingShareWidget";

export const metadata: Metadata = {
  title: "よくある質問・遺物スコア計算式ガイド｜崩壊：スターレイル計算機",
  description:
    "崩壊：スターレイルの遺物6部位スコア計算式、撃破・持続・サポート向け会心なし基準、速度＆裏庭行動回数、漫遊プロフィール公開設定、更新履歴をまとめました。",
  alternates: {
    canonical: "/hsr/faq",
  },
};

export default function HsrFaqPage() {
  return (
    <main className="h-main">
      <div className="lab-container">
        <header className="h-head">
          <div className="h-head__left">
            <Link href="/hsr" className="h-back-link">
              ← 計算機に戻る
            </Link>
            <h1 className="h-title">
              <span className="h-title__star" aria-hidden="true">
                ✦
              </span>
              よくある質問・遺物スコア計算式ガイド
            </h1>
          </div>
        </header>

        <section className="h-panel">
          <div className="h-panel-head">
            <div>
              <span className="h-kicker">RELIC GUIDE &amp; FAQ</span>
              <h2 className="h-panel-title">遺物スコアの見方・よくある質問</h2>
            </div>
          </div>

          <div className="h-faq-body">
            <details className="h-faq-item" open>
              <summary className="h-faq-item__q">
                <span className="h-faq-q-badge" aria-hidden="true">Q</span>
                <span>遺物6部位のスコア計算式とランク目安は？</span>
                <span className="h-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="h-faq-item__a">
                <p>
                  会心アタッカー向けは「会心率×2 ＋ 会心ダメージ ＋ 攻撃/HP/防御% ＋ 速度×2」で6部位（頭・手・胴・脚・オーブ・連結縄）を算出しています。6部位合計の目安は{" "}
                  <strong>150pt〜：A / 190pt〜：S / 220pt〜：SS / 250pt〜：SS+</strong>{" "}
                  です。
                </p>
              </div>
            </details>

            <details className="h-faq-item">
              <summary className="h-faq-item__q">
                <span className="h-faq-q-badge" aria-hidden="true">Q</span>
                <span>ホタル（撃破）やカフカ（持続）・サポートなど会心不要キャラは？</span>
                <span className="h-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="h-faq-item__a">
                <p>
                  撃破特効キャラは「撃破特効＋速度×2.5＋攻撃%×0.5」、持続ダメージキャラは「攻撃%×1.5＋速度×2.5＋効果命中」、調和・豊穣・存護サポートは「速度×2.5＋HP/防御/効果抵抗」の会心なし専用基準を自動で選択します。手動でいつでも切り替えられます。
                </p>
              </div>
            </details>

            <details className="h-faq-item">
              <summary className="h-faq-item__q">
                <span className="h-faq-q-badge" aria-hidden="true">Q</span>
                <span>速度チェックの「133.4」「160.0」とは何ですか？</span>
                <span className="h-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="h-faq-item__a">
                <p>
                  忘却の庭（裏庭）では0ラウンド目が150AV、以降1ラウンドごとに100AVで進行します。速度133.4以上で0ラウンド目に2回行動、160.0以上で2ラウンド以内に4回行動できるため、厳選時の目標ラインとしてよく使われます。
                </p>
              </div>
            </details>

            <details className="h-faq-item">
              <summary className="h-faq-item__q">
                <span className="h-faq-q-badge" aria-hidden="true">Q</span>
                <span>UIDを入れてもキャラが表示されない・最新にならない</span>
                <span className="h-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="h-faq-item__a">
                <p>
                  ゲーム内の「漫遊プロフィール」でサポートキャラおよび星海同行キャラ（最大8体）を登録してください。装備を変更した直後はAPI側のキャッシュ更新に数分かかる場合があります。
                </p>
              </div>
            </details>
          </div>
        </section>

        {/* 更新履歴 */}
        <section id="changelog" className="h-panel" style={{ marginTop: 16 }}>
          <div className="h-panel-head">
            <div>
              <span className="h-kicker">CHANGELOG</span>
              <h2 className="h-panel-title">更新履歴</h2>
            </div>
            <span className="h-note">最新 v1.2.0</span>
          </div>

          <ul className="h-changelog-list">
            <li className="h-changelog-item">
              <div className="h-changelog-item__head">
                <span className="h-changelog-ver">v1.2.0</span>
                <time className="h-note">2026-12</time>
              </div>
              <p className="h-note" style={{ color: "#e2e8f0" }}>
                有効ステータスのカスタム選択（速度込み最大4項目）に対応し、会心構成に応じた実数値の3段階評価ルール（会心両方ON時は実数値除外・片方ON時は半減×0.5・会心なし時は通常評価）を導入。一律の伸び回数ボーナスを廃して1ロール最大6.48pt基準の正規化係数へ統一し、伸び率を純粋に反映しつつ会心型・非会心型の理論値を揃えました。
              </p>
            </li>
            <li className="h-changelog-item">
              <div className="h-changelog-item__head">
                <span className="h-changelog-ver">v1.1.0</span>
                <time className="h-note">2026-12</time>
              </div>
              <p className="h-note" style={{ color: "#e2e8f0" }}>
                数値専用フォント（Space Grotesk＋等幅数字）を導入し視認性を強化。PRおすすめアイテム欄、フローティングシェア、みんなのコメント掲示板（/hsr/comments）、開閉式FAQ＆更新履歴ページ（/hsr/faq）を追加。
              </p>
            </li>
            <li className="h-changelog-item">
              <div className="h-changelog-item__head">
                <span className="h-changelog-ver">v1.0.0</span>
                <time className="h-note">2026-12</time>
              </div>
              <p className="h-note" style={{ color: "#e2e8f0" }}>
                崩壊：スターレイル 遺物スコア＆速度・ダメージ計算機を公開。UID自動取得、役割別6部位スコア、裏庭行動回数チェック、超撃破／持続ダメ計算、単体＆4人編成カットインカードPNG保存を実装。
              </p>
            </li>
          </ul>
        </section>

        <div className="h-subpage-back-row">
          <Link href="/hsr" className="h-btn h-btn--mini">
            ← 遺物スコア計算機に戻る
          </Link>
          <Link href="/hsr/comments" className="h-btn h-btn--mini">
            みんなのコメント・掲示板を見る →
          </Link>
        </div>

        <HsrFloatingShareWidget />
      </div>
    </main>
  );
}
