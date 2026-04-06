# Studio 卡顿风险清单（2026-03-25）

本文整理当前代码中**可能导致 Studio 编辑器、预览、导出、播放链路卡顿**的主要原因，按严重度分级。

## 结论摘要

当前卡顿更像是多个问题叠加造成：

1. **Studio 页状态过于集中**，导致一次更新带动整页重渲染。
2. **轮询、SSE、自动保存同时修改整份 project**，放大渲染抖动和状态覆盖风险。
3. **Remotion 预览与时间轴联动成本高**，拖动和播放时容易掉帧。
4. **媒体流接口与导出链路偏重**，会放大首帧延迟、seek 卡顿和导出等待。
5. **运行时架构为单副本 + 文件/SQLite 存储**，在负载上来后容易形成系统性瓶颈。

---

## 高风险

### 1. Studio 页面状态扇出过大
- `app/dashboard/studio/page.tsx:467-599`
- `app/dashboard/studio/page.tsx:1635-1936`

问题：
- `StudioPage` 持有几乎所有编辑态：project、timeline、preview、chat、agent logs、batch progress、render 状态、selection、zoom 等。
- 任意小状态变化都可能带动 `KeyframeList`、`PreviewPlayer`、`TimelineShell`、右侧面板等一起 rerender。

影响：
- 编辑输入、切换帧、播放预览、拖动时间轴时容易产生整页级卡顿。

### 2. 视频轮询会整树替换 currentProject
- `app/dashboard/studio/page.tsx:676-713`

问题：
- 有关键帧在生成视频时，每 6 秒拉取整个 project。
- 返回后直接 `setCurrentProject` 整体替换，只特殊保留了本地 `layers`。

影响：
- 容易覆盖其它未保存的本地编辑（title/text/transitions/sceneKits）。
- 会触发大面积子树重渲染，造成编辑器顿挫。

### 3. autosave 与轮询 / SSE 并发修改同一 project
- `app/dashboard/studio/page.tsx:715-746`
- `app/dashboard/studio/page.tsx:840-906`
- `app/dashboard/studio/page.tsx:920-976`
- `app/dashboard/studio/page.tsx:1362-1500`

问题：
- autosave 在 1.5s 后 PATCH 整个项目快照。
- creative-agent SSE、AI agent SSE、轮询、手动刷新都在并发改同一个 `currentProject`。

影响：
- 旧状态覆盖新状态的风险高。
- UI 容易抖动，保存后又被轮询结果冲掉。

### 4. 批量视频流程存在嵌套轮询
- `app/dashboard/studio/page.tsx:1532-1554`
- `app/dashboard/studio/page.tsx:1556-1599`
- `app/dashboard/studio/page.tsx:676-713`

问题：
- 每帧视频完成等待逻辑每 4 秒轮询一次。
- 同时全局视频轮询也可能仍在运行。

影响：
- 重复请求、重复整项目替换、重复 UI 刷新明显。
- 批量处理时卡顿体感会更强。

### 5. 预览播放器始终运行完整 Remotion 组合
- `components/dashboard/studio/preview-player.tsx:32-35`
- `components/dashboard/studio/preview-player.tsx:87-95`
- `components/dashboard/studio/preview-player.tsx:145-158`

问题：
- 小窗预览下，仍以完整 composition 逻辑运行 `StudioVideo`。
- composition 尺寸仍按 1920×1080 / 1080×1920 / 1080×1080 逻辑执行。

影响：
- 在较弱客户端上容易掉帧。
- 播放和拖动时主线程压力大。

### 6. 播放帧同步会驱动上层整页更新
- `components/dashboard/studio/preview-player.tsx:105-122`
- `app/dashboard/studio/page.tsx:556-607`
- `app/dashboard/studio/page.tsx:1737-1772`

问题：
- `PreviewPlayer` 播放时频繁回传 `onFrameChange`。
- 页面将其存成 `previewFrame`，再去推导 `activeRange`、同步选中态和时间轴。

影响：
- 播放器时钟会反向驱动整个编辑器 UI 更新。
- 很容易造成播放/拖动时卡顿。

