/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static HTML export — outputs to ./out so the site can be hosted on any
  // static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.).
  // This is ideal for a Chrome Web Store privacy-policy URL.
  output: "export",
  images: {
    unoptimized: true,
  },
  // Emit /privacy/index.html so the URL works without a trailing-slash rewrite.
  trailingSlash: true,
};

export default nextConfig;
