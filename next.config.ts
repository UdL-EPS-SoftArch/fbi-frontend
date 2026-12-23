import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // The registration page used to live under /users.
    return [{ source: "/users/register", destination: "/register", permanent: true }];
  },
};

export default nextConfig;
