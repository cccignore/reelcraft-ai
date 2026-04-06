#!/bin/bash

echo "🎬 用图说 - 环境配置助手"
echo "================================"
echo ""

# 检查 .env.local 是否存在
if [ -f .env.local ]; then
    echo "⚠️  .env.local 文件已存在"
    read -p "是否覆盖? (y/N): " confirm
    if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
        echo "❌ 取消配置"
        exit 0
    fi
fi

# 创建 .env.local 文件
echo "📝 创建 .env.local 文件..."
cat > .env.local << 'EOF'
# Gemini API Key
# 获取地址: https://aistudio.google.com/apikey
GEMINI_API_KEY=
EOF

echo ""
echo "✅ .env.local 文件已创建"
echo ""
echo "📌 下一步："
echo "1. 访问 https://aistudio.google.com/apikey 获取 API Key"
echo "2. 编辑 .env.local 文件，填入你的 API Key"
echo "3. 运行 pnpm dev 启动项目"
echo ""
echo "💡 提示：你也可以手动创建 .env.local 文件并添加："
echo "   GEMINI_API_KEY=your_api_key_here"
echo ""

