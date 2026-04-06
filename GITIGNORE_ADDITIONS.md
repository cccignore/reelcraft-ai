# .gitignore 建议补充

## 请将以下内容添加到 .gitignore 文件

```gitignore
# 生成的视频文件（避免提交到 Git）
public/generated-videos/*.mp4
public/generated-videos/*.webm
public/generated-videos/*.mov

# 但保留目录结构
!public/generated-videos/.gitkeep
!public/generated-videos/README.md
```

## 为什么要忽略视频文件？

1. **文件太大** - 视频文件通常几MB到几十MB
2. **不是源代码** - 生成的内容不应进入版本控制
3. **节省空间** - Git 仓库会快速膨胀
4. **用户隐私** - 用户生成的内容不应公开

## 如何手动添加

### 方式 1: 编辑器

```bash
# 使用 nano
nano .gitignore

# 使用 vim
vim .gitignore

# 使用 VS Code
code .gitignore
```

### 方式 2: 命令行追加

```bash
cat >> .gitignore << 'EOF'

# 生成的视频文件
public/generated-videos/*.mp4
public/generated-videos/*.webm
!public/generated-videos/.gitkeep
!public/generated-videos/README.md
EOF
```

## 验证

```bash
# 查看 .gitignore 内容
cat .gitignore | grep generated-videos

# 测试是否生效
git status
# 应该不会显示 .mp4 文件
```

## 清理已提交的视频文件（如果有）

```bash
# 从 Git 历史中移除（但保留本地文件）
git rm --cached public/generated-videos/*.mp4

# 提交更改
git commit -m "Remove generated videos from git"
```

