/** @type {import('next').NextConfig} */
const windowsProductionDistDir = process.platform === "win32" && process.env.NODE_ENV === "production"
  ? ".next-build"
  : undefined;

const nextConfig = {
  ...(windowsProductionDistDir ? { distDir: windowsProductionDistDir } : {}),
  reactStrictMode: true,
  transpilePackages: ["@fauward/relay-api", "@fauward/relay-ui"],
  async redirects() {
    return [
      // /business merged into /services — preserve anchor deep-links
      { source: "/business", destination: "/services", permanent: true },
      { source: "/business/:path*", destination: "/services/:path*", permanent: true },
    ];
  },
  // On Cloudflare the site's Worker hands the widget's paths to the widget's Worker (worker.ts); WIDGET_URL is
  // for running the two side by side on a developer's machine.
  async rewrites() {
    const widgetUrl = process.env.WIDGET_URL?.replace(/\/$/, "");
    const backendUrl = process.env.BACKEND_URL?.replace(/\/$/, "");
    return [
      ...(widgetUrl
        ? ["/ship/:path*", "/api/embed/token", "/api/widget/:path*"].map((source) => ({
            source,
            destination: `${widgetUrl}${source}`,
          }))
        : []),
      ...(backendUrl ? [{ source: "/api/v1/:path*", destination: `${backendUrl}/api/v1/:path*` }] : []),
    ];
  },
};

export default nextConfig;
