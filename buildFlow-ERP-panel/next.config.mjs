/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Warning: Only enable this to bypass strict typechecking rules for front-end prototyping builds
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
