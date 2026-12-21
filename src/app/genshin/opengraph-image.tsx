import { ImageResponse } from "next/og";

export const alt =
  "Genshin Build, Artifact Score & Damage Calculator | NSproduce Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function GenshinOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "28px",
          background:
            "linear-gradient(135deg, #10182e 0%, #1c2d54 48%, #284b7a 100%)",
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
            border: "3px solid rgba(229, 201, 133, 0.72)",
            background:
              "linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)",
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
                  fill="#f6df9d"
                />
              </svg>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: "#f6df9d",
                }}
              >
                GENSHIN BUILD &amp; SCORE TOOL
              </span>
            </div>
            <span
              style={{
                padding: "8px 18px",
                borderRadius: "9999px",
                border: "1.5px solid rgba(246, 223, 157, 0.55)",
                color: "#f6df9d",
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
                color: "#ffffff",
              }}
            >
              Genshin Build Card
            </span>
            <span
              style={{
                fontSize: 30,
                fontWeight: 600,
                color: "#bae6fd",
              }}
            >
              Artifact Score / Damage Simulator / 4-Party Resonance Card
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(229, 201, 133, 0.3)",
              paddingTop: "22px",
            }}
          >
            <div style={{ display: "flex", gap: "12px" }}>
              {["SCORE RANK", "PNG CARD", "4-PARTY", "PWA APP"].map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "9999px",
                    background: "rgba(56, 163, 232, 0.22)",
                    border: "1px solid rgba(125, 211, 252, 0.4)",
                    color: "#e0f2fe",
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
            <span
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#f6df9d",
              }}
            >
              lab.nsproduce.com/genshin
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
