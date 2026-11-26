/** @type {import('next').NextConfig} */
const nextConfig = {
    output: 'standalone',
    outputFileTracingExcludes: {
        '**/*': ['./uploads/**/*', './.local/**/*', './.env.local'],
    },
    reactStrictMode: false,
    images: {
        remotePatterns: ['agrotop.com.vn', 'photo.znews.vn', 'i.ex-cdn.com', 'cdn2.tuoitre.vn', '103.90.226.164', 'api.agrotop.com.vn']
            .flatMap(hostname => ['http', 'https'].map(protocol => ({ protocol, hostname }))),
    },
};

export default nextConfig;
