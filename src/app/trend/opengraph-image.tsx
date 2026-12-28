import { ImageResponse } from "next/og";

export const alt = "オシトレ・クロニクル｜芸能・推し活トレンド視覚化 | NSproduce Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function TrendOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "32px",
          background:
            "linear-gradient(128deg, #140529 0%, #3d085c 25%, #961052 52%, #0b466e 80%, #1d1452 100%)",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 56px",
            borderRadius: "28px",
            border: "2px solid rgba(255, 255, 255, 0.22)",
            background: "rgba(15, 10, 36, 0.56)",
          }}
        >
          {/* Top Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span
                style={{
                  padding: "6px 16px",
                  borderRadius: "9999px",
                  background: "linear-gradient(110deg, #ff2e93, #00c8ff)",
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#ffffff",
                }}
              >
                LIVE TREND
              </span>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#e2e8f0",
                }}
              >
                NSPRODUCE LAB
              </span>
            </div>

            <span
              style={{
                padding: "8px 18px",
                borderRadius: "9999px",
                border: "1.5px solid rgba(0, 245, 212, 0.55)",
                background: "rgba(0, 245, 212, 0.14)",
                color: "#5eead4",
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: "0.08em",
              }}
            >
              ENTERTAINMENT &amp; OSHI-KATSU
            </span>
          </div>

          {/* Center Title */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <span
              style={{
                fontSize: 70,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: "0.03em",
                color: "#ffffff",
                textShadow:
                  "0 0 28px rgba(255, 46, 147, 0.8), 0 0 42px rgba(0, 200, 255, 0.5)",
              }}
            >
              OSHI-TRE CHRONICLE
            </span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#f8fafc",
              }}
            >
              Real-Time Entertainment Trend Stream / Keyword Orbit / Time Machine
            </span>
          </div>

          {/* Bottom Tags & URL */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid rgba(255, 255, 255, 0.16)",
              paddingTop: "22px",
            }}
          >
            <div style={{ display: "flex", gap: "10px" }}>
              {[
                { label: "IDOL", color: "#f9a8d4", bg: "rgba(255, 46, 147, 0.24)" },
                { label: "K-POP", color: "#d8b4fe", bg: "rgba(168, 85, 247, 0.26)" },
                { label: "VTUBER", color: "#5eead4", bg: "rgba(0, 245, 212, 0.2)" },
                { label: "ACTOR & MUSIC", color: "#fde047", bg: "rgba(253, 224, 71, 0.2)" },
              ].map((tag) => (
                <span
                  key={tag.label}
                  style={{
                    padding: "7px 15px",
                    borderRadius: "9999px",
                    background: tag.bg,
                    color: tag.color,
                    fontSize: 16,
                    fontWeight: 800,
                  }}
                >
                  {tag.label}
                </span>
              ))}
            </div>
            <span
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: "#5eead4",
              }}
            >
              lab.nsproduce.com/trend
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
