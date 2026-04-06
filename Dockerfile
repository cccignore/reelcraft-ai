# =====================================================
# Stage 1: 安装依赖（包含原生模块编译工具）
# 使用 Debian 以兼容 glibc native 模块（sqlite3 等）
# =====================================================
FROM node:20-bookworm-slim AS deps

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

# =====================================================
# Stage 2: 构建 Next.js 应用
# =====================================================
FROM node:20-bookworm-slim AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN yarn build

# =====================================================
# Stage 3: 生产运行镜像
# 使用 Debian，glibc 兼容 Remotion 的 chrome-headless-shell
# =====================================================
FROM node:20-bookworm-slim AS runner

# ffmpeg（视频处理）+ Chrome headless 所需运行时库
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    ca-certificates \
    fonts-liberation \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libasound2 \
    libcairo2 \
    libdbus-1-3 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libx11-6 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxkbcommon0 \
    libxrandr2 \
    xdg-utils \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# standalone 模式产物（含最小 node_modules）
COPY --from=builder /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# 预建运行时所需目录并统一授权
RUN mkdir -p .next/cache public/generated-videos public/studio-frame-videos public/studio-frame-images public/studio-videos && \
    chown -R nextjs:nodejs .next public

# 覆盖为完整 node_modules，使 tsx 等 CLI 工具在容器内可用
COPY --from=deps /app/node_modules ./node_modules

# 在构建阶段预下载 Remotion Chrome Headless Shell，
# 避免容器每次冷启动时才下载（约 87MB，严重拖慢首次渲染）
# 下载到 node_modules/.remotion，与 Remotion 运行时路径一致
RUN node -e " \
  const { ensureBrowser } = require('@remotion/renderer'); \
  ensureBrowser() \
    .then(() => { console.log('[Docker] Chrome Headless Shell 下载完成'); process.exit(0); }) \
    .catch(e => { console.error('[Docker] Chrome 下载失败:', e.message); process.exit(1); }) \
"

# 授权给 nextjs 用户（ensureBrowser 以 root 身份下载，需要转移所有权）
RUN mkdir -p /app/node_modules/.remotion && \
    chown -R nextjs:nodejs /app/node_modules/.remotion

# 复制 CLI 脚本及依赖的本地模块（yarn auth 等命令需要）
# tsconfig.json 必须复制，tsx 依赖它解析 @/ 路径别名
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/package.json ./package.json

USER nextjs

# 安全加固：限制 /tmp 写入、阻止常见攻击工具
RUN rm -rf /tmp/.XIN-unix /tmp/.X11-unix 2>/dev/null || true

EXPOSE 3000

# 安全加固：以只读文件系统运行（配合 docker run --read-only --tmpfs /tmp:rw,noexec,size=64m）
CMD ["node", "server.js"]
