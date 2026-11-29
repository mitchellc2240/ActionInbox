import { ImageResponse } from "next/og";

export const alt = "ActionInbox — Turn your inbox into an action plan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "80px", background: "#fafbf7", color: "#202f28", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 700 }}>
        <div style={{ width: 64, height: 64, borderRadius: 16, background: "#194d3b", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 4-2 10v6h20v-6L20 4Z" /><path d="M2 14h6l2 3h4l2-3h6" /></svg>
        </div>
        ActionInbox
      </div>
      <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, marginTop: 48, lineHeight: 1.05 }}>Turn your inbox into</div>
      <div style={{ fontSize: 76, fontWeight: 400, fontStyle: "italic", color: "#194d3b", letterSpacing: -2, lineHeight: 1.1 }}>an action plan.</div>
      <div style={{ fontSize: 30, color: "#4f5a52", marginTop: 36 }}>Summaries, tasks with due dates, and draft replies from any email.</div>
    </div>,
    size,
  );
}
