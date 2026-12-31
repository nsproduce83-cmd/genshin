"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function LabHeader() {
  const pathname = usePathname();
  const isGenshin = pathname?.startsWith("/genshin");
  const isHsr = pathname?.startsWith("/hsr");
  const isZzz = pathname?.startsWith("/zzz");
  const isGuide = pathname?.startsWith("/guide");
  const isAsmr = pathname?.startsWith("/asmr");
  const isTrend = pathname?.startsWith("/trend");
  const isVrm = pathname?.startsWith("/vrm");
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastScrollY = useRef(0);

  // ページ遷移したらモバイルメニューを閉じる
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    const handleScroll = () => {
      if (menuOpen) {
        setHidden(false);
        return;
      }
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollY.current;

      if (currentY <= 56) {
        setHidden(false);
        lastScrollY.current = currentY;
        return;
      }

      if (Math.abs(delta) < 6) {
        return;
      }

      if (delta > 0 && currentY > 72) {
        setHidden(true);
      } else if (delta < 0) {
        setHidden(false);
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [menuOpen]);

  return (
    <header className={`lab-header ${hidden ? "is-hidden" : ""}`}>
      <div className="lab-header__inner">
        <Link href="/" className="lab-header__brand">
          <strong>NSproduce</strong>
          <span>LAB</span>
        </Link>

        {/* PC用横並びナビ */}
        <nav className="lab-header__nav" aria-label="ラボナビゲーション">
          {isGenshin ? (
            <>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <Link href="/guide">攻略まとめ</Link>
              <a
                href="https://genshin.hoyoverse.com/ja/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                原神公式 ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/genshin/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                チャージ ↗
              </a>
            </>
          ) : isHsr ? (
            <>
              <Link href="/genshin">原神</Link>
              <Link href="/zzz">ZZZ</Link>
              <Link href="/guide">攻略まとめ</Link>
              <a
                href="https://hsr.hoyoverse.com/ja-jp/home"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                スタレ公式 ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/hsr/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                チャージ ↗
              </a>
            </>
          ) : isZzz ? (
            <>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/guide">攻略まとめ</Link>
              <a
                href="https://zenless.hoyoverse.com/ja-jp/main"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                ZZZ公式 ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/zzz/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                チャージ ↗
              </a>
            </>
          ) : isGuide ? (
            <>
              <Link href="/vrm">VRM</Link>
              <Link href="/trend">トレンド</Link>
              <Link href="/asmr">ASMR</Link>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          ) : isAsmr ? (
            <>
              <Link href="/vrm">VRM</Link>
              <Link href="/trend">トレンド</Link>
              <Link href="/guide">攻略まとめ</Link>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          ) : isTrend ? (
            <>
              <Link href="/vrm">VRM</Link>
              <Link href="/asmr">ASMR</Link>
              <Link href="/guide">攻略まとめ</Link>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          ) : isVrm ? (
            <>
              <Link href="/trend">トレンド</Link>
              <Link href="/asmr">ASMR</Link>
              <Link href="/guide">攻略まとめ</Link>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          ) : (
            <>
              <Link href="/vrm">VRM</Link>
              <Link href="/trend">トレンド</Link>
              <Link href="/asmr">ASMR</Link>
              <Link href="/genshin">原神</Link>
              <Link href="/hsr">スタレ</Link>
              <Link href="/zzz">ZZZ</Link>
              <Link href="/guide">攻略まとめ</Link>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="lab-header__main-site"
              >
                NSproduce ↗
              </a>
            </>
          )}
        </nav>

        {/* モバイル用ハンバーガーボタン */}
        <button
          type="button"
          className={`lab-header__burger ${menuOpen ? "is-open" : ""}`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* モバイル用ドロップダウンメニュー */}
      {menuOpen && (
        <nav
          className="lab-mobile-menu"
          aria-label="モバイルナビゲーション"
        >
          <div className="lab-mobile-menu__group">
            <span className="lab-mobile-menu__label">TOOLS</span>
            <Link href="/" onClick={() => setMenuOpen(false)}>
              NSproduce Lab トップ
            </Link>
            <Link href="/genshin" onClick={() => setMenuOpen(false)}>
              原神 ビルド＆スコア計算機
            </Link>
            <Link href="/hsr" onClick={() => setMenuOpen(false)}>
              崩壊：スターレイル 遺物スコア計算機
            </Link>
            <Link href="/zzz" onClick={() => setMenuOpen(false)}>
              ゼンレスゾーンゼロ ディスクスコア計算機
            </Link>
            <Link href="/guide" onClick={() => setMenuOpen(false)}>
              攻略動画 横断まとめ＆比較ガイド
            </Link>
            <Link href="/asmr" onClick={() => setMenuOpen(false)}>
              ASMR サウンドミキサー
            </Link>
            <Link href="/trend" onClick={() => setMenuOpen(false)}>
              オシトレ・クロニクル
            </Link>
            <Link href="/vrm" onClick={() => setMenuOpen(false)}>
              VRM Web Studio
            </Link>
          </div>

          {isGenshin && (
            <div className="lab-mobile-menu__group">
              <span className="lab-mobile-menu__label">GENSHIN LINKS</span>
              <Link href="/genshin/comments" onClick={() => setMenuOpen(false)}>
                みんなのコメント・掲示板
              </Link>
              <Link href="/genshin/faq" onClick={() => setMenuOpen(false)}>
                よくある質問・計算式ガイド
              </Link>
              <a
                href="https://genshin.hoyoverse.com/ja/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                原神 公式サイト ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/genshin/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                公式チャージセンター ↗
              </a>
            </div>
          )}

          {isHsr && (
            <div className="lab-mobile-menu__group">
              <span className="lab-mobile-menu__label">STAR RAIL LINKS</span>
              <Link href="/hsr/comments" onClick={() => setMenuOpen(false)}>
                みんなのコメント・掲示板
              </Link>
              <Link href="/hsr/faq" onClick={() => setMenuOpen(false)}>
                よくある質問・計算式ガイド
              </Link>
              <a
                href="https://hsr.hoyoverse.com/ja-jp/home"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                崩壊：スターレイル 公式サイト ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/hsr/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                公式チャージセンター ↗
              </a>
            </div>
          )}

          {isZzz && (
            <div className="lab-mobile-menu__group">
              <span className="lab-mobile-menu__label">ZZZ LINKS</span>
              <Link href="/zzz/comments" onClick={() => setMenuOpen(false)}>
                みんなのコメント・掲示板
              </Link>
              <Link href="/zzz/faq" onClick={() => setMenuOpen(false)}>
                よくある質問・計算式ガイド
              </Link>
              <a
                href="https://zenless.hoyoverse.com/ja-jp/main"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                ゼンレスゾーンゼロ 公式サイト ↗
              </a>
              <a
                href="https://sdk.hoyoverse.com/payment/zzz/index.html#/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                公式チャージセンター ↗
              </a>
            </div>
          )}

          {!isGenshin && !isHsr && !isZzz && (
            <div className="lab-mobile-menu__group">
              <span className="lab-mobile-menu__label">SITE</span>
              <a
                href="https://www.nsproduce.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
              >
                NSproduce 公式サイト ↗
              </a>
              <Link href="/privacy" onClick={() => setMenuOpen(false)}>
                プライバシーポリシー
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
