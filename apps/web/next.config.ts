import type { NextConfig } from "next";
import path from "node:path";

// Audit candidate only. Inline hydration and CSS are still needed by this build;
// enforce a nonce-based policy only after validating the hosted wallet flows.
const reportOnlyCsp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://s2.coinmarketcap.com",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "frame-src 'none'",
  "worker-src 'self' blob:",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp }] : []),
];

const config: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg", "@kamino-finance/klend-sdk"],
  transpilePackages: ["@veydara/domain", "@veydara/cmc", "@veydara/chains", "@veydara/quant", "@veydara/protocols", "@veydara/execution", "@veydara/store", "@veydara/intent", "@veydara/auth", "@veydara/kamino"],
  turbopack: { root: path.join(import.meta.dirname, "../..") },
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  images: { remotePatterns: [{ protocol: "https", hostname: "s2.coinmarketcap.com" }] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
