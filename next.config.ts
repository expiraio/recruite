import type { NextConfig } from "next";
import path from "path";

// Use cwd so resolution uses this app's node_modules (run npm run dev from cvtheque)
const projectRoot = process.cwd();

const nextConfig: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer"],
  turbopack: {
    root: projectRoot,
  },
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.modules = [path.join(projectRoot, "node_modules"), ...(config.resolve.modules ?? ["node_modules"])];
    return config;
  },
  async headers() {
    const isProduction = process.env.NODE_ENV === "production";
    const securityHeaders: { key: string; value: string }[] = [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    if (isProduction) {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains; preload",
      });
    }
    securityHeaders.push({
      key: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https: blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://api.resend.com https://api.stripe.com https://api.github.com https://api.linkedin.com https://oauth2.googleapis.com https://login.microsoftonline.com https://graph.microsoft.com wss:",
        "frame-ancestors 'none'",
      ].join("; "),
    });
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
