import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path((?!outlook(?:/|$)).*)", headers: securityHeaders },
      { source: "/outlook/:path*", headers: [
        ...securityHeaders.filter((header) => !["X-Frame-Options", "Content-Security-Policy"].includes(header.key)),
        { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://outlook.office.com https://outlook.office365.com https://outlook.live.com https://outlook.cloud.microsoft" },
      ] },
    ];
  },
};

export default config;
