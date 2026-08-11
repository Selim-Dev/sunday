import { ImageResponse } from "next/og";

// Branded social-share card — what unfurls on WhatsApp, iMessage, Slack,
// LinkedIn, X, etc. Generated at build time as a static PNG.
export const alt = "Sunnyday Workspace — where every lead becomes a lasting relationship.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0b1b2b",
          padding: "96px",
          position: "relative",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {/* sunrise glow, top-right */}
        <div
          style={{
            position: "absolute",
            top: -260,
            right: -160,
            width: 760,
            height: 760,
            display: "flex",
            background:
              "radial-gradient(circle at center, rgba(233,163,61,0.40), rgba(233,163,61,0) 62%)",
          }}
        />
        {/* hairline horizon, bottom */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 8,
            display: "flex",
            background:
              "linear-gradient(90deg, rgba(246,180,92,0) 0%, #ec8f3e 50%, rgba(217,89,31,0) 100%)",
          }}
        />

        {/* brand lockup: tile + wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <div
            style={{
              width: 148,
              height: 148,
              borderRadius: 42,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundImage: "linear-gradient(150deg,#f6b45c 0%,#ec8f3e 46%,#d9591f 100%)",
              boxShadow: "0 26px 60px -16px rgba(217,89,31,0.65)",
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
                  width: 60,
                  height: 60,
                  borderRadius: 9999,
                  marginBottom: 12,
                  display: "flex",
                  background: "#ffffff",
                  boxShadow: "0 0 28px rgba(255,255,255,0.55)",
                }}
              />
              <div
                style={{
                  width: 82,
                  height: 9,
                  borderRadius: 9999,
                  display: "flex",
                  background: "rgba(255,255,255,0.92)",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 92,
                fontWeight: 700,
                color: "#fbfaf7",
                letterSpacing: -2,
                lineHeight: 1,
              }}
            >
              Sunnyday
            </div>
            <div
              style={{
                fontSize: 27,
                fontWeight: 600,
                letterSpacing: 9,
                color: "#9aa6b2",
                marginTop: 16,
              }}
            >
              WORKSPACE
            </div>
          </div>
        </div>

        {/* pitch */}
        <div
          style={{
            display: "flex",
            marginTop: 60,
            fontSize: 44,
            fontWeight: 500,
            color: "#dde3ea",
            maxWidth: 880,
            lineHeight: 1.28,
          }}
        >
          Where every lead becomes a lasting relationship.
        </div>

        {/* footer meta */}
        <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 64 }}>
          <div
            style={{
              width: 70,
              height: 6,
              borderRadius: 9999,
              display: "flex",
              background: "linear-gradient(90deg,#f6b45c,#d9591f)",
            }}
          />
          <div style={{ display: "flex", fontSize: 26, color: "#8b97a4", letterSpacing: 1 }}>
            Enterprise CRM · Leads · Pipeline · Insights
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
