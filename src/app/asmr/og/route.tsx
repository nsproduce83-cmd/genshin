import { ImageResponse } from "next/og";
import { ASMR_TRACKS, DEFAULT_VOLUMES } from "@/lib/asmr/tracks";

const TRACK_EN_LABEL: Record<string, string> = {
  rain: "Night Rain",
  fire: "Campfire",
  stream: "Mountain Stream",
  onsen: "Hot Spring (Onsen)",
  deepsea: "Deep Sea",
  waves: "Calm Waves",
  storm: "Storm & Thunder",
  city: "City Street",
  train: "Train Ride",
  drive: "Car Drive",
  typing: "Keyboard Typing",
  ice: "Melting Ice Glass",
  shower: "Salon Shower",
  shampoo: "Shampoo Foam",
  living: "Cozy Living Room",
  brown: "Brown Noise",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const hasAnyParam = ASMR_TRACKS.some((t) => searchParams.has(t.id));
  const volumes: Record<string, number> = {};

  ASMR_TRACKS.forEach((track) => {
    if (!hasAnyParam) {
      volumes[track.id] = DEFAULT_VOLUMES[track.id] ?? 0;
      return;
    }
    const raw = searchParams.get(track.id);
    const parsed = raw !== null ? parseFloat(raw) : 0;
    volumes[track.id] = !Number.isNaN(parsed)
      ? Math.min(1, Math.max(0, parsed))
      : 0;
  });

  const activeTracks = ASMR_TRACKS.map((t) => ({
    ...t,
    enLabel: TRACK_EN_LABEL[t.id] ?? t.id,
    volume: volumes[t.id] ?? 0,
  }))
    .filter((t) => t.volume > 0)
    .sort((a, b) => b.volume - a.volume);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "52px 64px",
          background:
            "linear-gradient(135deg, #0b1120 0%, #17233d 52%, #0f172a 100%)",
          color: "#f1f5f9",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "8px 20px",
                borderRadius: "9999px",
                backgroundColor: "rgba(56, 163, 232, 0.2)",
                border: "1px solid rgba(125, 211, 252, 0.45)",
                color: "#7dd3fc",
                fontSize: "20px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              CUSTOM ASMR SOUND MIX
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "24px",
                fontWeight: 800,
                color: "#e2e8f0",
              }}
            >
              <span>NSproduce</span>
              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: "8px",
                  background:
                    "linear-gradient(135deg, #38a3e8 0%, #6366f1 100%)",
                  color: "#ffffff",
                  fontSize: "16px",
                }}
              >
                LAB
              </span>
            </div>
          </div>

          <div
            style={{
              fontSize: "48px",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
              color: "#ffffff",
            }}
          >
            ASMR Sound Mixer
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            backgroundColor: "rgba(17, 26, 46, 0.85)",
            border: "1px solid rgba(148, 163, 184, 0.28)",
            borderRadius: "24px",
            padding: "30px 38px",
          }}
        >
          {activeTracks.length > 0 ? (
            activeTracks.slice(0, 4).map((track) => {
              const percent = Math.round(track.volume * 100);
              return (
                <div
                  key={track.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "26px",
                      fontWeight: 700,
                    }}
                  >
                    <span>{track.enLabel}</span>
                    <span style={{ color: track.accent }}>{percent}%</span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "16px",
                      backgroundColor: "rgba(51, 65, 85, 0.8)",
                      borderRadius: "9999px",
                      display: "flex",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${percent}%`,
                        height: "100%",
                        backgroundColor: track.accent,
                        borderRadius: "9999px",
                      }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ fontSize: "26px", color: "#94a3b8" }}>
              Blend your favorite ambient &amp; ASMR sounds in the browser
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "20px",
            color: "#94a3b8",
          }}
        >
          <span>lab.nsproduce.com/asmr</span>
          <span style={{ color: "#cbd5e1", fontWeight: 600 }}>
            Sleep Timer · Auto Blend · URL Share
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    }
  );
}
