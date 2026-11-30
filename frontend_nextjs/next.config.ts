import type { NextConfig } from "next";

// Inside Docker the API is reachable at the compose service name; running
// Next directly on the host it's localhost. One config covers both.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  experimental: {
    // Next clones and buffers proxied request bodies in memory, and silently
    // truncates anything over the default 10MB. A 15MB resume would then reach
    // the backend incomplete. The app allows 5 attachments, with a 20MB
    // transport cap per file in multer, so keep this above 5 x 20MB plus
    // multipart overhead. The service still rejects files over 15MB.
    proxyClientMaxBodySize: "105mb",
  },
  // Replaces the Vite dev proxy: /api/auth/login -> backend /auth/login
  async rewrites() {
    return {
      afterFiles: [{ source: "/api/:path*", destination: `${backendUrl}/:path*` }],
      fallback: [],
    };
  },
};

export default nextConfig;
