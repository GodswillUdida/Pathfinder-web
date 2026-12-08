import { ImageResponse } from "next/og";

export const alt = "Accountant Pathfinder — accounting courses and structured learning programmes";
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
          padding: "72px 84px",
          backgroundColor: "#0B1730",
          color: "#FFFFFF",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 16, height: 42, backgroundColor: "#EAB54B" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3 }}>ACCOUNTANT</span>
            <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: 3 }}>PATHFINDER</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#EAB54B", letterSpacing: 4, marginBottom: 22 }}>
            ACCOUNTING EDUCATION
          </div>
          <div style={{ fontSize: 68, lineHeight: 1.08, fontWeight: 700, letterSpacing: -2 }}>
            Learn with direction.
          </div>
          <div style={{ fontSize: 68, lineHeight: 1.08, fontWeight: 700, letterSpacing: -2, color: "#EAB54B" }}>
            Grow with confidence.
          </div>
          <div style={{ marginTop: 28, fontSize: 25, lineHeight: 1.4, color: "#C5CDDA" }}>
            Courses, programmes and cohort-based learning.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #34435D", paddingTop: 22 }}>
          <span style={{ fontSize: 18, color: "#C5CDDA", letterSpacing: 1 }}>ACCOUNTANTPATHFINDER.COM</span>
          <div style={{ width: 46, height: 8, backgroundColor: "#EAB54B" }} />
        </div>
      </div>
    ),
    size,
  );
}
