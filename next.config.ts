import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // florabrothers.com resolves to this same deployment. Serving byte-identical HTML on two
  // domains split the search signals and had Google surfacing the legacy name, so the old
  // domain now folds into the brand one, path and all.
  //
  // 308 permanent, which is what transfers ranking to the destination — but browsers cache
  // it hard, so reversing this later will not un-redirect anyone who has already hit it.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "(www\\.)?florabrothers\\.com" }],
        destination: "https://www.encorewoodworx.com/:path*",
        permanent: true,
      },
    ];
  },
  // Markdown copy of each public page: /services.md, /index.md. See app/md.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/:path*.md", destination: "/md/:path*" }],
      afterFiles: [],
      fallback: [],
    };
  },
  // Points AI tools at llms.txt. The .md copies are left out: they send their own Link header.
  async headers() {
    return [
      {
        source: "/:path((?!.*\\.md$).*)",
        headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"' }],
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.etsystatic.com" },
      { protocol: "https", hostname: "img1.wsimg.com" },
    ],
  },
};

export default nextConfig;
