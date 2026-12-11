import { ImageResponse } from "next/og";

export const alt = "Trimestra: facturas, gastos e impuestos para autónomos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when a Trimestra link is shared on social networks and chats. */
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
          background: "#05070d",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(45,212,196,0.22), transparent 45%), radial-gradient(circle at 10% 100%, rgba(22,119,240,0.2), transparent 50%)",
          color: "#e8eef6",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="84" height="84" viewBox="-42 -42 84 84">
            <polygon points="0,-40 34.6,-20 0,0 -34.6,-20" fill="#2DD4C4" />
            <polygon points="-34.6,-20 0,0 0,40 -34.6,20" fill="#13A89E" />
            <polygon points="0,0 34.6,-20 34.6,20 0,40" fill="#1677F0" />
          </svg>
          <span style={{ fontSize: 56, fontWeight: 800, color: "#ffffff" }}>Trimestra</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <span style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, color: "#ffffff", maxWidth: 980 }}>
            Facturas, gastos e impuestos para autónomos
          </span>
          <span style={{ fontSize: 32, color: "#aeb9c8" }}>IVA e IGIC · Modelos trimestrales · Hecho en Canarias</span>
        </div>
        <span style={{ fontSize: 26, color: "#2dd4c4", letterSpacing: 2 }}>trimestra.danoglez.dev</span>
      </div>
    ),
    size,
  );
}
