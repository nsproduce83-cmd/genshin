"use client";

import { useState } from "react";

type GuideTab = "about" | "howto" | "faq";

export default function AsmrGuideSection() {
  const [tab, setTab] = useState<GuideTab>("about");

  return (
    <section
      className="asmr-guide"
      aria-label="ASMR サウンドミキサーのご案内とよくある質問"
    >
      <div className="asmr-guide-tabs" role="tablist" aria-label="ガイド切り替え">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "about"}
          onClick={() => setTab("about")}
          className={`asmr-guide-tab ${tab === "about" ? "is-active" : ""}`}
        >
          このツールについて
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "howto"}
          onClick={() => setTab("howto")}
          className={`asmr-guide-tab ${tab === "howto" ? "is-active" : ""}`}
        >
          使い方
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "faq"}
          onClick={() => setTab("faq")}
          className={`asmr-guide-tab ${tab === "faq" ? "is-active" : ""}`}
        >
          よくある質問（FAQ）
        </button>
      </div>

      <div className="asmr-guide-body" role="tabpanel">
        {tab === "about" && (
          <div className="asmr-guide__pane">
            <h2 className="asmr-guide__heading">ASMR サウンドミキサーとは？</h2>
            <p className="asmr-guide__lead">
              「ASMR サウンドミキサー」は、夜の雨音・焚き火・川のせせらぎ・温泉・深海・波の音・暴風と雷・交差点・電車のガタンゴトン・ドライブ車内・キーボード打鍵音・氷のグラス・美容室のシャワー・シャンプーの泡立て・居間の生活音・ブラウンノイズなど、全16種類の環境音を自分好みの音量バランスで重ね合わせて無限ループ再生できる無料Webツールです。アプリのインストールや会員登録は不要で、ブラウザを開いてすぐに作業用BGM・勉強・睡眠導入サウンドとしてご利用いただけます。
            </p>
          </div>
        )}

        {tab === "howto" && (
          <div className="asmr-guide__pane">
            <div className="asmr-guide__cards">
              <div className="asmr-guide__card">
                <h3>1. リングから音を選んで調合</h3>
                <p>
                  リング上のアイコンを押して音を追加し、下のスライダーや「0%」「100%」ボタンで好みのバランスに調整します。選択中のアイコンをもう一度押すと0%⇄100%を即切り替えできます。
                </p>
              </div>
              <div className="asmr-guide__card">
                <h3>2. おすすめ＆おまかせブレンド</h3>
                <p>
                  リング外側のメニューから人気の定番ブレンドをワンタップで試せるほか、今の気分を入力するだけで自動的に心地よい組み合わせを調合できます。
                </p>
              </div>
              <div className="asmr-guide__card">
                <h3>3. スリープタイマーで安心入眠</h3>
                <p>
                  15分・30分・60分のワンタップ指定に対応。終了15秒前から音量を滑らかにフェードアウトして自動停止するため、入眠を妨げません。
                </p>
              </div>
              <div className="asmr-guide__card">
                <h3>4. プリセット保存とURLシェア</h3>
                <p>
                  気に入った音量バランスは端末内に名前付きで保存できます。また現在のミックスはURLパラメータに自動反映されるため、そのままSNSでシェアしたりブックマークしたりできます。
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "faq" && (
          <div className="asmr-guide__pane">
            <div className="asmr-faq-list">
              <div className="asmr-faq-item">
                <p className="asmr-faq-item__q">
                  Q. スマートフォンの画面をロックしても音は流れ続けますか？
                </p>
                <p className="asmr-faq-item__a">
                  はい、バックグラウンド再生およびロック画面のメディアコントロール（Media Session API）に対応しています。端末の省電力モードやOSの仕様で再生が止まる場合は、画面輝度を下げた状態でご利用ください。
                </p>
              </div>
              <div className="asmr-faq-item">
                <p className="asmr-faq-item__q">
                  Q. 保存したマイプリセットはどこに保存されますか？
                </p>
                <p className="asmr-faq-item__a">
                  お使いのブラウザのローカルストレージ（localStorage）に保存されます。外部サーバーへ個人情報が送信されることはありませんが、ブラウザのサイトデータを削除するとプリセットも初期化されます。
                </p>
              </div>
              <div className="asmr-faq-item">
                <p className="asmr-faq-item__q">
                  Q. イヤホンで長時間聴く際の注意点はありますか？
                </p>
                <p className="asmr-faq-item__a">
                  聴覚保護のため、会話が聞こえる程度の控えめな音量（マスター音量50〜70%程度）でのご利用をおすすめします。本ツールはリラクゼーションや集中補助を目的としており、医療効果を保証するものではありません。
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
