const withMDX = require("@next/mdx")();
const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Configure `pageExtensions` to include MDX files
  pageExtensions: ["js", "jsx", "mdx", "ts", "tsx"],
  // 输出 standalone 模式，供 Docker 镜像使用
  output: "standalone",
  // 将 Remotion 相关包排除在 Next.js webpack 打包之外
  // @remotion/bundler 依赖 @rspack 原生二进制，必须在 Node.js 运行时直接加载
  serverExternalPackages: [
    "@remotion/bundler",
    "@remotion/renderer",
    "@remotion/compositor-darwin-arm64",
    "@rspack/binding-darwin-arm64",
    "@rspack/binding",
    "@rspack/core",
    "remotion",
  ],
  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      remotion: path.resolve(__dirname, "node_modules/remotion"),
    };
    // react/react-dom alias 仅客户端需要（修复 Remotion 多 React 实例冲突）
    // 服务端由 Next.js 自行管理 React 实例，强制 alias 会破坏 SSR hooks 上下文
    if (!isServer) {
      config.resolve.alias.react = path.resolve(__dirname, "node_modules/react");
      config.resolve.alias["react-dom"] = path.resolve(__dirname, "node_modules/react-dom");
    }
    return config;
  },
};

module.exports = withMDX(nextConfig);
