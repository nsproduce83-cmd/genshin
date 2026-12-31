import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import "./home.css";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NSproduce Lab",
  url: "https://lab.nsproduce.com",
  description:
    "NSproduce が制作・公開している無料Webツール・ゲーム攻略＆スコア計算機の実験室。",
  inLanguage: "ja",
  publisher: {
    "@type": "Organization",
    name: "NSproduce",
    url: "https://www.nsproduce.com/",
  },
};

export default function LabHomePage() {
  return (
    <main className="lab-main lab-home-theme">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }}
      />

      {/* パステルグラデーションの淡いオーラ背景 */}
      <div className="lab-home-bg" aria-hidden="true">
        <span className="lab-home-orb lab-home-orb--1" />
        <span className="lab-home-orb lab-home-orb--2" />
        <span className="lab-home-orb lab-home-orb--3" />
      </div>

      <div className="lab-container">
        <header className="lab-hero lab-home-hero">
          <div className="lab-home-hero__text">
            <span className="lab-badge">
              <span className="lab-home-badge-dot" aria-hidden="true" />
              NSPRODUCE LAB
            </span>
            <h1 className="lab-hero__title">Webツール＆実験コンテンツ集</h1>
            <p className="lab-hero__lead">
              NSproduce が制作・公開しているゲーム計算機や攻略サポートツールの実験室です。
            </p>
          </div>

          {/* シンプルなラボ・フラスコのラインアニメーション */}
          <div className="lab-home-visual" aria-hidden="true">
            <span className="lab-home-orbit" />
            <svg
              className="lab-home-flask"
              viewBox="0 0 64 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <defs>
                <linearGradient id="lab-pastel-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="52%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
                <clipPath id="lab-flask-clip">
                  <path d="M26 12 V25 L13.5 50.5 C12 53.5, 14.1 56, 17.5 56 H46.5 C49.9 56, 52 53.5, 50.5 50.5 L38 25 V12 Z" />
                </clipPath>
              </defs>
              {/* 液面（フラスコ内クリップ付きでゆらゆら揺れる） */}
              <g clipPath="url(#lab-flask-clip)">
                <path
                  className="lab-flask-liquid"
                  stroke="none"
                  d="M6 40 C16 34, 28 45, 38 39 C46 34, 54 42, 60 39 L60 62 L6 62 Z"
                />
                {/* 泡アニメーション */}
                <circle className="lab-bubble lab-bubble--1" cx="25" cy="46" r="3.1" />
                <circle className="lab-bubble lab-bubble--2" cx="37" cy="43" r="2.6" />
                <circle className="lab-bubble lab-bubble--3" cx="31" cy="50" r="2.2" />
              </g>
              {/* フラスコ輪郭 */}
              <line x1="23" y1="12" x2="41" y2="12" />
              <path d="M26 12 V25 L13.5 50.5 C12 53.5, 14.1 56, 17.5 56 H46.5 C49.9 56, 52 53.5, 50.5 50.5 L38 25 V12" />
            </svg>
          </div>
        </header>

        <section className="lab-cards">
          <Link
            href="/vrm"
            className="lab-card is-active"
            style={{ "--card-accent": "#818cf8" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">NEW</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2L4 6.5v11L12 22l8-4.5v-11L12 2z" />
                  <path d="M12 22V12" />
                  <path d="M20 6.5L12 12 4 6.5" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              VRM Web Studio
            </h2>
            <p className="lab-card__desc">
              VRM 0.x / 1.0 をドラッグ＆ドロップするだけで即起動する無料VTuberスタジオ。身長自動フィット、Webカメラ顔・視線・口パク・腕連動、OBSクロマキー配信に完全ブラウザ内処理で対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/trend"
            className="lab-card is-active"
            style={{ "--card-accent": "#ec4899" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="12" r="5" />
                  <circle cx="17" cy="8" r="3" />
                  <circle cx="17" cy="16" r="2.5" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              オシトレ・クロニクル
            </h2>
            <p className="lab-card__desc">
              アイドル・K-POP・VTuber・俳優などの注目トレンドを見出しストリーム＆関連ワードで視覚化。タイムマシンで過去の盛り上がり推移も振り返れます。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/asmr"
            className="lab-card is-active"
            style={{ "--card-accent": "#6366f1" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              ASMR サウンドミキサー
            </h2>
            <p className="lab-card__desc">
              雨音・焚き火・温泉・深海・電車・氷グラスなど全16種類の環境音を虹色リングで自由にブレンド。イコライザー＆リバーブ調整・おまかせ調合・スリープタイマー・動的OGPシェア対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/guide"
            className="lab-card is-active"
            style={{ "--card-accent": "#059669" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="7 5 19 12 7 19 7 5" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              攻略動画 横断まとめ＆比較ガイド
            </h2>
            <p className="lab-card__desc">
              原神・スタレ・ZZZ・モンハン等のYouTube攻略動画を自動収集し、複数投稿者の解説を比較表・定石・タイムスタンプ目次で横断整理。気になる箇所は公式プレイヤーで即再生。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/genshin"
            className="lab-card is-active"
            style={{ "--card-accent": "#0284c7" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3l2.2 5.2L19.5 10l-5.3 1.8L12 17l-2.2-5.2L4.5 10l5.3-1.8L12 3z" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              原神 ビルド＆スコア・ダメージ計算機
            </h2>
            <p className="lab-card__desc">
              UID を入力するだけでキャラ・武器・聖遺物を自動取得。サポート向け会心なし判定、月・星反応対応ダメ計算、立ち絵ビルド＆編成カード作成ができます。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/hsr"
            className="lab-card is-active"
            style={{ "--card-accent": "#7c3aed" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="8" />
                  <path d="M4.5 12h15" />
                  <path d="M12 4a11 11 0 0 1 0 16" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              崩壊：スターレイル 遺物スコア＆速度計算機
            </h2>
            <p className="lab-card__desc">
              UID 入力でキャラ・光円錐・遺物6部位を取得。会心・撃破特効・持続・速度サポ自動判定、裏庭ラウンド行動回数チェック、編成カットインカード作成に対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>

          <Link
            href="/zzz"
            className="lab-card is-active"
            style={{ "--card-accent": "#d97706" } as CSSProperties}
          >
            <div className="lab-card__top">
              <span className="lab-card__tag">公開中</span>
              <span className="lab-card__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
            </div>
            <h2 className="lab-card__title">
              ゼンレスゾーンゼロ ディスクスコア計算機
            </h2>
            <p className="lab-card__desc">
              UID 入力でエージェント・音動機・ドライバディスク6枚を取得。強攻・異常・撃破・支援自動判定、状態異常ダメ計算、3人編成カットインカード作成に対応。
            </p>
            <span className="lab-card__cta">ツールを開く →</span>
          </Link>
        </section>
      </div>
    </main>
  );
}
