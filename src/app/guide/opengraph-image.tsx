import { ImageResponse } from "next/og";

export const alt =
  "Game Strategy Video Aggregator & Comparison Guide | NSproduce Lab";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function GuideOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "28px",
          background:
            "linear-gradient(135deg, #e0f2fe 0%, #ede9fe 48%, #d1fae5 100%)",
          color: "#0f172a",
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
            borderRadius: "26px",
            border: "2px solid rgba(148, 163, 184, 0.45)",
            background: "rgba(255, 255, 255, 0.9)",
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
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #0284c7 0%, #10b981 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="7 5 19 12 7 19 7 5" />
                </svg>
              </div>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: "#0284c7",
                }}
              >
                NSPRODUCE LAB / GUIDE
              </span>
            </div>

            <span
              style={{
                padding: "8px 18px",
                borderRadius: "9999px",
                background: "#f0f9ff",
                border: "1.5px solid #7dd3fc",
                color: "#0369a1",
                fontSize: 18,
                fontWeight: 800,
              }}
            >
              YOUTUBE STRATEGY GUIDE
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <span
              style={{
                fontSize: 62,
                fontWeight: 800,
                lineHeight: 1.12,
                color: "#0f172a",
              }}
            >
              Game Guide Aggregator
            </span>
            <span
              style={{
                fontSize: 28,
                fontWeight: 600,
                color: "#475569",
              }}
            >
              Creator Ratings / Comparison Table / Timestamp Jump Player
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid #e2e8f0",
              paddingTop: "22px",
            }}
          >
            <div style={{ display: "flex", gap: "10px" }}>
              {[
                { label: "GENSHIN", color: "#0284c7", bg: "#e0f2fe" },
                { label: "STAR RAIL", color: "#7c3aed", bg: "#ede9fe" },
                { label: "ZZZ", color: "#d97706", bg: "#fef3c7" },
                { label: "MONSTER HUNTER", color: "#059669", bg: "#d1fae5" },
              ].map((tag) => (
                <span
                  key={tag.label}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "9999px",
                    background: tag.bg,
                    color: tag.color,
                    fontSize: 15,
                    fontWeight: 800,
                  }}
                >
                  {tag.label}
                </span>
              ))}
            </div>
            <span
              style={{
                fontSize: 21,
                fontWeight: 800,
                color: "#0284c7",
              }}
            >
              lab.nsproduce.com/guide
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
