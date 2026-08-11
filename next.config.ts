import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the dev overlay badge out of the sidebar's bottom-left corner.
  devIndicators: {
    position: "bottom-right",
  },
};

export default nextConfig;
