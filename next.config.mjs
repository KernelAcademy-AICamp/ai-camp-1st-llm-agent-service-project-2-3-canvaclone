/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "utfs.io",
      },
      {
        protocol: "https",
        hostname: "replicate.delivery",
      },
      {
        protocol: "https",
        hostname: "canva-clone-ali.vercel.app",
      },
      {
        protocol: "https",
        hostname: "nc-ott-bucket.s3.us-east-1.amazonaws.com",
      },
    ],
  },
  // Optimize for development performance
  reactStrictMode: true,
  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ['fabric', 'lucide-react', '@radix-ui/react-*'],
  },
};

export default nextConfig;
