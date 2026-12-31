"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LabFooter() {
  const pathname = usePathname();
  const isGuide = pathname?.startsWith("/guide");
  const isAsmr = pathname?.startsWith("/asmr");
  const isTrend = pathname?.startsWith("/trend");
  const isVrm = pathname?.startsWith("/vrm");

  return (
    <footer className={`lab-footer ${isAsmr ? "lab-footer--asmr" : ""}`}>
      <div className="lab-footer__inner">
        {isVrm ? (
          <p className="lab-footer__disclaimer">
            ※VRM Web Studio はブラウザ内のみで動作する無料VRMビューワー＆VTuberトラッキングツールです。
            <br />
            読み込んだVRMモデルデータおよびWebカメラ映像は一切外部サーバーへ送信・保存されません。
          </p>
        ) : isTrend ? (
          <p className="lab-footer__disclaimer">
            ※オシトレ・クロニクルは、各事務所・タレント・グループ・配信プラットフォーム公式とは無関係の非公式エンタメトレンド可視化ツールです。
            <br />
            トレンド・動画情報の取得には{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube Data API（YouTube 利用規約）
            </a>
            および公開RSSを利用しています。各名称・商標・動画等の権利はすべて各権利者に帰属します。
          </p>
        ) : isAsmr ? (
          <p className="lab-footer__disclaimer">
            ※ASMR サウンドミキサーはリラクゼーション・作業集中を目的とした無料Webツールであり、医療効果・治療効果を保証するものではありません。
            <br />
            聴覚保護のため過度な大音量での長時間再生はお控えください。また、使用音源の単独抽出・再配布は禁止しています。
          </p>
        ) : isGuide ? (
          <p className="lab-footer__disclaimer">
            ※本ツールは各ゲームタイトル公式とは無関係の非公式攻略サポートツールです。
            <br />
            動画の検索・メタ情報取得には{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
            >
              YouTube Data API（YouTube 利用規約）
            </a>
            を利用しており、各動画の著作権・広告収益はすべて元の投稿者および権利者に帰属します。
          </p>
        ) : (
          <p className="lab-footer__disclaimer">
            ※原神・崩壊：スターレイル・ゼンレスゾーンゼロ関連ツールは HoYoverse（COGNOSPHERE）非公式のファンメイドツールです。
            <br />
            キャラクター・装備データの取得には{" "}
            <a
              href="https://enka.network/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Enka.Network
            </a>{" "}
            および Mihomo API（StarRailRes）を利用しています。
          </p>
        )}

        <p className="lab-footer__copy">
          &copy; {new Date().getFullYear()}{" "}
          <a
            href="https://www.nsproduce.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            NSproduce
          </a>
          {" ／ "}
          <Link href="/privacy">プライバシーポリシー・免責事項</Link>
        </p>
      </div>
    </footer>
  );
}
