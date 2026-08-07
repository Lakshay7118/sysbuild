import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },

  typescript: {
    // Warning: Only enable this to bypass strict typechecking rules for front-end prototyping builds
    ignoreBuildErrors: true,
  },

  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.29.140",
  ],
};

export default nextConfig;
