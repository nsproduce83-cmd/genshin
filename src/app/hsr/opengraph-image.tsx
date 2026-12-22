import { ImageResponse } from "next/og";

export const alt =
  "Honkai: Star Rail Relic Score, Speed & Damage Calculator | NSproduce Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function HsrOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "28px",
          background:
            "linear-gradient(135deg, #090d1e 0%, #141c3c 52%, #1d1842 100%)",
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
            border: "3px solid rgba(228, 195, 120, 0.78)",
            background:
              "linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(228,195,120,0.03) 100%)",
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
                width="36"
                height="36"
                viewBox="0 0 100 100"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M50 6L61 39L94 50L61 61L50 94L39 61L6 50L39 39L50 6Z"
                  fill="#f3dc9b"
                />
              </svg>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#f3dc9b",
                }}
              >
                HONKAI: STAR RAIL BUILD TOOL
              </span>
            </div>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "9999px",
                border: "1.5px solid rgba(243, 220, 155, 0.58)",
                color: "#f3dc9b",
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              UID AUTO FETCH
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <span
              style={{
                fontSize: 64,
                fontWeight: 800,
                lineHeight: 1.12,
                color: "#fffdf7",
              }}
            >
              Star Rail Build Card
            </span>
            <span
              style={{
                fontSize: 30,
                fontWeight: 600,
                color: "#c7d6f5",
              }}
            >
              6-Relic Score / Speed Breakpoints / 4-Party Cut-In Card
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(228, 195, 120, 0.32)",
              paddingTop: "22px",
            }}
          >
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#f3dc9b",
              }}
            >
              NSproduce Lab
            </span>
            <span
              style={{
                fontSize: 22,
                fontWeight: 600,
                color: "#9aa7c4",
              }}
            >
              lab.nsproduce.com/hsr
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
