import { ImageResponse } from "next/og";

export const alt = "NSproduce Lab — Web Tools & Interactive Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #0b1120 0%, #111a2e 55%, #172544 100%)",
          color: "#f1f5f9",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <span
            style={{
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: "#ffffff",
            }}
          >
            NSproduce
          </span>
          <span
            style={{
              padding: "6px 16px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #38a3e8 0%, #6366f1 100%)",
              color: "#ffffff",
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.1em",
            }}
          >
            LAB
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
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#7dd3fc",
            }}
          >
            FREE WEB TOOLS &amp; GAME CALCULATORS
          </span>
          <span
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.12,
              color: "#ffffff",
            }}
          >
            NSproduce Lab
          </span>
          <span
            style={{
              fontSize: 26,
              color: "#94a3b8",
            }}
          >
            Game Build Calculators / Video Guide / ASMR Mixer / Oshi-Tre Chronicle
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148, 163, 184, 0.25)",
            paddingTop: "24px",
            fontSize: 22,
            color: "#7dd3fc",
          }}
        >
          <span>lab.nsproduce.com</span>
          <span style={{ color: "#94a3b8" }}>Interactive Web Tools</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
