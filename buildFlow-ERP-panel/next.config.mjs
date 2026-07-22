/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Warning: Only enable this to bypass strict lint rules for front-end prototyping builds
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Warning: Only enable this to bypass strict typechecking rules for front-end prototyping builds
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
