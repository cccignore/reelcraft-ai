# 用图说 Studio 动效库系统设计方案
## Motion Library System v1.0

> **作者角色**：Motion Design Director × Design System Designer × AI Creative Pipeline Architect
> **文档版本**：v2.0
> **最后更新**：2026-03-18
> **适用项目**：用图说（Yongtu-AI）Studio 动效生产体系
> **技术栈关联**：Remotion 4.0.436 / Google Veo 3 / Gemini AI / Next.js 15
>
> **当前状态速览**：动效组件 **39 个**，Studio 集成完成，场景套件系统上线，参数化完成。Phase 1 & Phase 2 核心目标均已达成。

---

## 目录

1. [动效库定位与服务对象](#1-动效库定位与服务对象)
2. [内容框架：模块化拆分](#2-内容框架模块化拆分)
3. [分类维度体系](#3-分类维度体系)
4. [动效资产清单（结构化）](#4-动效资产清单结构化)
5. [命名体系与标签体系](#5-命名体系与标签体系)
6. [Studio 快速引用机制](#6-studio-快速引用机制)
7. [AI 辅助生产流程](#7-ai-辅助生产流程)
8. [分阶段落地方案](#8-分阶段落地方案)
9. [核心建议](#9-核心建议)
10. [推荐首批建设：30 个动效资产清单](#10-推荐首批建设30个动效资产清单)

---

## 1. 动效库定位与服务对象

### 1.1 核心定位

**用图说 Studio Motion Library** 是一套面向 AI 短视频生产场景、可系统管理、可组件化调用的动效资产体系。

它不是一个"效果素材包"，而是：
- **设计语言的运动表达层**：与品牌视觉系统对齐，动效即品牌
- **Remotion 组件库的动效资产侧**：每个动效对应可复用的 React/Remotion 组件
- **AI 创作加速器**：为 Veo/Gemini prompt 提供结构化的运动语言输入
- **Studio 团队的生产力工具**：减少从零设计的时间成本

### 1.2 服务的业务场景

| 场景类型 | 说明 | 优先级 |
|---------|------|--------|
| 社媒短视频（抖音/快手/小红书） | 竖屏 9:16，15~60s，高频生产 | ★★★★★ |
| 产品宣传视频 | 功能展示、UI 演示、产品 KV | ★★★★★ |
| AI 生成视频的 Motion Overlay | Veo 生成视频 + 动效叠层合成 | ★★★★★ |
| 品牌传播 TVC/网播片 | 开片动效、Logo 演绎、片尾 | ★★★★☆ |
| 发布会/活动视频包装 | 倒计时、标题、氛围动效 | ★★★★☆ |
| UI/APP 演示视频 | 界面流转、交互动效、数据呈现 | ★★★☆☆ |
| 开屏动画/启动页 | 品牌强感知，3~5s | ★★★☆☆ |
| 内容营销/知识科普 | 信息图动态化、数据可视化 | ★★★☆☆ |

### 1.3 服务角色

| 角色 | 使用方式 | 核心需求 |
|------|---------|---------|
| **AI 视频生成引擎** | 作为 prompt 结构化输入，指导 Veo/Remotion 生成 | 标准化运动语言描述 |
| **Studio 视频制作** | 直接调用 Remotion 组件 + AE 模板 | 快速搭建、高质量输出 |
| **品牌/市场设计师** | 参考风格标签选择动效方向 | 品牌一致性、快速交付 |
| **内容团队** | 通过预览 + 标签查找，交给 Studio 执行 | 明确需求、减少沟通成本 |
| **产品设计师** | UI Motion 组件调用，交互动效参考 | 与 UI 组件系统对齐 |
| **营销运营** | 按场景调用"推荐套件"，一键套用模板 | 极速产出、风格统一 |

### 1.4 解决的核心问题

**效率问题：**
- 每次做视频从零搭运动节奏 → 有库可查，分钟级调用
- 风格讨论耗时长 → 标签+预览图快速对齐
- 动效难以复用 → 组件化封装，参数可替换

**创意问题：**
- 动效风格散乱、没有品牌感 → 统一设计语言
- 不知道怎么做"高级感"动效 → 高阶资产直接参考
- AI 生成视频缺乏专业动效包装 → Motion Overlay 层体系

---

## 2. 内容框架：模块化拆分

动效库分为 **12 个主模块**，每模块独立可检索，支持跨模块组合。

---

### M01 · Logo 动效模块

**作用**：品牌最高识别度的运动表达，用于片头/片尾/开屏/转场
**适用场景**：所有视频开头结尾、品牌露出节点、Splash Screen

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| Logo 标准演绎 | 主 Logo 入场动效，克制有力 | 3套（科技/极简/活力） |
| Logo 变体演绎 | 图标与文字拆分、分阶段出现 | 2套 |
| Logo 循环待机 | 呼吸感/光影扫过，适合加载页 | 2套 |
| Logo 退场 | 消散/压缩/快速退出 | 2套 |

**扩展方向**：节日限定版、3D 立体版、粒子化版本
**Remotion 实现**：`<LogoReveal>` 组件，支持 `variant`, `color`, `duration` 参数

---

### M02 · 标题/文字动效模块

**作用**：视频中最高频使用的信息载体动效，直接影响内容传达效率
**适用场景**：主标题入场、字幕跟随、关键词强调、CTA 按钮

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 主标题入场 | 整行/逐字/按词出现 | 8套 |
| 副标题/说明文字 | 淡入/上滑/打字机 | 5套 |
| 强调词/关键词 | 描边/高亮/缩放爆破 | 6套 |
| 数字/计数动效 | Counter、滚动数字 | 3套 |
| 字幕动效 | 社媒风、字幕条、气泡 | 4套 |
| CTA 按钮 | 呼吸/抖动/扫光 | 3套 |

**扩展方向**：多语言字体适配、手写体动效、3D 文字
**Remotion 实现**：`<TextReveal>`, `<Counter>`, `<SubtitleTrack>` 组件

---

### M03 · 转场动效模块

**作用**：连接场景与场景，控制视频节奏感与流畅度
**适用场景**：镜头切换、章节分隔、情绪转折

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 硬切增强 | 闪白/闪黑/色彩爆破 | 4套 |
| 滑动转场 | 水平/垂直/斜角推移 | 6套 |
| 形状遮罩转场 | 圆形/矩形/品牌图形扩张 | 5套 |
| 光效转场 | 镜头光晕/扫光/炫光 | 4套 |
| 3D 空间转场 | 翻转/旋转/缩放穿越 | 3套 |
| 粒子/流体转场 | 散开/聚合/液态 | 3套 |
| 故障/Glitch 转场 | 赛博风、信号失真 | 3套 |

**扩展方向**：AI 生成视频专用转场（帧连续性保持）
**Remotion 实现**：`<Transition>` 组件，与 `@remotion/transitions` 集成

---

### M04 · 图形元素动效模块

**作用**：品牌辅助图形、几何元素的动态化，构建视觉层次
**适用场景**：背景装饰、信息分隔、强调框、品牌氛围

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 线条/描边动效 | 路径生长、描边绘制 | 5套 |
| 几何形状动效 | 方形/圆形/多边形变换 | 5套 |
| 品牌图形演绎 | 品牌专属辅助图形动态化 | 4套 |
| 网格/点阵 | 科技感背景网格 | 3套 |
| 流体/有机形 | 液态、墨水、渐变 blob | 4套 |
| Icon 动效 | 功能图标逐帧动画 | 10+ 个 |

**扩展方向**：SVG 路径动画自动化生成
**Remotion 实现**：`<ShapeReveal>`, `<PathDraw>`, `<BlobBackground>`

---

### M05 · UI 演示动效模块

**作用**：展示产品/App 界面交互流程，提升功能理解度
**适用场景**：产品宣传、功能介绍、App Store 展示、教程视频

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 手机模型 + 界面滚动 | 设备展示框架 + 内容流 | 3套 |
| 点击/交互模拟 | 手指点击、双击、滑动指示器 | 5套 |
| 界面切换动效 | 页面推入/弹出/Tab 切换 | 4套 |
| 功能高亮框 | 区域选中、放大镜 | 3套 |
| 弹窗/Toast | 通知弹出、成功提示 | 4套 |
| 加载/Progress | 进度条、骨架屏、Spinner | 4套 |

**扩展方向**：多设备适配（PC/Pad/Watch）、AI 界面自动截图合成
**Remotion 实现**：`<DeviceMockup>`, `<UIInteraction>`, `<ScreenFlow>`

---

### M06 · 数据/信息可视化动效模块

**作用**：将数据、流程、关系动态化呈现，提升说服力
**适用场景**：数据报告、产品增长展示、行业对比、知识科普

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 柱状图/条形图 | 数值增长动画 | 3套 |
| 饼图/环形图 | 扇区展开 | 2套 |
| 折线图/趋势图 | 路径绘制动效 | 2套 |
| 数字增长/Counter | 0→N 滚动 | 2套 |
| 流程图/步骤图 | 节点依次出现 | 3套 |
| 地图/热力图 | 区域高亮、扩散 | 2套 |
| 对比展示 | 左右对比、Before/After | 3套 |

**Remotion 实现**：`<AnimatedChart>`, `<FlowDiagram>`, `<StatCounter>`

---

### M07 · 背景氛围动效模块

**作用**：构建视频情绪底层，衬托主体内容
**适用场景**：所有视频背景层，片头氛围建立

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 渐变光晕流动 | 色彩渐变慢速流动 | 5套 |
| 粒子/星点 | 飘落、上升、扩散 | 4套 |
| 噪声/颗粒 | 胶片感、颗粒质感 | 3套 |
| 几何线框网格 | 科技感线框背景 | 3套 |
| 液态/流体 | 低多边形液态动画 | 3套 |
| 光线/体积光 | 丁达尔光、激光束 | 3套 |
| 抽象环境 | 云雾、空间感场景 | 4套 |

**Remotion 实现**：`<GradientBackground>`, `<ParticleSystem>`, `<NoiseOverlay>`
**可替换参数**：主色调、粒子密度、速度、透明度、混合模式

---

### M08 · 品牌辅助图形动效模块

**作用**：品牌专属动效元素，强化识别度
**适用场景**：品牌视频、对外传播、发布会物料

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 品牌色渐变动效 | 品牌主色调流动 | 3套 |
| 品牌字体动效 | 专属字重/字间距变化 | 2套 |
| 品牌图案 | Logo 衍生图案动态化 | 4套 |
| Slogan 动效 | 品牌标语专属演绎 | 2套 |
| 品牌框架 | 统一下三角、字幕条 | 3套 |

---

### M09 · Micro Motion 节奏点缀模块

**作用**：视频节奏感的精细控制，与音乐 BPM 对应
**适用场景**：Beat 卡点、节奏感强化、视觉韵律

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| Beat 打点闪烁 | 配合音乐节拍的高频闪 | 5套 |
| 震动/抖动 | 镜头/元素 Shake | 4套 |
| 缩放呼吸 | 轻微 Scale 起伏 | 3套 |
| 扫光点缀 | 快速光线扫过 | 3套 |
| 色彩瞬变 | 单帧色相切换 | 2套 |
| 速度线 | 动漫感速度线 | 2套 |

**特殊说明**：Micro Motion 全部为 0.1s~0.5s 超短动效，设计为叠层使用

---

### M10 · 片头/片尾/包装模板模块

**作用**：完整视频包装方案，直接可用
**适用场景**：YouTube/B站/抖音专属 Intro/Outro，完整视频套件

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 品牌开篇 | 3~5s 品牌 Intro | 3套 |
| 内容开篇 | 节目感/博主感 Intro | 4套 |
| 片尾 + 订阅 | 二维码/关注引导 | 3套 |
| 章节标题板 | 内容章节分割 | 4套 |
| 角标/Lower Third | 持续出现的信息角标 | 5套 |
| 完整视频套件 | Intro+字幕条+Lower Third+Outro 全套 | 3套 |

---

### M11 · 3D 动效组件模块

**作用**：增强视觉表现力，适合高阶品牌和产品视频
**适用场景**：产品发布、3D 包装、科技感内容

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 产品 3D 旋转 | 产品模型 360° 展示 | 3套 |
| 3D 文字 | 立体文字入场 | 3套 |
| 3D 空间镜头 | 空间穿越/推进 | 3套 |
| 3D 粒子 | 三维粒子聚合 | 2套 |
| C4D/Blender 循环 | 无缝循环 3D 背景 | 4套 |

**制作工具**：Cinema 4D / Blender / After Effects + Element 3D
**交付格式**：ProRes / WebM 透明通道，供 Remotion 合成使用

---

### M12 · 社媒短视频高频模板模块

**作用**：直接可用的社媒内容模板，满足高频生产需求
**适用场景**：抖音/快手/小红书/Instagram Reels/YouTube Shorts

| 子类 | 说明 | 推荐数量 |
|------|------|---------|
| 竖屏热点模板 | 9:16，带字幕、角标、转场 | 5套 |
| 横屏 B 站模板 | 16:9，有知识感 | 3套 |
| 小红书图文 | 1:1 静图+动态封面 | 4套 |
| 口播视频包装 | 字幕、B-Roll 转场、片头尾 | 4套 |
| 卡点混剪模板 | Beat 感强，多素材组合 | 3套 |
| 产品种草模板 | 产品特写+文字+转场 | 4套 |
| 教程/步骤模板 | 分步说明、有序感 | 3套 |

---

## 3. 分类维度体系

每个动效资产都必须在以下维度上打标签，形成多维检索能力。

### 3.1 风格维度（Style）

```
科技感(tech) | 未来感(futuristic) | 极简(minimal) | 高级感(premium)
活力(energetic) | 艺术化(artistic) | 品牌感(branded) | 实验性(experimental)
温暖(warm) | 专业(professional) | 赛博朋克(cyberpunk) | 自然(organic)
```

### 3.2 节奏维度（Tempo）

```
超快(0.1-0.3s) | 快(0.3-0.8s) | 中(0.8-1.5s) | 慢(1.5-3s) | 极慢(3s+)
BPM映射：快=120BPM | 中=90BPM | 慢=60BPM
```

### 3.3 情绪维度（Mood）

```
克制(restrained) | 兴奋(excited) | 流畅(fluid) | 冲击(impact)
沉浸(immersive) | 理性(rational) | 温柔(gentle) | 紧张(tension)
```

### 3.4 复杂度维度（Complexity）

```
基础 L1 | 标准 L2 | 高阶 L3
L1: 单一运动方向，无特效
L2: 2-3层运动组合，轻特效
L3: 多层合成，复杂曲线，3D或特效
```

### 3.5 时长维度（Duration）

```
Micro: <0.5s | Short: 0.5-1s | Mid: 1-3s | Long: 3-8s | Pack: 8s+
```

### 3.6 场景维度（Scene）

```
brand(品牌) | campaign(活动) | product(产品) | social(社媒)
launch(发布会) | web(官网) | splash(开屏) | tutorial(教程) | data(数据)
```

### 3.7 制作方式维度（Method）

```
remotion(React组件) | ae(After Effects) | c4d(Cinema 4D)
blender(Blender) | figma(Figma原型) | css(CSS Animation)
generative(AI生成) | hybrid(混合)
```

### 3.8 可替换参数维度（Parameters）

```
color(颜色) | text(文案) | speed(速度) | direction(方向)
scale(大小) | opacity(透明度) | particle_density(粒子密度)
camera_move(镜头运动) | easing(缓动曲线) | loop(是否循环)
```

---

## 4. 动效资产清单（结构化）

以下为核心资产的结构化描述。格式定义如下：

```
【资产名称】
编号 | 类别 | 风格标签 | 场景 | 时长 | 可编辑参数 | 难度 | 优先级 | 复用率 | 描述
```

---

### 模块 M01：Logo 动效

**ML-001 · Logo 标准入场-极简版**
- 编号：`ML-001-LOGO-REVEAL-MINIMAL`
- 类别：M01 Logo
- 风格：极简、高级感
- 场景：品牌、产品、发布会
- 时长：1.5s
- 参数：Logo SVG 路径、主色调、背景色、时长倍率
- 难度：L1
- 优先级：P0（最高）
- 复用率：极高（所有视频必用）
- 描述：Logo 从中心向外描边生长，同时文字逐字淡入，整体克制有力，适合所有正式场合

**ML-002 · Logo 粒子聚合-科技版**
- 编号：`ML-002-LOGO-PARTICLE-TECH`
- 类别：M01 Logo
- 风格：科技感、未来感
- 场景：产品、发布会、开屏
- 时长：2.5s
- 参数：粒子颜色、密度、Logo SVG、聚合速度
- 难度：L3
- 优先级：P1
- 复用率：高
- 描述：粒子从四周汇聚成 Logo 形态，带轻微光晕，科技感强，适合产品发布场景

**ML-003 · Logo 呼吸循环-待机版**
- 编号：`ML-003-LOGO-BREATHE-LOOP`
- 类别：M01 Logo
- 风格：极简、品牌感
- 场景：加载页、直播背景、展位屏
- 时长：3s（无缝循环）
- 参数：呼吸幅度、速度、光晕强度
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：Logo 以 0.95~1.05 Scale 轻微呼吸，伴随光晕强弱变化，可无缝循环

---

### 模块 M02：标题/文字动效

**MT-001 · 主标题-逐字弹入**
- 编号：`MT-001-TITLE-CHAR-BOUNCE`
- 类别：M02 Text
- 风格：活力、品牌感
- 场景：社媒、活动、产品
- 时长：0.8s
- 参数：字体、颜色、弹性强度、字间距、延迟间隔
- 难度：L1
- 优先级：P0
- 复用率：极高
- 描述：标题文字从下方按字依次弹入，每字带轻微 Overshoot 弹性曲线，活力感强

**MT-002 · 主标题-滑入擦除**
- 编号：`MT-002-TITLE-WIPE-SLIDE`
- 类别：M02 Text
- 风格：高级感、极简
- 场景：品牌、发布会、KV
- 时长：1.2s
- 参数：滑入方向（左/右/上）、颜色、遮罩颜色
- 难度：L2
- 优先级：P0
- 复用率：极高
- 描述：文字隐藏在遮罩后方，遮罩滑走露出文字，高级克制，适合大标题场景

**MT-003 · 数字计数器-增长动效**
- 编号：`MT-003-NUM-COUNTER-ROLL`
- 类别：M02 Text
- 风格：科技感、专业
- 场景：数据、产品、活动
- 时长：1.5-3s（可变）
- 参数：起始值、结束值、小数位数、前缀/后缀、颜色
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：数字从0滚动增长到目标值，支持千位分隔符、百分比、货币等格式

**MT-004 · 关键词爆破-强调**
- 编号：`MT-004-KEYWORD-BURST`
- 类别：M02 Text
- 风格：冲击、活力
- 场景：社媒、活动
- 时长：0.5s
- 参数：文字、颜色、爆破强度、音效触发
- 难度：L2
- 优先级：P1
- 复用率：高
- 描述：关键词从画面中心爆破式放大后定格，配合音效Beat点使用效果极佳

**MT-005 · 打字机效果-Typewriter**
- 编号：`MT-005-TEXT-TYPEWRITER`
- 类别：M02 Text
- 风格：科技感、自然
- 场景：AI展示、教程、对话界面
- 时长：可变（按字符数）
- 参数：文本内容、打字速度、光标样式、颜色
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：模拟打字机逐字输入，末尾带光标闪烁，适合 AI 对话界面演示

---

### 模块 M03：转场动效

**TR-001 · 闪光硬切-Beat 转场**
- 编号：`TR-001-CUT-FLASH-BEAT`
- 类别：M03 Transition
- 风格：冲击、活力
- 场景：社媒、卡点、活动
- 时长：0.1-0.2s
- 参数：闪光颜色、强度、持续帧数
- 难度：L1
- 优先级：P0
- 复用率：极高
- 描述：单帧白/黑/品牌色闪光，连接两个镜头，强化卡点感，可设置为 Beat 同步

**TR-002 · 滑动推移-水平转场**
- 编号：`TR-002-SLIDE-HORIZONTAL`
- 类别：M03 Transition
- 风格：流畅、极简
- 场景：产品、UI演示、教程
- 时长：0.5s
- 参数：方向（左/右）、缓动曲线、遮边颜色
- 难度：L1
- 优先级：P0
- 复用率：极高
- 描述：前场景滑出、后场景滑入，流畅平滑，适合页面/章节切换

**TR-003 · 圆形扩张-形状转场**
- 编号：`TR-003-CIRCLE-EXPAND`
- 类别：M03 Transition
- 风格：品牌感、活力
- 场景：品牌、活动、社媒
- 时长：0.4s
- 参数：圆心位置、扩张颜色、速度
- 难度：L2
- 优先级：P1
- 复用率：高
- 描述：以画面某点为中心，品牌色圆形向外扩张覆盖全屏，转换到下一场景

**TR-004 · Glitch 故障-赛博转场**
- 编号：`TR-004-GLITCH-CYBER`
- 类别：M03 Transition
- 风格：赛博朋克、实验性
- 场景：科技、AI展示、活动
- 时长：0.3s
- 参数：故障强度、颜色偏移、噪声频率
- 难度：L2
- 优先级：P2
- 复用率：中
- 描述：画面产生 RGB 通道分离、像素撕裂效果，富有科技未来感

---

### 模块 M07：背景氛围动效

**BG-001 · 渐变光晕流动-标准版**
- 编号：`BG-001-GRADIENT-FLOW-STD`
- 类别：M07 Background
- 风格：高级感、极简
- 场景：所有场景
- 时长：8s+（循环）
- 参数：主色调、次色调、流动速度、模糊强度
- 难度：L1
- 优先级：P0
- 复用率：极高
- 描述：两种品牌色调渐变缓慢流动，带高斯模糊，形成柔和氛围背景，适配所有内容叠加

**BG-002 · 粒子浮动-深色科技**
- 编号：`BG-002-PARTICLE-FLOAT-DARK`
- 类别：M07 Background
- 风格：科技感、未来感
- 场景：产品、AI、发布会
- 时长：无限循环
- 参数：粒子颜色、密度（50-500）、速度、大小范围
- 难度：L2
- 优先级：P0
- 复用率：极高
- 描述：深色背景上细小光点缓慢漂浮，营造深空/数字世界氛围

**BG-003 · 噪声颗粒叠层**
- 编号：`BG-003-NOISE-GRAIN-OVERLAY`
- 类别：M07 Background
- 风格：胶片感、艺术化
- 场景：人文、品牌、故事
- 时长：循环
- 参数：颗粒强度、颜色（彩色/黑白）、混合模式
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：随机噪声颗粒叠加在视频上，增加质感和胶片感，透明度可调

---

### 模块 M09：Micro Motion

**MM-001 · Beat 闪烁点**
- 编号：`MM-001-BEAT-FLASH-DOT`
- 类别：M09 MicroMotion
- 风格：活力、冲击
- 场景：社媒卡点、活动
- 时长：0.1s
- 参数：颜色、大小、位置、强度
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：配合音乐Beat点的瞬间闪烁，可叠加在任何内容上，增加节奏感知

**MM-002 · 镜头震动-Shake**
- 编号：`MM-002-CAM-SHAKE`
- 类别：M09 MicroMotion
- 风格：冲击、兴奋
- 场景：社媒、活动、发布会高潮
- 时长：0.3s
- 参数：震动幅度、方向（随机/水平/垂直）、衰减速度
- 难度：L1
- 优先级：P1
- 复用率：高
- 描述：模拟镜头受撞击的抖动效果，常用于字幕出现、高潮时刻强化冲击感

---

### 模块 M10：片头/片尾

**PK-001 · 品牌标准 Intro**
- 编号：`PK-001-INTRO-BRAND-STD`
- 类别：M10 Package
- 风格：品牌感、高级感
- 场景：所有对外视频
- 时长：3s
- 参数：品牌色、Logo SVG、Slogan 文字、背景选择
- 难度：L2
- 优先级：P0
- 复用率：极高
- 描述：背景渐变起 → Logo 演绎（1.5s）→ Slogan 淡入 → 整体压黑，完整品牌开篇

**PK-002 · 社媒爆款 Outro**
- 编号：`PK-002-OUTRO-SOCIAL-HOT`
- 类别：M10 Package
- 风格：活力、社媒感
- 场景：抖音/小红书/B站
- 时长：3s
- 参数：Logo、关注引导文字、二维码图片、背景色
- 难度：L1
- 优先级：P0
- 复用率：极高
- 描述：视频结尾专属设计，Logo+关注我+账号+二维码，带轻微动效，提升留存率

---

## 5. 命名体系与标签体系

### 5.1 资产编号规则

```
[模块代码]-[序号]-[主类]-[子类型]-[风格关键词]

示例：
ML-001-LOGO-REVEAL-MINIMAL      → Logo模块 001号，Logo揭示，极简风格
MT-003-TITLE-COUNTER-ROLL       → 文字模块 003号，标题计数滚动
TR-002-TRANS-SLIDE-HORIZONTAL   → 转场模块 002号，滑动水平转场
BG-001-BG-GRADIENT-FLOW         → 背景模块 001号，渐变流动背景
MM-002-MICRO-SHAKE-CAM          → Micro模块 002号，镜头震动
PK-001-PACK-INTRO-BRAND         → 包装模块 001号，品牌Intro
```

**模块代码对照表：**

```
ML → Logo动效
MT → 文字动效
TR → 转场动效
GE → 图形元素
UI → UI演示
DV → 数据可视化
BG → 背景氛围
BR → 品牌图形
MM → Micro Motion
PK → 包装模板
3D → 3D组件
SM → 社媒模板
```

### 5.2 文件命名规则

```
[编号]_[中文名称]_[尺寸]_[时长]_[版本].[扩展名]

示例：
ML-001_Logo标准入场极简版_1920x1080_1.5s_v1.0.mogrt
MT-002_主标题滑入擦除_1080x1920_1.2s_v1.0.jsx
TR-001_闪光硬切Beat_通用_0.2s_v1.0.remotion
BG-001_渐变光晕流动_3840x2160_LOOP_v1.0.mov
```

### 5.3 标签体系设计

每个资产打以下标签，支持多值：

```yaml
asset_id: ML-001-LOGO-REVEAL-MINIMAL
name: Logo标准入场-极简版
module: M01_Logo
tags:
  style: [minimal, premium, branded]
  mood: [restrained, fluid]
  tempo: mid
  duration_class: short
  duration_exact: 1.5s
  scene: [brand, product, launch, web]
  method: [remotion, ae]
  complexity: L1
  priority: P0
  reuse_rate: very_high
  params: [logo_svg, brand_color, bg_color, duration_multiplier]
  aspect_ratio: [16:9, 9:16, 1:1, 4:5]
formats:
  - type: remotion_component
    path: src/remotion/logo/LogoRevealMinimal.tsx
  - type: ae_template
    path: assets/ae/ML-001_Logo_Reveal_Minimal.aep
  - type: mogrt
    path: assets/mogrt/ML-001_Logo_Reveal_Minimal.mogrt
preview:
  gif: previews/ML-001_preview.gif
  mp4: previews/ML-001_preview.mp4
  thumbnail: previews/ML-001_thumb.jpg
```

### 5.4 Figma 内的标签约定

在 Figma Motion Library 组件库中：
- **Frame 命名**：`[编号] / [中文名] / [状态]`
- **Variable 命名**：`motion/[模块]/[参数名]` 例如 `motion/logo/duration`
- **组件属性**：全部使用英文，对应可替换参数

### 5.5 After Effects 项目结构

```
AE Project/
├── 01_MASTER/              ← 最终交付合成
├── 02_MODULES/             ← 各模块合成
│   ├── M01_Logo/
│   ├── M02_Text/
│   └── ...
├── 03_ELEMENTS/            ← 可复用元素层
├── 04_BACKGROUNDS/         ← 背景素材
├── 05_MEDIA/               ← 输入媒体
└── 06_RENDERS/             ← 输出文件
```

---

## 6. Studio 快速引用机制

### 6.1 快速检索流程（目标：90秒内找到合适动效）

```
场景描述 → 场景标签筛选 → 风格标签筛选 → 预览确认 → 直接调用
     ↓
  "我需要给一个AI产品做抖音介绍视频"
     ↓
  场景: social + product
  风格: tech + energetic
     ↓
  系统返回推荐资产清单（Top 5）
     ↓
  预览 GIF 确认 → 一键导入 Remotion/AE
```

### 6.2 Studio 调用界面设计建议

```
┌─────────────────────────────────────────────┐
│  Motion Library  [搜索框：输入关键词/编号]     │
├────────────┬────────────┬───────────────────┤
│ 场景筛选   │ 风格筛选   │ 时长/复杂度筛选    │
│ □ 社媒     │ □ 科技感   │ 时长: ○短 ○中 ○长 │
│ □ 品牌     │ □ 极简     │ 难度: ○L1 ○L2 ○L3│
│ □ 产品     │ □ 活力     │                   │
│ □ 发布会   │ □ 高级感   │ 格式: □remotion   │
├────────────┴────────────┴───────────────────┤
│ 推荐组合套件:                                 │
│ [抖音爆款套件] [产品发布套件] [品牌传播套件]   │
├─────────────────────────────────────────────┤
│ 搜索结果: (显示预览GIF + 编号 + 标签)         │
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │
│ │      │ │      │ │      │ │      │        │
│ │ GIF  │ │ GIF  │ │ GIF  │ │ GIF  │        │
│ │ 预览 │ │ 预览 │ │ 预览 │ │ 预览 │        │
│ └──────┘ └──────┘ └──────┘ └──────┘        │
│ ML-001   MT-002   TR-001   BG-002           │
│ [导入]   [导入]   [导入]   [导入]            │
└─────────────────────────────────────────────┘
```

### 6.3 推荐组合套件（Motion Kit）

预定义的"场景套件"，一次性获取完整视频所需全部动效资产：

**Kit-001 · 抖音爆款短视频套件**
```
- BG-002 粒子浮动背景
- PK-001 品牌Intro (3s)
- MT-001 主标题逐字弹入
- TR-001 闪光Beat转场 ×3
- MM-002 镜头震动
- PK-002 社媒Outro
适用：15-60s抖音产品/品牌视频
```

**Kit-002 · 产品发布会套件**
```
- BG-001 渐变光晕背景
- ML-002 Logo粒子聚合
- MT-002 主标题滑入擦除
- DV-001 数据增长图表
- TR-003 圆形扩张转场
- PK-001 品牌标准Intro/Outro
适用：发布会、产品宣传片
```

**Kit-003 · 知识科普套件**
```
- BG-003 噪声颗粒叠层
- MT-005 打字机效果
- DV-003 流程步骤图
- UI-001 界面演示框架
- TR-002 滑动水平转场
适用：教程、科普、功能介绍
```

**Kit-004 · 高端品牌传播套件**
```
- 3D-001 Logo 3D演绎
- BG-004 体积光背景
- MT-002 高级标题擦除
- BR-001 品牌色渐变动效
- ML-001 标准Logo演绎
适用：TVC、KV、年终汇报
```

### 6.4 设计师调用"不从零开始"的保障机制

| 场景 | 解决方案 |
|------|---------|
| 不知道选哪个动效 | **场景问卷**：回答3个问题自动推荐套件 |
| 想要的效果找不到 | **关键词搜索** + AI相似推荐 |
| 想要自定义但不会做 | **参数面板**直接调整，实时预览 |
| 品牌色不对 | 一键替换**品牌色令牌**，全局生效 |
| 想组合多个动效 | **时间轴预览**，拖拽排布 |
| 不知道节奏对不对 | 导入音乐文件，**Beat自动标记** |

---

## 7. AI 辅助生产流程

### 7.1 AI 在动效库中的角色分工

```
人工职责：                    AI 职责：
- 品牌感把控                 - 批量生成创意方向
- 最终美学判断               - Style Frame 草稿生成
- 规则制定与审核             - 动效描述结构化
- 高阶资产制作               - 变体批量扩展
                             - 标签自动分类
                             - Prompt 模板生成
```

### 7.2 AI 辅助动效创意生成

**输入结构（标准化 Prompt 模板）：**

```
[动效类型]: {logo_reveal / text_animation / transition / background}
[使用场景]: {social_media / brand / product_launch / tutorial}
[目标情绪]: {energetic / premium / fluid / impactful}
[时长]: {0.5s / 1s / 2s}
[风格参考]: {minimal / tech / cyberpunk / organic}
[品牌色]: {#颜色代码}
[特殊要求]: {需要循环 / 带透明通道 / 竖屏适配}

请生成:
1. 3个创意方向描述（每个100字以内）
2. 每个方向的关键帧描述（起始帧/中间帧/结束帧）
3. 推荐缓动曲线（Ease In/Out/InOut 参数）
4. 推荐配色方案
5. Remotion/AE 实现提示
```

**示例对话（用 Gemini API）：**

```
用户: 给我生成一个"科技感Logo入场"的创意方向
        品牌色: #00D4FF，时长1.5s，用于产品发布

Gemini回答:
方向一: 数据流汇聚
Logo 由无数细线数据流从画面边缘汇聚而来，在中心点形成
完整形态。关键帧: 0f-流线进场，30f-汇聚收束，45f-定格发光

方向二: 全息投影
Logo 以全息投影方式从底部向上扫描显现，带RGB轻微分离
和扫描线噪声。感觉真实的科技设备投影效果。

方向三: 像素重组
Logo 从随机像素点分布开始，快速按位置序列排列成正确图形
带少量像素残留消散。
```

### 7.3 Style Frame 批量生成

利用 Gemini 的多模态能力生成 Style Frame：

```
输入:
- 动效类型描述
- 品牌规范文档（颜色/字体/Logo）
- 参考风格截图 ×3

输出:
- 关键帧设计稿（PNG）×3（起始/中间/结束）
- 颜色建议
- 构图建议
```

**在用图说平台中的实现路径：**

```typescript
// lib/studio/ai-agent.ts 扩展
async function generateMotionStyleFrames(params: {
  motionType: string;
  scene: string;
  mood: string;
  brandColors: string[];
  referenceImages?: string[];
}): Promise<StyleFrameResult> {
  const prompt = buildMotionPrompt(params);
  const result = await geminiClient.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  });
  return parseStyleFrameResult(result);
}
```

### 7.4 动效变体自动批量生成

基于一个母版动效，AI 自动生成多个变体：

```
母版: MT-001 主标题逐字弹入（蓝色/中速/16:9）

AI 批量变体生成:
├── 变体A: 颜色替换 → 白色 / 黑底版
├── 变体B: 速度变体 → 快版（0.5s） / 慢版（1.5s）
├── 变体C: 方向变体 → 从上/从下/从左
├── 变体D: 尺寸适配 → 9:16竖屏版 / 1:1方形版
└── 变体E: 风格变体 → 弹性减弱极简版 / 弹性增强活力版

一键生成 5× 变体，人工选取后入库
```

### 7.5 自动标签化与分类

AI 分析视频内容自动打标签，写入资产 metadata：

```
自动标签化 Pipeline:
input: 动效视频文件
  ↓
Gemini Vision 分析:
  - 检测运动类型 (slide/fade/scale/particle...)
  - 检测颜色调性 (warm/cool/neutral)
  - 估算节奏速度 (BPM/duration)
  - 识别适用场景 (text/logo/transition...)
  ↓
输出: JSON 标签包 → 写入资产数据库
```

### 7.6 批量生成 Prompt 体系

为 Veo 3.1 视频生成准备结构化 Motion Prompt 模板库：

```
MOTION_PROMPT_TEMPLATE = """
[镜头运动]: {static | slow_zoom_in | slow_pan_right | dolly_forward}
[主体动效]: {text_appears_character_by_character | logo_reveals_from_center}
[背景动效]: {gradient_slowly_shifts | particles_float_upward}
[节奏感]: {synchronized_to_beat | smooth_and_continuous}
[整体时长]: {duration}秒
[情绪基调]: {energetic | elegant | mysterious | joyful}
"""

预置库中包含 50+ 个场景专属 Prompt 模板
设计师只需选择模板 + 填入变量，即可生成高质量描述
```

### 7.7 人工审核节点

以下环节**必须人工参与**，不可完全依赖 AI：

| 审核节点 | 原因 | 频率 |
|---------|------|------|
| 品牌感最终判断 | AI 无法准确感知品牌调性的细微差异 | 每个新资产 |
| 节奏与音乐适配 | 音乐情感理解需要人耳 | 每个套件 |
| 技术参数确认 | 渲染参数、格式规格需专业人员确认 | 每次入库 |
| 首批风格锚定 | 建立风格基准，AI 才能参照 | 初期一次 |
| 异常创意筛除 | AI 有时生成不符合规范的内容 | 每次批量生成 |

---

## 8. 分阶段落地方案

### Phase 1：最小可用版本（MVP）✅ 已完成
**完成时间：2026-03-17**

**目标**：建立动效库基础架构，组件可在 Remotion 中正常渲染和预览。

**实际产出（全部完成）：**
- [x] `lib/motion/types.ts` — MotionAsset 完整数据契约
- [x] `lib/motion/store.ts` — 资产注册表 + 查询函数（39 个资产已注册）
- [x] **39 个** Remotion 组件（原计划 6 个，实际超额完成）
- [x] `app/motion-preview/` — 动效预览页，支持 34 个资产逐段预览
- [x] `SingleMotionPreview` — 悬停实时预览合成（无需 GIF）
- [x] REST API：`GET /api/studio/motion-assets`、`/motion-kits`

**实际组件清单（39 个）：**

| 模块 | 数量 | 组件 |
|---|---|---|
| M01 Logo | 3 | LogoRevealMinimal, LogoBreatheLoop, LogoGlitch |
| M02 文字 | 10 | TitleCharBounce, TitleWipeSlide, Counter, TextGlitch, Typewriter, WordFadeIn, FlipReveal, ZoomPunch, SplitReveal, KineticTitle |
| M05 过场 | 5 | FadeUp, SlideHorizontal, ZoomBlur, FlashCut, LightLeakOverlay |
| M07 背景 | 5 | GradientBackground, ParticleBackground, NoiseGrain, GridLines, WaveFlow, FloatingOrbs3D |
| M08 数据可视化 | 2 | AnimatedLineChart, CircularProgress |
| M09 叠层 | 6 | BeatFlash, CameraShake, ScanLine, Spotlight, MorphBlob, SpeedLines |
| M11 音频可视化 | 3 | AudioSpectrum, AudioWaveformLine, AudioReactiveBg |
| PK 品牌套件 | 2 | BrandIntro, SocialOutro |
| 工具 | 2 | CircleExpand, FadeUp |

---

### Phase 2：Studio 深度集成 ✅ 已完成
**完成时间：2026-03-18**

**目标**：用户在 Studio 创作页面可选择并实时预览所有动效，项目级套件系统上线。

**实际产出（全部完成）：**

**逐帧动效集成（motionEffects）：**
- [x] `StudioKeyframe.motionEffects` 三个槽位：background / textEffect / overlay
- [x] `KeyframeScene.tsx` 三层渲染管线（背景层 → 文字层 → 叠加层）
- [x] `keyframe-card.tsx` 3-Tab 动效选择面板（背景 7 项 / 文字 10 项 / 叠层 11 项）
- [x] 悬停 300ms 触发 Remotion Player 实时预览弹层
- [x] 动效参数化：motionEffects 槽位加 `params?`，DV-001/DV-002 提供参数输入 UI

**项目级场景套件（SceneKits）：**
- [x] `SceneKits` 类型（intro / transition / outro 三槽位 + params?）
- [x] `StudioVideo.tsx` Series 序列拼接（intro → [trans → kf] × N → outro）
- [x] `KIT_FRAMES` 常量映射 + `getKitFrames()` 导出函数
- [x] `SceneKitPanel` UI 组件（左栏，三个可展开槽位）
- [x] PK-001/PK-002 参数输入（品牌名、CTA文字、账号、强调色）
- [x] `PreviewPlayer` 总时长计算纳入套件帧数

**布局与交互修复：**
- [x] 左栏 `KeyframeList` 滚动问题（`flex-1 min-h-0` 修复）
- [x] 动效预览页侧边栏扩展至 34 个动效

**当前遗留技术债：**
- [ ] AE 模板 .mogrt 版本（待 AE 设计师并行制作）
- [ ] 预览 GIF 缩略图（当前用 Remotion Player 悬停代替）
- [ ] AudioSpectrum / AudioWaveformLine 真实音频 `src` 打通
- [ ] `@types/three` 类型声明（FloatingOrbs3D 有隐式 any 警告）
- [ ] `KineticTitle` 废弃的 `premountFor` prop 替换

---

### Phase 3：动效精品化——持续精准打磨 🎯 当前重点方向
**时间线：进行中（无固定截止）**

**目标**：让每一个动效都达到**高级、简洁、实用**的商用标准，建立品牌差异化动效语言。

**核心工作：**

**3.1 逐组件品质复盘（优先级最高）**
- [ ] 统一动效时间节奏标准：入场 0–15f，保持 15–75f，退场 75–90f
- [ ] 对 39 个组件逐一评估动画曲线（easing）自然度
- [ ] 减法优化：MorphBlob、SpeedLines 精简视觉噪点，保留核心运动感
- [ ] 加法优化：ScanLine、GridLines 增加深度感（发光、景深、层次）
- [ ] 品牌套件精品化：BrandIntro / SocialOutro 支持更多布局变体和颜色方案
- [ ] 背景类组件统一深色系色调，与 Studio 整体风格一致

**3.2 品牌化与高级资产（长期）**
- [ ] 品牌动效规范文档（Motion Guidelines）
- [ ] 高阶 3D 资产库（Three.js / Blender）×10 套
- [ ] 季节/节日限定动效包
- [ ] 不同内容垂类专属模板（AI / 金融 / 时尚等）

**衡量标准：**
- 每个组件视觉评分达到"可商用"（内部评审 ≥ 4.5/5.0）
- 同类竞品视觉对比保持不落后
- 用户选效后"继续保留"率 ≥ 70%（反映效果满意度）

---

### Phase 4：音频系统与智能预设
**时间线：第 15-25 周**

**目标**：打通音频驱动，推出一键套用的预设模板。

**核心产出物：**
- [ ] 项目级背景音乐上传/选择功能
- [ ] AV-001 / AV-002 / AV-003 绑定项目音频，实现真实音频可视化
- [ ] Beat 自动标记（音频分析 → 自动在时间轴打点）
- [ ] 动效预设模板（4 个场景套件：抖音爆款 / 产品发布 / 知识科普 / 高端品牌）
- [ ] 模板一键应用（自动填充 motionEffects + sceneKits）

**衡量标准：**
- 有音频时音频可视化类动效真实响应
- 用户使用预设模板的比例 ≥ 30%
- 预设模板平均节省选效时间 ≥ 50%

---

### Phase 5：时间轴精细控制与 AI 推荐
**时间线：第 25-40 周**

**目标**：让动效库具备"智能"，AI 辅助完成选择和生成；时间轴支持精细控制。

**核心产出物：**
- [ ] 动效在时间轴上可拖拽调整起始时间点
- [ ] 多叠加层支持（当前每类只支持一个）
- [ ] 接入 Studio 的动效库全量检索界面（场景/风格/时长多维筛选）
- [ ] 基于 Gemini 的自然语言 → 动效套件推荐
- [ ] Remotion 动效组件 API 化，可编程调用
- [ ] 用户行为数据收集 + A/B 测试框架（不同动效的视频完播率对比）
- [ ] Veo Prompt 动效描述库（100+ 条）

**衡量标准：**
- 动效选择时间 < 60 秒
- AI 推荐准确率 ≥ 70%（用户采纳率）
- 平台视频制作时间平均减少 60%

---

## 9. 核心建议

### 9.1 应优先做的动效

排名 Top 5 必须优先建设的资产：

1. **Logo 入场动效**（2-3套）：所有视频的第一印象，决定品牌感知
2. **渐变背景循环**（2套）：90% 的视频需要背景，统一就能立刻提升质感
3. **主标题动效**（3套）：最高频调用，覆盖所有文字类视频
4. **社媒 Intro/Outro**（各2套）：直接影响用户增长，有标准模板效率翻倍
5. **转场动效**（4套，硬切/滑动/形状/Glitch）：连接任何内容的必需品

### 9.2 最值得高频沉淀的资产类型

| 资产类型 | 沉淀价值 | 原因 |
|---------|---------|------|
| 背景动效 | ★★★★★ | 几乎所有视频都用，且制作一次反复用 |
| 文字动效组 | ★★★★★ | 参数可变，一套可覆盖所有文案内容 |
| 转场动效 | ★★★★☆ | 高频但需要多种风格备选 |
| 社媒模板套件 | ★★★★☆ | 直接产出成品，效率极高 |
| Micro Motion | ★★★★☆ | 叠加使用，提升所有视频质感 |
| 3D 特效类 | ★★★☆☆ | 高质量但制作周期长，适合长期沉淀 |

### 9.3 最适合 AI 先介入的模块

| 模块 | AI 介入方式 | 效益 |
|------|------------|------|
| **文字动效变体** | 自动生成颜色/速度/尺寸变体 | 1套 → 20+变体，批量覆盖 |
| **背景氛围生成** | Veo/Gemini 生成基础素材 | 无限风格背景按需生产 |
| **Veo Prompt 库** | 结构化 Prompt 模板管理 | 稳定生成高质量视频 |
| **自动标签分类** | Vision AI 分析入库资产 | 减少人工维护成本 |
| **动效创意方向** | Gemini 生成多方向创意描述 | 提速创意发想阶段 |

### 9.4 必须人工把控的环节

以下环节**禁止完全 AI 化**：

1. **品牌感最终确认**：Logo 动效、品牌色动效的美学判断
2. **节奏感与音乐适配**：视频节奏感是人的感知，AI 难以准确把握
3. **首批风格基准锚定**：动效库的"风格母版"必须由人设计，AI 参照生成
4. **高阶创意资产制作**：3D、高难度粒子、艺术化实验性动效
5. **对外发布前终审**：所有用于正式传播的视频包装，必须人工 QC

---

## 10. 推荐首批建设：30个动效资产清单

以下 30 个资产为 **MVP 阶段优先建设列表**，按优先级排序，覆盖最高频使用场景。

### ✅ 已完成（P0 核心资产）

| 序号 | 资产编号 | 资产名称 | 模块 | 状态 |
|------|---------|---------|------|------|
| 01 | ML-001 | Logo 标准入场-极简版 | M01 | ✅ 已实现 |
| 02 | ML-003 | Logo 呼吸循环-待机版 | M01 | ✅ 已实现 |
| 03 | MT-001 | 主标题逐字弹入-活力版 | M02 | ✅ 已实现 |
| 04 | MT-002 | 主标题滑入擦除-高级版 | M02 | ✅ 已实现 |
| 05 | MT-003 | 数字计数器-增长动效 | M02 | ✅ 已实现 |
| 06 | MT-004 | 关键词故障效果 | M02 | ✅ 已实现 |
| 07 | MT-005 | 打字机效果 | M02 | ✅ 已实现 |
| 08 | MT-006 | 词组渐入 | M02 | ✅ 已实现 |
| 09 | MT-007 | 3D 翻转入场 | M02 | ✅ 已实现 |
| 10 | MT-008 | 爆破冲击入场 | M02 | ✅ 已实现 |
| 11 | MT-009 | 劈裂入场 | M02 | ✅ 已实现 |
| 12 | MT-010 | 逐词弹入（KineticTitle） | M02 | ✅ 已实现 |
| 13 | BG-001 | 渐变光晕流动 | M07 | ✅ 已实现 |
| 14 | BG-002 | 粒子浮动-深色科技 | M07 | ✅ 已实现 |
| 15 | BG-003 | 噪声颗粒叠层 | M07 | ✅ 已实现 |
| 16 | BG-004 | 科技网格线 | M07 | ✅ 已实现 |
| 17 | BG-005 | 流动波浪 | M07 | ✅ 已实现 |
| 18 | BG-006 | 3D 光球浮动 | M07 | ✅ 已实现 |
| 19 | TR-001 | 闪光硬切-Beat 转场 | M05 | ✅ 已实现 |
| 20 | TR-002 | 滑动推移-水平转场 | M05 | ✅ 已实现 |
| 21 | TR-005 | 光晕叠层转场 | M05 | ✅ 已实现 |
| 22 | MM-001 | Beat 闪烁点 | M09 | ✅ 已实现 |
| 23 | MM-002 | 镜头震动 | M09 | ✅ 已实现 |
| 24 | MM-003 | 扫描线 | M09 | ✅ 已实现 |
| 25 | MM-004 | 聚光灯 | M09 | ✅ 已实现 |
| 26 | MM-005 | 有机 Blob 变形 | M09 | ✅ 已实现 |
| 27 | MM-006 | 速度线 | M09 | ✅ 已实现 |
| 28 | DV-001 | 折线图（含用户参数输入） | M08 | ✅ 已实现 |
| 29 | DV-002 | 环形进度（含用户参数输入） | M08 | ✅ 已实现 |
| 30 | AV-001 | 频谱柱状图 | M11 | ✅ 已实现 |
| 31 | AV-002 | 音频波形线 | M11 | ✅ 已实现 |
| 32 | AV-003 | 音频响应背景 | M11 | ✅ 已实现 |
| 33 | PK-001 | 品牌标准 Intro（含品牌名参数） | PK | ✅ 已实现 |
| 34 | PK-002 | 社交结尾 Outro（含 CTA/账号参数） | PK | ✅ 已实现 |

### 📋 待建设（Phase 3+）

| 序号 | 资产编号 | 资产名称 | 模块 | 说明 |
|------|---------|---------|------|------|
| 35 | UI-001 | 手机设备框架+滚动 | M05 | App/产品演示必备 |
| 36 | UI-002 | 点击交互模拟器 | M05 | 功能演示高频使用 |
| 37 | DV-003 | 柱状图增长动效 | M08 | 数据报告/增长展示 |
| 38 | SM-001 | 竖屏热点完整模板 | M12 | 抖音直接可用模板 |
| 39 | SM-002 | 口播视频包装套件 | M12 | 博主口播视频通用 |
| 40 | PK-003 | 章节标题板 | PK | 长视频章节分割 |
| 41 | 3D-001 | Logo 3D 演绎 | M11 | Blender/Three.js 高阶资产 |
| 42 | 3D-002 | 3D 粒子聚合 | M11 | 产品发布场景 |

---

### 首批 30 个资产优先级分布

```
P0（必做，1-2周）: 01-10  → 覆盖所有视频的基础动效需求
P1（重要，2-4周）: 11-20  → 大幅提升生产效率和质感
P2（扩展，3-5周）: 21-30  → 覆盖垂类场景，完善体系

制作难度分布:
L1（基础）: 16个资产  → 可以迅速交付
L2（标准）: 12个资产  → 需要专业制作时间
L3（高阶）:  2个资产  → 重点打磨，品牌标杆

格式交付标准:
- Remotion 组件（.tsx）: 所有 L1/L2 资产
- AE 模板（.aep + .mogrt）: 所有资产
- 预览 GIF（400×225px）: 所有资产，用于快速检索
- 预览 MP4（1080p）: 所有资产，用于精细预览
- 参数文档（.md）: 每个资产一份
```

---

## 附录 A · Remotion 组件目录结构（当前实际状态 v2.0）

```
lib/remotion/
├── compositions/
│   ├── StudioVideo.tsx                 # ✅ 含 SceneKits 序列拼接 + renderKitScene
│   ├── KeyframeScene.tsx               # ✅ 三层动效渲染管线（背景/文字/叠层）
│   ├── MotionPreview.tsx               # ✅ 34 段全量预览合成
│   └── SingleMotionPreview.tsx         # ✅ 单资产悬停预览合成（34 个 case）
└── motion/                             # ✅ 39 个动效组件（全部已实现）
    │
    ├── # M01 Logo（3个）
    ├── LogoRevealMinimal.tsx           # ML-001 ✅
    ├── LogoBreatheLoop.tsx             # ML-003 ✅
    ├── LogoGlitch.tsx                  # ✅
    │
    ├── # M02 文字动效（10个）
    ├── TitleCharBounce.tsx             # MT-001 ✅
    ├── TitleWipeSlide.tsx              # MT-002 ✅
    ├── Counter.tsx                     # MT-003 ✅
    ├── TextGlitch.tsx                  # MT-004 ✅
    ├── Typewriter.tsx                  # MT-005 ✅
    ├── WordFadeIn.tsx                  # MT-006 ✅
    ├── FlipReveal.tsx                  # MT-007 ✅
    ├── ZoomPunch.tsx                   # MT-008 ✅
    ├── SplitReveal.tsx                 # MT-009 ✅
    ├── KineticTitle.tsx                # MT-010 ✅（⚠️ premountFor 待替换）
    │
    ├── # M05 过场（5个）
    ├── FadeUp.tsx                      # ✅
    ├── SlideHorizontal.tsx             # TR-002 ✅
    ├── ZoomBlur.tsx                    # ✅
    ├── FlashCut.tsx                    # TR-001 ✅
    ├── LightLeakOverlay.tsx            # TR-005 ✅
    │
    ├── # M07 背景（6个）
    ├── GradientBackground.tsx          # BG-001 ✅
    ├── ParticleBackground.tsx          # BG-002 ✅
    ├── NoiseGrain.tsx                  # BG-003 ✅
    ├── GridLines.tsx                   # BG-004 ✅
    ├── WaveFlow.tsx                    # BG-005 ✅
    ├── FloatingOrbs3D.tsx              # BG-006 ✅（⚠️ @types/three 待安装）
    │
    ├── # M08 数据可视化（2个）
    ├── AnimatedLineChart.tsx           # DV-001 ✅（支持 params.data）
    ├── CircularProgress.tsx            # DV-002 ✅（支持 params.value）
    │
    ├── # M09 叠层微动效（6个）
    ├── BeatFlash.tsx                   # MM-001 ✅
    ├── CameraShake.tsx                 # MM-002 ✅
    ├── ScanLine.tsx                    # MM-003 ✅
    ├── Spotlight.tsx                   # MM-004 ✅
    ├── MorphBlob.tsx                   # MM-005 ✅
    ├── SpeedLines.tsx                  # MM-006 ✅
    │
    ├── # M11 音频可视化（3个）
    ├── AudioSpectrum.tsx               # AV-001 ✅（⚠️ 需真实 src 才能响应音频）
    ├── AudioWaveformLine.tsx           # AV-002 ✅（⚠️ 同上）
    ├── AudioReactiveBg.tsx             # AV-003 ✅
    │
    ├── # PK 品牌套件（2个）
    ├── BrandIntro.tsx                  # PK-001 ✅（支持 params.logoText/accentColor）
    ├── SocialOutro.tsx                 # PK-002 ✅（支持 params.ctaText/handle）
    │
    └── index.ts                        # ✅ 统一导出全部 39 个组件

lib/motion/
├── types.ts                            # ✅ MotionAsset 完整类型定义
└── store.ts                            # ✅ 资产注册表（39 个资产）

lib/studio/
└── types.ts                            # ✅ StudioKeyframe.motionEffects（含 params?）
                                        # ✅ SceneKits（intro/transition/outro，含 params?）

components/dashboard/studio/
├── keyframe-card.tsx                   # ✅ 3-Tab 动效面板 + 悬停预览 + DV参数输入
├── scene-kit-panel.tsx                 # ✅ 场景套件面板 + PK参数输入
└── preview-player.tsx                  # ✅ 含 sceneKits，时长计算含套件帧数

app/
├── dashboard/studio/page.tsx           # ✅ SceneKitPanel 集成，KeyframeList 滚动修复
└── motion-preview/                     # ✅ 34 个动效逐段预览页
```

**REST API（已上线）：**
```
GET /api/studio/motion-assets           # 资产列表，支持多维筛选
GET /api/studio/motion-assets/[id]      # 单个资产详情
GET /api/studio/motion-kits             # 场景套件列表
```

## 附录 B · 动效库维护规范

| 规范项 | 要求 |
|-------|------|
| 新增资产 | 必须有预览 GIF + 参数文档才能入库 |
| 版本更新 | 使用语义化版本（v1.0/v1.1/v2.0），保留旧版 |
| 废弃资产 | 标记 `[DEPRECATED]` 而非直接删除，保留 6 个月 |
| 质量标准 | 导出视频必须通过 QC 检查：无抖动/无锯齿/参数正确 |
| 更新频率 | 每月至少新增 5 个资产，每季度进行一次体系回顾 |

## 附录 C · 品牌动效设计原则（Motion Principles）

```
1. 克制优先（Restrained First）
   所有动效默认使用最少的运动量，有意图地添加复杂性

2. 目的性（Purpose-Driven）
   每个运动必须服务于信息传达，而非纯粹装饰

3. 节奏一致（Rhythmic Consistency）
   同一视频内所有动效共享相同的节奏感知

4. 品牌可识别（Brand Recognizable）
   动效风格应能被受众识别为品牌专属

5. 性能友好（Performance Aware）
   Remotion 渲染性能 + 导出文件大小在合理范围
```

---

---

## 附录 D · 版本历史

| 版本 | 日期 | 主要变更 |
|------|------|---------|
| v1.0 | 2026-03-17 | 初始系统设计方案，22 个基础组件规划 |
| v1.1 | 2026-03-17 | Phase 1 完成：22 → 24 个组件，Studio 接口规范化，BrandIntro/SocialOutro 新增 |
| v1.2 | 2026-03-17 | Studio 集成完成：3-Tab 动效面板，悬停预览，5 个高视觉冲击力新组件 |
| v1.3 | 2026-03-17 | 10 个高级组件新增（BG-006, MT-010, TR-005, DV-001/002, AV-001/002/003, PK-001/002），动效库 24 → 34 个，motion-preview 侧边栏同步 |
| v1.4 | 2026-03-18 | 场景套件系统（SceneKits）上线：项目级 intro/transition/outro 槽位，StudioVideo Series 拼接重构，SceneKitPanel UI |
| **v2.0** | **2026-03-18** | **参数化完成（motionEffects/SceneKits 加 params?），DV/PK 参数输入 UI，左栏滚动修复，文档全面更新至 39 个组件实际状态** |

---

*文档版本：v2.0 | 最后更新：2026-03-18 | 维护团队：Studio Design System*
*下次回顾：2026-06 | 相关文档：[MOTION_STUDIO_INTEGRATION_REPORT.md](MOTION_STUDIO_INTEGRATION_REPORT.md) · [motion-system-report.md](motion-system-report.md)*
