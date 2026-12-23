import type { Metadata } from "next";
import Link from "next/link";
import FloatingShareWidget from "../FloatingShareWidget";

export const metadata: Metadata = {
  title: "よくある質問・聖遺物スコア計算式ガイド｜原神ビルド＆スコア計算機",
  description:
    "原神 聖遺物スコアの計算式・ランク目安（SS/S/A/B）・サポートキャラ向け会心なし基準・月反応/星反応の計算・UID公開設定・PWAアプリ化の方法をまとめました。",
  alternates: {
    canonical: "/genshin/faq",
  },
};

export default function GenshinFaqPage() {
  return (
    <main className="lab-main g-main-compact">
      <div className="lab-container">
        <header className="g-compact-head">
          <div className="g-compact-head__left">
            <Link href="/genshin" className="g-compact-back">
              ← 計算機に戻る
            </Link>
            <h1 className="g-compact-head__title">
              <span className="g-compact-head__star" aria-hidden="true">
                ✦
              </span>
              よくある質問・スコア計算式ガイド
            </h1>
          </div>
        </header>

        <section className="g-panel">
          <div className="g-sub-panel-head">
            <div className="g-acc-trigger__left">
              <span className="g-acc-icon is-purple" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <div className="g-acc-trigger__titles">
                <span className="g-kicker">SCORE GUIDE &amp; FAQ</span>
                <h2 className="g-panel-title">聖遺物スコアの見方・よくある質問</h2>
              </div>
            </div>
          </div>

          <div className="g-faq-body">
            <details className="g-faq-item" open>
              <summary className="g-faq-item__q">
                <span className="g-faq-q-badge" aria-hidden="true">Q</span>
                <span>聖遺物スコアの計算式とランク目安</span>
                <span className="g-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="g-faq-item__a">
                <p>
                  アタッカー向けでは一般的な「会心率×2 ＋ 会心ダメージ ＋ 参照ステータス（攻撃力% / HP% / 防御力% / 元素チャージ効率% / 元素熟知÷4）」で部位ごとのスコアを算出しています。5部位合計のランク目安は、
                  <strong>150pt〜：A / 180pt〜：S / 200pt〜：SS / 220pt〜：SS+</strong>
                  です。
                </p>
              </div>
            </details>

            <details className="g-faq-item">
              <summary className="g-faq-item__q">
                <span className="g-faq-q-badge" aria-hidden="true">Q</span>
                <span>心海や万葉など会心が不要なサポートキャラのスコアは？</span>
                <span className="g-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="g-faq-item__a">
                <p>
                  会心を盛らないサポート・ヒーラー・シールド系キャラには、会心を除外し必要ステータスのみ（HP%＋元チャ%、元素熟知＋元チャ%、攻撃力%＋元チャ%、防御力%＋元チャ%）を1伸びあたり会心と同等価値に正規化した「サポート向け（会心なし）」基準を自動適用します。もちろん手動で任意の基準へ切り替えることも可能です。
                </p>
              </div>
            </details>

            <details className="g-faq-item">
              <summary className="g-faq-item__q">
                <span className="g-faq-q-badge" aria-hidden="true">Q</span>
                <span>月反応・星反応や劇変反応（拡散・過負荷・超開花等）にも対応していますか？</span>
                <span className="g-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="g-faq-item__a">
                <p>
                  はい、簡易ダメージ計算機では蒸発・溶解・激化に加えて、劇変反応9種（拡散・過負荷・感電・超電導・燃焼・氷砕き・開花・超開花・烈開花）および最新の月反応（月感電・月開花・月結晶）・星反応（星電導・星拡散）の専用計算式（防御無視・熟知補正・会心有無）に対応しています。
                </p>
              </div>
            </details>

            <details className="g-faq-item">
              <summary className="g-faq-item__q">
                <span className="g-faq-q-badge" aria-hidden="true">Q</span>
                <span>UIDを入れてもキャラが表示されない・最新にならない</span>
                <span className="g-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="g-faq-item__a">
                <p>
                  原神ゲーム内のプロフィール編集から「キャラクター展示棚」にキャラを登録し、「キャラクター詳細を公開」を ON にしてください。変更直後は Enka.Network 側のキャッシュ更新に 1〜2 分ほどかかる場合があります。
                </p>
              </div>
            </details>

            <details className="g-faq-item">
              <summary className="g-faq-item__q">
                <span className="g-faq-q-badge" aria-hidden="true">Q</span>
                <span>スマホのホーム画面にアプリとして追加できますか？</span>
                <span className="g-faq-item__chevron" aria-hidden="true">▾</span>
              </summary>
              <div className="g-faq-item__a">
                <p>
                  はい、PWA に対応しています。iPhone（Safari）は画面下の共有ボタンから「ホーム画面に追加」、Android（Chrome）はメニューから「アプリをインストール」を選ぶと、URLバーなしの全画面で起動できます。
                </p>
              </div>
            </details>
          </div>
        </section>

        {/* 更新履歴（Changelog） */}
        <section id="changelog" className="g-panel" style={{ marginTop: 16 }}>
          <div className="g-sub-panel-head">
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
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </span>
              <div className="g-acc-trigger__titles">
                <span className="g-kicker">CHANGELOG</span>
                <h2 className="g-panel-title">更新履歴</h2>
              </div>
            </div>
            <span className="g-acc-summary">最新 v1.5.0</span>
          </div>

          <ul className="g-changelog-list">
            <li className="g-changelog-item">
              <div className="g-changelog-item__head">
                <span className="g-changelog-ver">v1.5.0</span>
                <time>2026-12</time>
              </div>
              <p>
                有効ステータスのカスタム選択（最大3項目）に対応し、会心構成に応じた実数値の3段階評価ルール（会心両方ON時は実数値除外・片方ON時は半減×0.5・会心なし時は通常評価）を導入。一律の伸び回数ボーナスを廃して1ロール最大7.8pt基準の正規化係数へ統一し、伸び率（高伸び・低伸び）を純粋に反映しつつ会心型・非会心型の理論値を揃えました。
              </p>
            </li>
            <li className="g-changelog-item">
              <div className="g-changelog-item__head">
                <span className="g-changelog-ver">v1.4.0</span>
                <time>2026-12</time>
              </div>
              <p>
                月反応（月感電・月開花・月結晶）・星反応（星電導・星拡散）・全劇変反応9種のダメージ計算に対応。サポートキャラ向け「会心なし」スコア自動判定、キャラ分析のサブタブ化、アースカラーUI＆ラインアイコン統一、コメント・FAQの別ページ化を実施。
              </p>
            </li>
            <li className="g-changelog-item">
              <div className="g-changelog-item__head">
                <span className="g-changelog-ver">v1.3.0</span>
                <time>2026-12</time>
              </div>
              <p>
                4人編成カードの「迫力カットイン全面モード」を追加。理論値達成率＆全国上位ランカー比較、全国＆個人スコアランキング（UID公開同意・ニックネーム設定対応）、3ステップガイド＆メイン3タブを導入。
              </p>
            </li>
            <li className="g-changelog-item">
              <div className="g-changelog-item__head">
                <span className="g-changelog-ver">v1.2.0</span>
                <time>2026-12</time>
              </div>
              <p>
                最新キャラ・武器・聖遺物画像のフォールバック取得に対応。S/SSランクの特別カードデザイン自動適用、PWAアプリ化、マイキャラ帳・お気に入り編成のローカル保存、みんなのコメント欄を追加。
              </p>
            </li>
            <li className="g-changelog-item">
              <div className="g-changelog-item__head">
                <span className="g-changelog-ver">v1.0.0</span>
                <time>2026-12</time>
              </div>
              <p>
                原神 ビルド＆スコア・ダメージ計算機を公開。UID取得・聖遺物スコア判定・簡易ダメージ計算・立ち絵ビルドカード＆4人編成カードPNG保存を実装。
              </p>
            </li>
          </ul>
        </section>

        <div className="g-subpage-back-row">
          <Link href="/genshin" className="g-btn g-btn--mini">
            ← ビルド＆スコア計算機に戻る
          </Link>
          <Link href="/genshin/comments" className="g-btn g-btn--mini">
            みんなのコメント・掲示板を見る →
          </Link>
        </div>

        <FloatingShareWidget />
      </div>
    </main>
  );
}
