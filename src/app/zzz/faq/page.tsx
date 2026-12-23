import type { Metadata } from "next";
import Link from "next/link";
import ZzzFloatingShareWidget from "../ZzzFloatingShareWidget";

export const metadata: Metadata = {
  title: "よくある質問・スコア計算式ガイド｜ゼンレスゾーンゼロ計算機",
  description:
    "ゼンレスゾーンゼロのドライバディスク6枚スコア計算式、異常マスタリー・支援向け会心なし基準、UID公開設定、更新履歴をまとめました。",
  alternates: { canonical: "/zzz/faq" },
};

export default function ZzzFaqPage() {
  return (
    <main className="z-main">
      <div className="lab-container">
        <header className="z-head">
          <div className="z-head__left">
            <Link href="/zzz" className="z-back-link">
              ← 計算機に戻る
            </Link>
            <h1 className="z-title">
              <span className="z-title__mark" aria-hidden="true">◆</span>
              よくある質問・計算式ガイド（ZZZ）
            </h1>
          </div>
        </header>

        <section className="z-panel">
          <div className="z-panel-head">
            <h2 className="z-panel-title">ドライバディスク・よくある質問</h2>
          </div>

          <div className="z-faq-body">
            <details className="z-faq-item" open>
              <summary className="z-faq-item__q">
                <span className="z-faq-q-badge" aria-hidden="true">Q</span>
                <span>ドライバディスク6枚のスコア計算式とランク目安は？</span>
                <span className="z-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="z-faq-item__a">
                <p>
                  強攻・会心型は「会心率×2 ＋ 会心ダメ ＋ 攻撃力%×1.2」で6枚を算出しています。6枚合計の目安は{" "}
                  <strong>115pt〜：A / 150pt〜：S / 180pt〜：SS / 210pt〜：SS+</strong> です。
                </p>
              </div>
            </details>

            <details className="z-faq-item">
              <summary className="z-faq-item__q">
                <span className="z-faq-q-badge" aria-hidden="true">Q</span>
                <span>ジェーンなど異常キャラや支援・防護キャラのスコアは？</span>
                <span className="z-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="z-faq-item__a">
                <p>
                  異常キャラには「異常マスタリー×0.52 ＋ 攻撃力%×1.2 ＋ 貫通値÷3」、支援・防護キャラには「攻撃力%×1.4 ＋ 異常マスタリー×0.35 ＋ HP/防御%」の会心なし基準を自動適用します（雅など会心型異常は会心基準を自動選択）。
                </p>
              </div>
            </details>

            <details className="z-faq-item">
              <summary className="z-faq-item__q">
                <span className="z-faq-q-badge" aria-hidden="true">Q</span>
                <span>UIDを入れてもエージェントが表示されない場合は？</span>
                <span className="z-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="z-faq-item__a">
                <p>
                  ゲーム内のプロフィール設定からエージェントを公開設定にしてください。変更直後は Enka.Network 側のキャッシュ反映に数分かかる場合があります。
                </p>
              </div>
            </details>
          </div>
        </section>

        <section id="changelog" className="z-panel" style={{ marginTop: 16 }}>
          <div className="z-panel-head">
            <h2 className="z-panel-title">更新履歴</h2>
            <span className="z-note">最新 v1.1.0</span>
          </div>
          <div className="z-rank-list">
            <div className="z-rank-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                <span className="z-done-badge">v1.1.0</span>
                <time className="z-note">2026-12</time>
              </div>
              <p className="z-note" style={{ color: "#e5e7eb" }}>
                有効ステータスのカスタム選択（最大3項目）に対応し、会心構成に応じた実数値の3段階評価ルール（会心両方ON時は実数値除外・片方ON時は半減×0.5・会心なし時は通常評価）を導入。一律の伸び回数ボーナスを廃して1ロール4.8pt基準の正規化係数へ統一し、会心型・異常型・支援型・撃破型の理論値を揃えました。
              </p>
            </div>
            <div className="z-rank-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                <span className="z-done-badge">v1.0.0</span>
                <time className="z-note">2026-12</time>
              </div>
              <p className="z-note" style={{ color: "#e5e7eb" }}>
                ゼンレスゾーンゼロ ディスクスコア＆ビルド計算機を公開。UID自動取得、役割別6枚ディスクスコア、状態異常・ブレイク対応ダメ計算、単体＆3人編成カットインカードPNG保存、全国ランキング、コメント、FAQを実装。
              </p>
            </div>
          </div>
        </section>

        <ZzzFloatingShareWidget />
      </div>
    </main>
  );
}
