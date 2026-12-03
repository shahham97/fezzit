import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Hammad Saif Corp. — Web Development, SEO & Automation";
export const size = { width: 1200, height: 630 };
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
          padding: "72px 80px",
          background: "linear-gradient(145deg, #090B10 0%, #111824 55%, #090B10 100%)",
          color: "#E8E9EC",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top gold accent */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 6,
            background: "linear-gradient(90deg, #C6A875, #788C9B, #C6A875)",
          }}
        />

        {/* Brand mark + eyebrow */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 16,
                background: "#151C26",
                border: "1px solid rgba(198,168,117,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 30,
                fontWeight: 800,
                color: "#C6A875",
                letterSpacing: -1,
              }}
            >
              HS
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: "#E8E9EC" }}>Hammad Saif Corp.</span>
              <span style={{ fontSize: 15, color: "#C6A875", letterSpacing: 2, textTransform: "uppercase" }}>
                Digital Engineering Studio
              </span>
            </div>
          </div>
          <span style={{ fontSize: 18, color: "#788C9B" }}>hammadsaif.tech</span>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 960 }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, color: "#E8E9EC" }}>
            Engineering Digital Experiences That{" "}
            <span style={{ color: "#C6A875" }}>Move Businesses Forward.</span>
          </div>
          <div style={{ fontSize: 24, color: "#9BAAB8", lineHeight: 1.4 }}>
            Custom Web Applications · Shopify &amp; WordPress · Technical SEO · Workflow Automation
          </div>
        </div>

        {/* Footer strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(232,233,236,0.12)",
            paddingTop: 24,
            fontSize: 18,
            color: "#788C9B",
          }}
        >
          <span>Serving Australia, Europe &amp; Worldwide</span>
          <span style={{ color: "#C6A875" }}>Engineered for Momentum.</span>
        </div>
      </div>
    ),
    size,
  );
}
