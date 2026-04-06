#!/bin/bash

echo "🧹 清理生成的视频文件"
echo "================================"
echo ""

VIDEOS_DIR="public/generated-videos"

# 检查目录是否存在
if [ ! -d "$VIDEOS_DIR" ]; then
  echo "❌ 视频目录不存在: $VIDEOS_DIR"
  exit 1
fi

# 统计视频数量和大小
VIDEO_COUNT=$(find "$VIDEOS_DIR" -name "*.mp4" | wc -l)
TOTAL_SIZE=$(du -sh "$VIDEOS_DIR" | cut -f1)

echo "📊 当前状态："
echo "   视频数量: $VIDEO_COUNT"
echo "   占用空间: $TOTAL_SIZE"
echo ""

if [ $VIDEO_COUNT -eq 0 ]; then
  echo "✨ 没有需要清理的视频文件"
  exit 0
fi

# 列出所有视频
echo "📹 视频列表:"
ls -lh "$VIDEOS_DIR"/*.mp4 2>/dev/null | awk '{print "   " $9 " (" $5 ")"}'
echo ""

# 询问清理选项
echo "请选择清理选项："
echo "1) 删除所有视频"
echo "2) 删除 7 天前的视频"
echo "3) 删除 30 天前的视频"
echo "4) 取消"
echo ""

read -p "请输入选项 (1-4): " option

case $option in
  1)
    echo ""
    read -p "⚠️  确定要删除所有 $VIDEO_COUNT 个视频吗? (yes/NO): " confirm
    if [ "$confirm" = "yes" ]; then
      rm -f "$VIDEOS_DIR"/*.mp4
      echo "✅ 已删除所有视频文件"
    else
      echo "❌ 已取消"
    fi
    ;;
  2)
    DELETED=$(find "$VIDEOS_DIR" -name "*.mp4" -mtime +7 -delete -print | wc -l)
    echo "✅ 已删除 $DELETED 个 7 天前的视频"
    ;;
  3)
    DELETED=$(find "$VIDEOS_DIR" -name "*.mp4" -mtime +30 -delete -print | wc -l)
    echo "✅ 已删除 $DELETED 个 30 天前的视频"
    ;;
  4)
    echo "❌ 已取消清理"
    ;;
  *)
    echo "❌ 无效选项"
    ;;
esac

echo ""
echo "📊 清理后状态："
VIDEO_COUNT=$(find "$VIDEOS_DIR" -name "*.mp4" | wc -l)
TOTAL_SIZE=$(du -sh "$VIDEOS_DIR" | cut -f1)
echo "   视频数量: $VIDEO_COUNT"
echo "   占用空间: $TOTAL_SIZE"

