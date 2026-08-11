import { ImageResponse } from "next/og";

// Apple touch icon — the rounded tile iOS uses when the site is saved to the
// home screen or shown in rich link previews.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(150deg,#f6b45c 0%,#ec8f3e 46%,#d9591f 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 74,
              height: 74,
              borderRadius: 9999,
              marginBottom: 15,
              display: "flex",
              background: "#ffffff",
            }}
          />
          <div
            style={{
              width: 100,
              height: 11,
              borderRadius: 9999,
              display: "flex",
              background: "rgba(255,255,255,0.92)",
            }}
          />
        </div>
      </div>
    ),
    { ...size },
  );
}