### 7. 时间轴计算和渲染量较大
- `components/dashboard/studio/timeline/timeline-shell.tsx:80-153`
- `components/dashboard/studio/timeline/timeline-shell.tsx:177-191`
- `components/dashboard/studio/timeline/timeline-shell.tsx:224-368`
- `components/dashboard/studio/timeline/timeline-clip.tsx:40-70`

问题：
- 时间轴需要重复计算 ranges、kitClips、宽度、总帧数。
- 同时渲染 clip、caption、transition 多层元素。
- pointermove 拖动与 resize 过程中持续触发更新。

影响：
- 项目一大，时间轴会成为主卡点之一。

### 8. 拖拽/几何编辑路径会持续提交 React 状态
- `components/dashboard/studio/timeline/timeline-clip.tsx:40-70`
- `app/dashboard/studio/page.tsx:1226-1270`
- `components/dashboard/studio/element-inspector.tsx:143-163`
- `app/dashboard/studio/page.tsx:1886-1897`
- `app/dashboard/studio/page.tsx:715-739`

问题：
- 拖拽 resize、几何编辑 move/resize 时，持续走 `updateProject`。
- 同时会不断重新触发 autosave 计时。

影响：
- 拖动时容易出现明显卡顿、延迟和保存抖动。

### 9. 视频流接口先整文件读入内存
- `app/api/studio/frame-video/stream/[filename]/route.ts:58-98`
- `app/api/studio/video/[filename]/route.ts:43-82`

问题：
- Range 请求前先 `readFile()` 整个 MP4，再做内存切片。

影响：
- 首帧延迟高。
- seek 时更容易卡。
- 并发播放/下载时内存峰值会被放大。

### 10. 每次导出都重新 bundle Remotion
- `app/api/studio/render/[id]/route.ts:165-191`

问题：
- 导出前调用 `bundle()`，且 `enableCaching: false`。

影响：
- 用户点击“导出视频”后会先经历一段明显冷启动等待。

### 11. Remotion 场景本身存在高过绘 / 高解码压力
- `lib/remotion/compositions/LayerScene.tsx:175-190`
- `lib/remotion/compositions/LayerScene.tsx:244-257`
- `lib/remotion/compositions/LayerScene.tsx:591-593`
- `lib/remotion/compositions/KeyframeScene.tsx:380-423`
- `lib/remotion/compositions/KeyframeScene.tsx:540-542`

问题：
- 多层全屏 image/video/background/overlay 可同时叠加。
- `OffthreadVideo`、粒子/网格/orb 等背景特效会进一步提高成本。

影响：
- 预览和导出都会变慢。
- 复杂镜头下卡顿更明显。

### 12. 单副本 + 进程内重任务，容易形成运行时瓶颈
- `k8s/deployment.yaml:10`
- `app/api/studio/render/[id]/route.ts:56-65`
- `app/api/auto-video-jobs/route.ts:118-119`
- `lib/auto-video/engine.ts:1962-2004`

问题：
- 当前部署为单副本。
- 渲染、生成、ffmpeg 等重任务在 Next 进程内执行。

影响：
- 用户请求会和重任务争抢 CPU / 内存。
- 在压力上来后容易整体变慢。

### 13. SQLite + JSON 文件存储放大 I/O 延迟
- `lib/db/sqlite.ts:6-20`
- `k8s/deployment.yaml:75-93`
- `k8s/pvc.yaml:7-15`
- `lib/studio/store.ts:13-15`
- `lib/studio/store.ts:163-223`

问题：
- SQLite 与项目 JSON 都落在挂载卷上。
- 项目保存是整文件读写，项目列表是扫目录并解析所有文件。

影响：
- 项目越大、用户越多、轮询越频繁，接口和编辑反馈越慢。

---

## 中风险

### 14. 页面与 TimelineShell 存在重复时间轴推导
- `app/dashboard/studio/page.tsx:511-554`
- `components/dashboard/studio/timeline/timeline-shell.tsx:80-153`

问题：
- 时间轴范围、总帧数等派生信息在页面和时间轴组件中都在计算。

