import { ImageResponse } from "next/og";

export const alt = "Clipora – Calm, private, and self-hosted notes";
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
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(135deg, #ffffff 0%, #fff8dc 55%, #e8f0fe 100%)",
          color: "#202124",
          padding: "72px 80px"
        }}
      >
        <div style={{ position: "absolute", width: 420, height: 420, borderRadius: 999, background: "rgba(251,188,4,.16)", right: -100, top: -140 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 66, height: 66 }}>
              <svg width="66" height="66" viewBox="0 0 64 64">
                <path d="M50 27.5C50 16.73 41.94 8 32 8s-18 8.73-18 19.5c0 6.61 3.04 12.46 7.69 15.98 1.5 1.14 2.31 2.68 2.31 4.27V49h16v-1.25c0-1.59.81-3.13 2.31-4.27C46.96 39.96 50 34.11 50 27.5Z" fill="#fbbc04" />
                <path d="M27 49h10v3.25A3.75 3.75 0 0 1 33.25 56h-2.5A3.75 3.75 0 0 1 27 52.25V49Z" fill="#f57c00" />
                <path d="M25 47h14v5H25z" fill="#fff8e1" />
                <path d="M35.5 22.5h-5.75a5.25 5.25 0 0 0 0 10.5h6.5a3.75 3.75 0 0 0 0-7.5H31" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span style={{ fontSize: 38, fontWeight: 700, letterSpacing: "-1px" }}>Clipora</span>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 48 }}>
            <div style={{ display: "flex", flexDirection: "column", maxWidth: 760 }}>
              <span style={{ fontSize: 68, lineHeight: 1.05, fontWeight: 700, letterSpacing: "-3.5px" }}>Your ideas, calmly organized.</span>
              <span style={{ marginTop: 24, fontSize: 27, lineHeight: 1.35, color: "#5f6368" }}>Private notes, images, checklists, and free Docker self-hosting.</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, width: 250 }}>
              {["Notes & images", "Labels & search", "Self-host for €0"].map((item) => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid #dadce0", borderRadius: 16, background: "rgba(255,255,255,.82)", padding: "13px 16px", fontSize: 19 }}>
                  <span style={{ display: "flex", width: 9, height: 9, borderRadius: 99, background: "#fbbc04" }} />{item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
