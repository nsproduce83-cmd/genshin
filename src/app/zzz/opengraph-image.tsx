import { ImageResponse } from "next/og";

export const alt =
  "Zenless Zone Zero Drive Disc Score & Build Card | NSproduce Lab";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ZzzOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "28px",
          background:
            "linear-gradient(135deg, #0b0c10 0%, #151822 55%, #1d1514 100%)",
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
            padding: "46px 56px",
            borderRadius: "24px",
            border: "3px solid rgba(212, 255, 0, 0.78)",
            background: "rgba(18, 20, 27, 0.9)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <svg
                width="34"
                height="34"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <polygon points="50,6 94,50 50,94 6,50" fill="#d4ff00" />
              </svg>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#d4ff00",
                }}
              >
                ZENLESS ZONE ZERO BUILD TOOL
              </span>
            </div>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "9999px",
                border: "1.5px solid rgba(212, 255, 0, 0.6)",
                color: "#d4ff00",
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              UID AUTO FETCH
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <span style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.12 }}>
              ZZZ Build Card
            </span>
            <span style={{ fontSize: 30, fontWeight: 600, color: "#d1d5db" }}>
              6-Disc Score / Anomaly Simulator / 3-Agent Cut-In Card
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(212, 255, 0, 0.3)",
              paddingTop: "22px",
            }}
          >
            <span style={{ fontSize: 22, fontWeight: 700, color: "#d4ff00" }}>
              NSproduce Lab
            </span>
            <span style={{ fontSize: 22, fontWeight: 600, color: "#9ca3af" }}>
              lab.nsproduce.com/zzz
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
