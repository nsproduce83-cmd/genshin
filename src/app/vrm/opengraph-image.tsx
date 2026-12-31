import { ImageResponse } from "next/og";

export const alt = "VRM Web Studio｜ブラウザで動く無料VRMビューワー＆VTuberトラッキング | NSproduce Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function VrmOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "32px",
          background:
            "linear-gradient(128deg, #0d1021 0%, #1e1b4b 38%, #312e81 68%, #0f172a 100%)",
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
            border: "2px solid rgba(165, 180, 252, 0.28)",
            background: "rgba(17, 20, 34, 0.68)",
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
                  background: "linear-gradient(110deg, #6366f1, #a855f7)",
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#ffffff",
                }}
              >
                VRM 0.x / 1.0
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
                border: "1.5px solid rgba(129, 140, 248, 0.55)",
                background: "rgba(99, 102, 241, 0.16)",
                color: "#c7d2fe",
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: "0.08em",
              }}
            >
              100% LOCAL IN-BROWSER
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
                fontSize: 74,
                fontWeight: 900,
                lineHeight: 1.08,
                letterSpacing: "0.03em",
                color: "#ffffff",
                textShadow:
                  "0 0 28px rgba(99, 102, 241, 0.85), 0 0 42px rgba(168, 85, 247, 0.55)",
              }}
            >
              VRM WEB STUDIO
            </span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: "#e0e7ff",
              }}
            >
              Drag &amp; Drop VRM Viewer / Webcam Face &amp; Arm Tracking / OBS Chroma Key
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
                { label: "DRAG & DROP", color: "#c7d2fe", bg: "rgba(99, 102, 241, 0.25)" },
                { label: "FACE & GAZE", color: "#f0abfc", bg: "rgba(168, 85, 247, 0.25)" },
                { label: "ARM POSE", color: "#6ee7b7", bg: "rgba(16, 185, 129, 0.22)" },
                { label: "OBS MODE", color: "#7dd3fc", bg: "rgba(56, 189, 248, 0.22)" },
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
                color: "#a5b4fc",
              }}
            >
              lab.nsproduce.com/vrm
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
