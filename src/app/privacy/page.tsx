import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "プライバシーポリシー・免責事項",
  description:
    "NSproduce Lab のプライバシーポリシー、広告配信（Google AdSense・Amazonアソシエイト）、YouTube APIサービスの利用、Cookie利用および免責事項について記載しています。",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <main className="lab-main">
      <div className="lab-container">
        <div className="lab-policy-wrap">
          <div className="lab-breadcrumb">
            <Link href="/">← NSproduce Lab トップへ</Link>
            {" ／ "}
            <Link href="/vrm">VRM Web Studioへ</Link>
            {" ／ "}
            <Link href="/trend">オシトレ・クロニクルへ</Link>
            {" ／ "}
            <Link href="/asmr">ASMR サウンドミキサーへ</Link>
            {" ／ "}
            <Link href="/guide">攻略動画まとめへ</Link>
            {" ／ "}
            <Link href="/genshin">原神ビルド計算機へ</Link>
          </div>

          <article className="lab-policy">
            <span className="lab-badge">PRIVACY &amp; DISCLAIMER</span>
            <h1 className="lab-hero__title">プライバシーポリシー・免責事項</h1>
            <p className="lab-policy__lead">
              NSproduce Lab（https://lab.nsproduce.com、以下「当サイト」）における利用者情報の取り扱い、外部API・広告配信の利用、および免責事項について以下の通り定めます。
            </p>

            <section className="lab-policy__section">
              <h2>1. 広告配信・アフィリエイトプログラムについて</h2>
              <p>
                当サイトでは、第三者配信の広告サービス（Google AdSense 等）およびアフィリエイトプログラム（Amazonアソシエイト等）を利用しています。
              </p>
              <p>
                広告配信事業者は、利用者の興味に応じた広告を表示するために Cookie を使用することがあります。Cookie を無効にする設定および Google AdSense に関する詳細は、
                <a
                  href="https://policies.google.com/technologies/ads?hl=ja"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google 広告 – ポリシーと規約
                </a>
                をご確認ください。
              </p>
              <p>
                なお、当サイトは Amazon.co.jp を宣伝しリンクすることによってサイトが紹介料を獲得できる手段を提供することを目的に設定されたアフィリエイトプログラムである、Amazonアソシエイト・プログラムの参加者です。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>2. アクセス解析ツールについて</h2>
              <p>
                当サイトでは、サイトの利用状況を把握し改善を行うために、Google によるアクセス解析ツール「Google アナリティクス（GA4）」を利用しています。Google アナリティクスはデータ収集のために Cookie を使用していますが、このデータは匿名で収集されており、個人を特定するものではありません。
              </p>
              <p>
                この機能は Cookie を無効にすることで収集を拒否することができます。規約の詳細は{" "}
                <a
                  href="https://marketingplatform.google.com/about/analytics/terms/jp/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google アナリティクス利用規約
                </a>{" "}
                をご確認ください。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>3. YouTube API サービスおよび外部AIサービスの利用について</h2>
              <p>
                当サイトの「攻略動画 横断まとめ＆比較ガイド（/guide）」および「オシトレ・クロニクル（/trend）」では、公開されている動画・トレンド情報の検索、メタ情報取得、公式埋め込み再生のために YouTube API サービス（YouTube Data API）および公開RSSを利用しています。
              </p>
              <p>
                本ツールをご利用いただくことにより、利用者は{" "}
                <a
                  href="https://www.youtube.com/t/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  YouTube 利用規約
                </a>{" "}
                に同意したものとみなされます。Google による情報の取り扱いについては{" "}
                <a
                  href="https://policies.google.com/privacy?hl=ja"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google プライバシーポリシー
                </a>{" "}
                をご確認ください。
              </p>
              <p>
                また、検索された公開動画の内容整理・要約・比較表生成、「オシトレ・クロニクル（/trend）」のトレンド分析、および「ASMR サウンドミキサー（/asmr）」のAIおまかせブレンド機能のために Google の AI API（Gemini API）を利用しています。AI入力欄には氏名・住所・電話番号などの個人情報を入力しないようお願いいたします。各動画の著作権および広告収益はすべて元の投稿者・権利者に帰属します。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>4. ブラウザ内保存（localStorage）・コメント投稿・レート制限について</h2>
              <p>
                当サイトのゲーム計算機ツール（原神・崩壊：スターレイル・ゼンレスゾーンゼロ等）および「ASMR サウンドミキサー（/asmr）」では、利便性向上のため、マイUID履歴・保存ビルド・お気に入り編成・ASMRマイプリセットをお使いの端末のブラウザ（localStorage）内に保存します。これらのデータが運営者へ自動送信されることはありません。
              </p>
              <p>
                当サイトの「VRM Web Studio（/vrm）」で読み込む VRM モデルファイルおよび Web カメラ映像は、すべてお使いの端末のブラウザ内（WebGL / MediaPipe WASM / IndexedDB）のみで処理・保存され、当サイトや第三者のサーバーへ送信・保存されることはありません（AIトラッキング用の学習済みモデルファイルのみ公開 CDN からブラウザへ読み込まれます）。保存した VRM 履歴は画面上の削除ボタンからいつでも消去できます。
              </p>
              <p>
                ページ内のコメント欄に投稿されたニックネーム・コメント本文はページ上に公開されます。個人情報や秘匿情報は入力しないでください。スパム対策およびAPIの不正利用・連打防止のため、投稿時や新規解析時にIPアドレスを一時的な回数制限（レート制限）にのみ使用し、個人を特定する目的での永続保存は行いません。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>5. 著作権・非公式ファンメイドツールに関する免責事項</h2>
              <p>
                当サイトの各ゲーム関連ツールは、HoYoverse（COGNOSPHERE PTE. LTD.）および各ゲームメーカー・権利元とは一切関係のない非公式のファンメイドツールです。ゲーム内のキャラクター・武器・装備・名称等の著作権および知的財産権は各権利元に帰属します。
              </p>
              <p>
                キャラクターおよび装備データの取得には外部API（
                <a
                  href="https://enka.network/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Enka.Network
                </a>{" "}
                および Mihomo API / StarRailRes）を利用しています。計算結果・AIによる要約や取得データの正確性には万全を期していますが、ゲームのアップデートや仕様変更等により差異が生じる場合があります。当サイトの利用により生じたいかなる損害についても責任を負いかねます。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>6. 独自コンテンツの著作権・無断複製およびスクレイピングの禁止</h2>
              <p>
                当サイトが独自に設計・制作したUIデザイン、ビルドカード・編成カードのレイアウト、スコア計算ロジック・編成バフ算出ロジック、テキスト・解説記事およびAPIエンドポイントの権利は当サイト運営者に帰属します。
              </p>
              <p>以下の行為を固く禁止します。</p>
              <ul>
                <li>当サイトのソースコード・デザイン・独自ロジックおよびASMR音源ファイルの無断抽出・複製・転載・再配布</li>
                <li>当サイトのAPI（画像プロキシ・AIスキャン・動画解析API・データ取得API等）への外部サイト・自動スクリプトからの直リンクおよび無断利用</li>
                <li>クローラー・スクレイパー等を用いた大量アクセスやデータの自動収集、iframe等による無断埋め込み</li>
              </ul>
              <p>
                ※当サイトから出力されたビルドカード・編成カード画像や攻略まとめURLのSNS（X 等）や個人ブログへのシェア・投稿は歓迎いたします。
              </p>
            </section>

            <section className="lab-policy__section">
              <h2>7. お問い合わせ</h2>
              <p>
                当サイトに関するお問い合わせ・掲載内容の削除依頼等は、
                <a
                  href="https://www.nsproduce.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  NSproduce 公式サイト
                </a>
                のお問い合わせ窓口よりご連絡ください。
              </p>
            </section>
          </article>
        </div>
      </div>
    </main>
  );
}
