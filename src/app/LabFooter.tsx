"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LabFooter() {
  const pathname = usePathname();
  const isGuide = pathname?.startsWith("/guide");

  return (
    <footer className="lab-footer">
      <div className="lab-footer__inner">
        {isGuide ? (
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