影响：
- keyframe / zoom / sceneKits 变化时重复付出计算成本。

### 15. 关键帧列表无虚拟化、无明显隔离
- `components/dashboard/studio/keyframe-list.tsx:124-157`
- `components/dashboard/studio/keyframe-card.tsx:39-570`

问题：
- 所有 `KeyframeCard` 一次性渲染。
- 卡片本身较大，带较多控件、媒体预览、状态逻辑。

影响：
- 关键帧数量一多，选中/更新时会明显变慢。

### 16. Layer 面板在编辑中会持续制造额外闭包和派生数据
- `app/dashboard/studio/page.tsx:560-579`
- `app/dashboard/studio/page.tsx:1865-1918`

问题：
- `selectedKeyframeWithLayers` 和相关更新函数每次 render 都重建。

影响：
- 在图层编辑密集时会增加额外渲染压力。

### 17. AIPanel 流式输出会持续触发滚动布局
- `components/dashboard/studio/ai-panel.tsx:41-43`

问题：
- `streamingText` 更新时会自动滚动到底。

影响：
- token 流期间可能带来额外 layout / scroll 开销。

### 18. RenderPanel 轮询停止条件有闭包风险
- `components/dashboard/studio/render-panel.tsx:35-39`

问题：
- `setInterval` 内检查的是点击当时捕获的旧 `status`。

影响：
- 渲染完成后可能不会及时停，继续制造额外请求和刷新。

### 19. 单帧视频生成前置流程偏长
- `lib/studio/video-generator.ts:91-120`
- `lib/studio/video-generator.ts:262-367`
- `lib/studio/video-generator.ts:444-449`

问题：
- 视频生成前还有真人风险扫描、prompt 生成、图片重试等前置步骤。

影响：
- 用户会感觉“开始生成”反馈偏慢。

### 20. Dashboard 首屏有重复请求 studio projects
- `components/dashboard/recent-videos.tsx:30-44`
- `components/dashboard/stats-overview.tsx:14-28`

问题：
- 两个组件独立请求 `/api/studio/projects`。

影响：
- 增加不必要的请求和解析工作，但不是 Studio 主链路最大瓶颈。

---

## 低风险

### 21. Sidebar 在某些路径下还会额外请求当前用户
- `components/dashboard/dashboard-sidebar.tsx:20-39`

问题：
- `initialUser` 缺失时，会前端再请求 `/api/auth/me`。

影响：
- 会增加一次请求，但不是主要卡顿来源。

### 22. StudioVideo 渲染前仍有一些重复排序/重建开销
- `lib/remotion/compositions/StudioVideo.tsx:179-260`

问题：
- 每次渲染会重新 sort keyframes、重建 sequences。

影响：
- 相比视频解码和特效叠加不是主瓶颈，但会放大预览重渲染成本。

---

## 建议优先修复顺序

### 第一批（高收益 / 改动相对可控）
1. 修复 `RenderPanel` 轮询闭包问题。
2. 将视频 Range 接口从整文件 `readFile()` 改成真正分段/流式读取。
3. 收敛 Studio 页的整项目轮询与 autosave 冲突。

### 第二批（高收益 / 改动较大）
4. 降低 `PreviewPlayer` 对上层页面状态的回传频率与耦合。
5. 拆分 `StudioPage` 状态，减少整页 rerender。
6. 收敛时间轴拖动/resize 过程中的 React 状态提交频率。

### 第三批（架构优化）
7. 优化 Remotion 导出缓存策略，避免每次重新 bundle。
8. 优化项目存储模型，减少整文件 JSON 读写。
9. 将大媒体文件分发从 Node 进程中剥离，避免单 pod 内存/CPU 被拖垮。

---

## 当前判断

如果只看最像用户当前体感“卡顿”的根因，优先级如下：

1. `app/dashboard/studio/page.tsx` 的单页大状态模型
2. 轮询 / SSE / autosave 共同修改整份 project
3. `PreviewPlayer` + `TimelineShell` 的高频联动
4. 视频流接口整文件读入内存
5. 导出前 Remotion 重新 bundle

以上为首轮扫描结果，适合作为后续修复排期依据。
