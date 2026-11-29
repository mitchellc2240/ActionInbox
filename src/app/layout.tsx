import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.ACTIONINBOX_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "ActionInbox — Turn your inbox into an action plan", template: "%s · ActionInbox" },
  description: "ActionInbox turns client emails and screenshots into clear summaries, tasks with due dates, and draft replies. Free during the beta.",
  applicationName: "ActionInbox",
  openGraph: {
    title: "ActionInbox — Turn your inbox into an action plan",
    description: "Paste an email or drop in a screenshot. Get a summary, tasks with due dates, and a draft reply.",
    type: "website",
    siteName: "ActionInbox",
  },
  twitter: { card: "summary_large_image", title: "ActionInbox", description: "Turn your inbox into an action plan." },
};

export const viewport: Viewport = { themeColor: "#194d3b" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
