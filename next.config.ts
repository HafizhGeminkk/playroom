import type { NextConfig } from "next";
// Strict mode double-mounts effects in dev, which would make a host leave and destroy their own room.
const nextConfig: NextConfig = { reactStrictMode: false, eslint: { ignoreDuringBuilds: true } };
export default nextConfig;
