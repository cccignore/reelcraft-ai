#!/bin/bash

echo "🌐 使用代理启动 - 用图说"
echo "================================"
echo ""

# 默认代理地址（Clash 默认端口）
PROXY_HOST=${PROXY_HOST:-"127.0.0.1"}
PROXY_PORT=${PROXY_PORT:-"7890"}
PROXY_URL="http://${PROXY_HOST}:${PROXY_PORT}"

echo "📡 代理配置："
echo "   HTTP_PROXY: $PROXY_URL"
echo "   HTTPS_PROXY: $PROXY_URL"
echo ""

# 测试代理是否可用
echo "🔍 测试代理连接..."
if curl -x $PROXY_URL -s --connect-timeout 3 https://www.google.com > /dev/null 2>&1; then
    echo "✅ 代理连接成功"
else
    echo "⚠️  警告：无法通过代理访问 Google"
    echo "   请检查："
    echo "   1. 代理软件是否运行（Clash/V2Ray等）"
    echo "   2. 代理端口是否正确（默认：7890）"
    echo "   3. 代理是否允许访问 Google"
    echo ""
    read -p "是否继续启动? (y/N): " confirm
    if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
        echo "❌ 已取消启动"
        exit 1
    fi
fi

echo ""
echo "🚀 启动开发服务器..."
echo "   访问: http://localhost:3000"
echo "   配置检查: http://localhost:3000/dashboard/settings"
echo ""

# 设置代理环境变量并启动
export HTTP_PROXY=$PROXY_URL
export HTTPS_PROXY=$PROXY_URL
pnpm dev

