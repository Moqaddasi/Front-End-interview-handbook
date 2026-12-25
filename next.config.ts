import type { NextConfig } from "next";

// Static export: the whole site is plain HTML/CSS/JS in `out/`, so it can be hosted on
// GitHub Pages, Netlify, Cloudflare Pages or any static server.
// Set BASE_PATH (e.g. "/fe-interview-handbook") when serving from a sub-path.
const basePath = process.env.BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
