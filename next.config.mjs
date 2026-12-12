import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";
export default (phase) => ({
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: "http://127.0.0.1:8000/api/:path*",
            },
          ];
        },
      }
    : { output: "export" }),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  trailingSlash: true,
  devIndicators: false,
  webpack(config, { webpack }) {
    // MathJax's Node version fallback calls require in browsers without this constant.
    config.plugins.push(
      new webpack.DefinePlugin({ PACKAGE_VERSION: JSON.stringify("3.2.1") }),
    );
    return config;
  },
});
