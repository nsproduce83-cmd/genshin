import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(145deg, #162244 0%, #24407a 48%, #3c9be8 100%)",
          borderRadius: "112px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "28px",
            borderRadius: "88px",
            border: "6px solid rgba(229, 201, 133, 0.75)",
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="220"
            height="220"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M50 6L61 39L94 50L61 61L50 94L39 61L6 50L39 39L50 6Z"
              fill="#f6df9d"
            />
            <circle cx="50" cy="50" r="10" fill="#ffffff" />
          </svg>
          <span
            style={{
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: "0.18em",
              marginTop: 12,
              color: "#ffffff",
            }}
          >
            BUILD
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
