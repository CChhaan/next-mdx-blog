import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/categories",
        destination: "/labels",
        permanent: true,
      },
      {
        source: "/tags",
        destination: "/labels",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
