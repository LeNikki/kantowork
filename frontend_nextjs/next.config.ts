import type { NextConfig } from "next";

// Inside Docker the API is reachable at the compose service name; running
// Next directly on the host it's localhost. One config covers both.
// Accept either "...onrender.com" or "...onrender.com/api" so a trailing /api
// does not produce doubled paths like /api/api/jobs on the backend.
const backendUrl = (process.env.BACKEND_URL ?? "http://localhost:3000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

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
      afterFiles: [
        // Unlike the rest of the API, health is mounted at /api/health on the
        // backend. The generic rewrite below would otherwise send it to /health.
        { source: "/api/health", destination: `${backendUrl}/api/health` },
        { source: "/api/:path*", destination: `${backendUrl}/:path*` },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
