/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  serverExternalPackages: ['node-appwrite'],
  images: {
    unoptimized: true,
  },
  ...(process.platform === 'win32' ? { experimental: { cpus: 1, workerThreads: false } } : {}),
  turbopack: {},
};

export default nextConfig;
