import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma + better-sqlite3 为 Node 原生依赖，禁止打入客户端/Webpack 可解析图
  serverExternalPackages: [
    'better-sqlite3',
    'bindings',
    '@prisma/adapter-better-sqlite3',
    'prisma',
    '@prisma/client',
  ],
};

export default nextConfig;
