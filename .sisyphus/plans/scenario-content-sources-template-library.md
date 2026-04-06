# Studio 场景化内容、搜索/爬虫 Provider 与模板 Marketplace 开发规划

> 目标：把当前偏“泛主题视频生成”的 Studio，升级为“场景驱动 + 来源驱动 + 模板驱动 + 可交易模板生态”的创作系统。V1 先接入 Firecrawl 作为搜索/抓取能力提供方，同时把搜索/爬虫能力做成可配置 provider，便于后续平滑接入自建的 Crawl4AI。`AI 资讯` 只是测试和验证这套能力的一个典型主题，不是项目本身唯一方向。  
> 范围说明：本规划**不包含**右侧 AI 日志区改造；但**包含**模板 marketplace，因为它已被明确为营收来源之一。

## 一、背景与问题定义

当前 Studio 已具备以下基础能力：

- 支持创建 Studio 项目，并在编辑器中逐帧编辑标题、字幕、图片、视频、时长和过渡；
- 支持单帧 AI 生成标题、字幕、图片和视频；
- 支持用 Remotion 将关键帧导出为完整视频；
- 已具备 auto-video 阶段式流水线（`script -> storyboard -> images -> videos -> concat`）；
- 产品层面已经对外承诺“模板库”“热门场景模板”等方向；
- 仓库内部已经存在 provider 抽象先例，例如 `lib/ai-provider.ts` 对 AI 供应商做了切换设计。

但在真实体验和产品规划层面，当前系统仍存在 7 类核心问题：

1. **场景意图缺失**：当前只采集“项目标题 + 创作描述”，系统没有把“资讯介绍”“产品测评”“知识总结”“趋势解读”这类内容类型作为明确场景处理。结果是用户输入一个具体主题时，输出容易退化成泛化氛围视频。
2. **搜索与来源能力缺失**：现在内容生成主要依赖用户输入和模型联想，没有“内容从哪里来”的体系化能力，也缺少搜索、抓取、来源导入与归因能力。
3. **内容不够结构化**：当前脚本编排、字幕生成、图片/视频提示词整体偏 cinematic / story-driven / branded sequence，更适合氛围短片，不适合资讯解释、产品说明、知识总结这类信息型视频。
4. **缺少项目级一键生成**：现在更像逐帧工作站，用户需要逐帧点 AI。对于“给我一条某类场景视频初稿”这种需求，操作成本过高。
5. **模板能力停留在产品承诺层**：导航与官网已存在模板相关表达，但 Studio 内没有真正可复用、可分享、可克隆、可版本化的模板系统。
6. **Marketplace 尚未产品化**：模板 marketplace 被 leader 明确视为营收来源之一，但目前既没有创作者提交/审核机制，也没有价格、版权、收益分账、买家克隆使用链路。
7. **验证与灰度能力不成体系**：后端已有部分状态流转与成本能力，但缺少围绕新场景化能力、搜索 provider、marketplace 的测试基础设施、验收脚本和 feature flag。

本规划聚焦“场景建模、搜索/抓取 provider、内容规划、模板库、模板 marketplace、一键初稿、验证与灰度”七条主线。

---

## 二、总体目标（本轮）

### 业务目标

- 让用户不再只输入一个模糊主题，而是从“场景”出发进行创作。
- 建立通用的场景化内容生成能力，使平台可以围绕资讯介绍、趋势解读、产品测评、知识总结等场景生成初稿。
- 用 `AI 资讯` 作为重点测试样例，验证搜索/抓取、结构化内容编排和模板复用链路是否成立。
- 建立可复用、可分享、可克隆、可售卖的模板体系，让模板既服务创作效率，也服务平台营收。
- 让 Studio 支持“搜索/来源 + 场景 + 模板”的一键初稿，而不只是逐帧手工驱动。

### 技术目标

- 建立 `ScenarioType`、`ContentSource`、`ContentItem`、`ScenarioRun`、`Template`、`TemplateVersion`、`TemplateListing`、`TemplateShare`、`MarketplaceOrder`、`CreatorLedger` 等一等领域模型。
- 新增独立的 `AcquisitionProvider` 层，抽象 `search / crawl / extract` 三类能力。
- 明确 `Firecrawl` 为第一阶段生产 provider，`Crawl4AI` 为后续自建 provider 目标，两者通过同一接口切换。
- 在不重写现有 Studio / auto-video 渲染主链的前提下，新增上游的场景规划层。
- 为模板、来源、场景运行、marketplace 订单与收益建立可查询、可扩展、可验证的存储结构。
- 补齐测试与 feature flag 机制，保证新能力可以灰度接入。

---

## 三、设计原则

- **场景优先**：先确定“内容类型/输出目的”，再决定脚本、素材、镜头与模板，不再只靠主题词直接生成。
- **来源优先**：信息型内容必须优先依赖真实来源，而不是依赖模型自由发挥。
- **Provider 优先**：搜索/抓取能力必须通过统一 provider 层接入，不把 Firecrawl 的响应形态直接写死到业务模型里。
- **模板优先**：好的生成方式必须能沉淀为模板，支持反复复用、分享、克隆、售卖、迭代。
- **最小侵入**：复用现有 `studio`、`auto-video`、`sqlite`、`json file store` 结构扩展，不重写整套视频执行链路。
- **可灰度**：所有新能力都必须带 feature flag，不影响现有 Studio 的普通主题视频入口。
- **可回溯**：每一帧生成内容都应该能够追溯到来源内容、场景规划记录、模板版本与 provider。
- **运营可控**：Marketplace 先保证“可提交、可审核、可售卖、可记账”，再逐步扩展自动分账、推荐排序和创作者生态。

---

## 四、需求分解与实施方案

## A. 场景建模：把“内容场景”变成一等能力

### A1. 目标

- 让 Studio 不再只理解“style”，而是理解“这是哪一种内容场景”。
- 让“资讯介绍、趋势解读、产品测评、知识总结”等成为平台可持续扩展的正式场景集合。
- `AI 资讯` 仅作为其中一个验证样例，不把架构写死成“只能做 AI 新闻”。

### A2. 建议场景模型

新增统一场景抽象：

- `ScenarioType`
  - `ai-news-roundup`
  - `industry-news-brief`
  - `product-review`
  - `source-backed-brief`
  - 后续可扩展：`trend-explainer`、`knowledge-summary`

- `ScenarioRun`
  - 记录一次场景规划执行
  - 关联来源、模板、主题、时间窗口、provider、生成结果、错误信息

说明：

- `StudioProject` 继续作为下游编辑对象；
- `ScenarioRun` 作为上游“场景规划结果”与“来源快照”的承载体；
- 项目只保留必要关联 ID，不承担全部场景状态主存储。

### A3. 核心流程

新的项目创建路径分两类：

1. **普通主题视频**：保留现有 `title + description` 创建方式。
2. **场景视频**：新增“场景优先”入口，要求至少提供：
   - 场景类型
   - 主题
   - 搜索词或来源条件
   - 模板
   - 时间窗口（如近 24h / 近 7d）

场景视频创建流程：

1. 根据场景和主题调用搜索/抓取 provider；
2. 拉取并归一化内容项；
3. 去重、排序、筛选有效内容；
4. 将内容项 + 模板输入 `ScenarioPlanner`；
5. 产出带来源归因的帧规划结果；
6. 将结果映射为 `StudioProject + StudioKeyframe` 初稿；
7. 进入 Studio 编辑器继续人工调整。

### A4. 影响文件（建议）

- `lib/studio/types.ts`
- `app/dashboard/studio/page.tsx`
- `app/api/studio/projects/route.ts`
- 新增：`lib/studio/scenario/*`
- 新增：`app/api/scenario-plans/*`

---

## B. 搜索/抓取 Provider 层：Firecrawl 优先，兼容 Crawl4AI

### B1. 目标

- 为 Studio 增加统一的“搜索 / 抓取 / 抽取”能力，不把业务写死在某个供应商上。
- 第一阶段先用 Firecrawl 快速获得全网搜索与抓取能力。
- 第二阶段预留 Crawl4AI 接口，便于后续自建部署、降低长期成本与增强可控性。

### B2. Provider 策略

V1 策略明确如下：

- **默认生产 provider**：`firecrawl`
- **后续兼容 provider**：`crawl4ai`
- **切换方式**：配置化 provider registry + feature flag，不靠硬编码替换

### B3. 能力拆分

Provider 层必须拆成三类操作，不能混成一个“搜索服务”：

- `search`
  - 面向主题搜索全网结果
- `crawl`
  - 面向 URL / 域名抓取页面与子页面
- `extract`
  - 面向正文、摘要、结构化字段提取

### B4. 建议接口

建议新增统一接口：

- `AcquisitionProvider`
  - `search(query, options)`
  - `crawl(url, options)`
  - `extract(urlOrHtml, options)`
  - `getCapabilities()`
  - `estimateCost()`

- `AcquisitionProviderRegistry`
  - provider 注册
  - 默认 provider 读取
  - provider fallback 策略
  - provider 配置诊断

### B5. Firecrawl 接入定位

Firecrawl 在 V1 中承担：

- 全网搜索入口
- 页面抓取
- LLM-ready markdown / structured output 基础能力
- 缓存、credits、robots 约束、失败返回的第一阶段能力

规划要求：

- Firecrawl 的响应结构必须先归一化，再进入业务模型；
- 不能把 Firecrawl 特有字段直接写进 `StudioProject`、`ScenarioRun` 或 `Template` 主模型。

### B6. Crawl4AI 兼容定位

Crawl4AI 在规划中作为：

- 自建 provider 的目标实现；
- 面向成本可控、自托管、深度抓取与长链路爬取的后续能力；
- 与 Firecrawl 共用同一 provider contract。

### B7. 成本与回退策略

- Firecrawl 需纳入现有成本/配额体系，不新增平行计费逻辑；
- provider 失败必须返回结构化错误；
- fallback 默认采用“运营可控”模式，不建议在 V1 做静默自动切换，避免双重消耗与问题定位困难。

### B8. 影响文件（建议）

- 参考：`lib/ai-provider.ts`
- 新增：`lib/acquisition-provider/*`
- 新增：`app/api/acquisition/*`
- 新增：`lib/content-sources/*`
- 新增：`lib/content-crawler/*`

---

## C. 内容归一化、去重、排序与来源归因

### C1. 目标

- 把不同 provider 和不同来源拉回来的内容统一成可被场景规划消费的数据结构。
- 解决重复内容、旧内容、无效链接、无标题等问题。
- 确保每个被用于视频的内容项都能追溯到来源与 provider。

### C2. 内容模型

建议新增 `ContentItem`：

- `id`
- `provider`
- `source_id`
- `canonical_url`
- `original_url`
- `title`
- `summary`
- `published_at`
- `author`
- `hero_image_url`
- `language`
- `body_excerpt`
- `rank_score`
- `duplicate_group_id`
- `alternate_source_ids`
- `citation_fields_json`

### C3. 去重策略

采用三层去重：

1. **Exact dedupe**：标准化标题 + pubDate + canonicalUrl hash
2. **URL dedupe**：去除 tracking params 后按 canonical URL 合并
3. **Near-duplicate dedupe**：近似标题 / 正文摘要 hash 合并

### C4. 排序策略

建议按以下维度综合排序：

- 发布时间（新鲜度）
- 来源权重（官方、头部媒体、稳定域名优先）
- 新颖性（避免过度重复同一话题）
- 可解释性（是否有足够信息支撑分镜）

### C5. 归因要求

- 每个内容项必须有 `canonical_url`
- 每个最终帧必须带至少 1 条来源关联
- 场景规划结果必须保存“该帧引用了哪些来源、来自哪个 provider”

### C6. 影响文件（建议）

- 新增：`lib/content-items/*`
- 新增：`app/api/content-items/*`
- `lib/db/sqlite.ts`

---

## D. 场景规划：从搜索结果与来源内容生成“结构化帧内容” 

### D1. 目标

- 不再让系统把任何具体场景都做成泛化氛围片。
- 让不同场景拥有清晰的结构化输出逻辑。
- 让字幕和提示词围绕“信息表达/解释结构”而不是“概念氛围”来生成。

### D2. 规划原则

- 每帧都必须有来源支撑；
- 字幕必须面向“信息传达”，而不是空泛宣传语；
- 画面必须服务于“解释内容”，而不是只追求风格化视觉；
- 同一条视频必须有明确的信息推进关系。

### D3. 建议的通用信息型帧结构

建议 V1 默认 4-5 帧：

1. **背景帧**：交代主题 / 问题背景
2. **焦点帧**：本轮最值得讲的核心信息是什么
3. **解释帧**：这件事为什么重要 / 核心差异是什么
4. **影响帧**：对用户、行业、品牌或产品会产生什么影响
5. **结尾帧（可选）**：趋势展望、结论或下一步建议

补充说明：

- 当场景为 `AI 资讯` 时，上述结构对应“背景/焦点资讯/解释/影响/展望”；
- 当场景为 `产品测评` 时，可映射为“背景/核心卖点/实际表现/适用人群/结论”；
- 当场景为 `知识总结` 时，可映射为“问题/核心概念/拆解/应用/总结”。

### D4. 场景规划输出

`ScenarioPlanner` 输出应包含：

- 帧角色（background / focus / explanation / impact / outlook）
- 帧标题
- 字幕
- 来源列表
- 图片 prompt
- 视频 prompt hint
- 推荐镜头表达

### D5. 与当前系统的差异

当前 `scaffoldKeyframes()` 是：

- 4-5 帧
- 开头-发展-结尾
- 字幕简洁有力
- 图片 prompt 偏 cinematic

新的场景规划必须替换为：

- 以搜索/来源为先
- 以帧角色为先
- 以“场景化结构”为先

### D6. 影响文件（建议）

- `lib/studio/ai-agent.ts`
- `lib/studio/video-generator.ts`
- 新增：`lib/studio/scenario-planner/*`
- 新增：`app/api/scenario-plans/*`

---

## E. 模板库：把“好用的生成方式”沉淀下来

### E1. 目标

- 让用户不只是“临时生成一次”，而是能复用成熟模板。
- 让平台真正具备“模板推广能力”，支撑产品传播与使用增长。
- 为 Marketplace 提供上游模板资产池。

### E2. V1 模板策略

V1 模板能力定义为：

- 用户私有模板草稿
- 模板发布
- 分享链接
- 克隆模板
- 模板版本历史
- 模板与场景、来源、输出结构的绑定

### E3. 模板模型

建议新增：

- `Template`
  - `id`
  - `owner_user_id`
  - `name`
  - `category`
  - `scenario_type`
  - `status`（draft / published / archived）
  - `latest_version`
  - `parent_template_id`

- `TemplateVersion`
  - `id`
  - `template_id`
  - `version`
  - `schema_json`
  - `prompt_rules_json`
  - `frame_rules_json`
  - `created_at`

- `TemplateShare`
  - `id`
  - `template_id`
  - `share_token`
  - `status`（active / revoked）
  - `created_at`

### E4. 种子模板建议

首批模板建议内置：

- `AI News Brief`（测试样例模板）
- `AI Industry Roundup`
- `Source-backed Explainer`
- `Tech Pulse 60s`
- `Product Review Quick Cut`
- `Knowledge Summary 60s`

### E5. 模板库页面目标

`/dashboard/templates` 不再只是营销概念，而应成为真实产品页面，至少具备：

- 模板浏览
- 搜索 / 分类筛选
- 模板预览
- 克隆使用
- 发布状态
- 最近使用
- 我的模板

### E6. 影响文件（建议）

- `components/dashboard/dashboard-sidebar.tsx`
- 新增：`app/dashboard/templates/*`
- 新增：`app/api/templates/*`
- 新增：`lib/templates/*`

---

## F. 模板 Marketplace：把模板系统变成营收模块

### F1. 目标

- 把模板 marketplace 明确作为平台营收来源之一。
- 建立创作者提交、审核、上架、定价、分账与买家使用闭环。

### F2. V1 Marketplace 范围

V1 建议至少实现：

- 创作者资料
- 模板上架申请
- 平台审核流
- 模板 listing 页面
- 定价与 license 元数据
- 买家获取/克隆/使用链路
- 交易记录与收益台账

V1 可以暂缓但要预留：

- 自动税务/KYC
- 复杂推荐系统
- 社区评论与评分
- 大规模自动分账

### F3. Marketplace 模型

建议新增：

- `TemplateListing`
  - `id`
  - `template_id`
  - `creator_id`
  - `status`（draft / pending_review / published / delisted）
  - `price`
  - `license_type`
  - `category`
  - `thumbnail`
  - `listing_copy`

- `MarketplaceOrder`
  - `id`
  - `listing_id`
  - `buyer_user_id`
  - `price_paid`
  - `status`
  - `created_at`

- `CreatorLedger`
  - `id`
  - `creator_id`
  - `listing_id`
  - `gross_usd`
  - `platform_fee_usd`
  - `creator_net_usd`
  - `status`（pending_review / pending_payout / paid）
  - `created_at`

### F4. 核心流程

创作者侧：

1. 创建创作者资料
2. 选择模板并提交上架
3. 填写标题、分类、售价、license、封面、说明
4. 提交审核
5. 平台审核通过后发布

买家侧：

1. 浏览 marketplace
2. 查看 listing 详情
3. 免费获取或付费购买
4. 一键克隆到个人模板库
5. 基于该模板创建 Studio 项目

平台侧：

1. 审核模板质量与版权风险
2. 管理上架状态
3. 管理收益台账与分账状态

### F5. 与当前营收逻辑的关系

目前产品已经有：

- 订阅定价文案
- 模板作为高级能力的产品表达
- 内容分成的商业模式描述

因此 marketplace 不应再被视为“后续想法”，而应作为与订阅并行的营收模块纳入核心规划。

### F6. 影响文件（建议）

- `README.md`
- `components/pricing-tables.tsx`
- 新增：`app/dashboard/marketplace/*`
- 新增：`app/api/marketplace/*`
- 新增：`lib/marketplace/*`
- `lib/db/sqlite.ts`

---

## G. Studio 新建入口改造：从“写一句话”升级为“场景优先”

### G1. 目标

- 保留原有普通主题视频创建方式；
- 新增“场景视频”入口；
- 支持基于搜索/来源和模板一键生成项目初稿。

### G2. 新建入口建议

当前入口：

- 项目标题
- 创作描述

建议改为双模式：

1. **普通主题视频**
   - 保持现有 `title + description`

2. **场景视频**
   - 场景类型
   - 主题
   - 搜索词 / 来源条件
   - 模板
   - 时间窗口

### G3. 创建流程

场景视频创建时：

1. 读取场景参数
2. 调用 provider 搜索与抽取内容
3. 生成 `ScenarioRun`
4. 执行 `ScenarioPlanner`
5. 产出关键帧初稿
6. 落回 `StudioProject`
7. 打开编辑器继续细调

### G4. 向后兼容要求

- 旧项目必须继续可打开；
- 普通主题视频入口必须继续保留；
- 场景化失败时必须明确报错，不得卡死整个创建流程；
- 不允许因为缺少场景字段而影响现有项目渲染。

### G5. 影响文件（建议）

- `app/dashboard/studio/page.tsx`
- `app/api/studio/projects/route.ts`
- 新增：`lib/studio/scenario-to-project/*`

---

## H. 测试、灰度与验证

### H1. 目标

- 防止新场景化能力直接冲击现有 Studio。
- 让 provider 接入、搜索/抓取、场景规划、模板库、marketplace 都能被自动验证。

### H2. 基础要求

- 引入 feature flags：
  - `studioScenarioMode`
  - `templateLibraryV1`
  - `marketplaceV1`
  - `acquisitionProvidersV1`
- 引入测试基础设施：
  - API smoke
  - 服务层单测
  - Playwright 页面验收

### H3. 验证重点

- Firecrawl provider 可以作为默认 provider 正常工作
- provider registry 可以切换 provider，并兼容未来 Crawl4AI adapter
- 搜索结果与正文提取可以正确归一化
- 至少一个典型场景（如 `AI 资讯` 测试样例）可以生成 4 帧以上带来源的初稿
- 模板可以发布、分享、克隆
- Marketplace 支持上架、审核、购买/获取、收益台账
- Studio 可以从场景入口创建项目
- 旧项目仍能正常打开与导出

### H4. 验证命令（基线）

- `npm run lint`
- `npm run build`
- `GET /api/acquisition/providers`
- `POST /api/acquisition/search`
- `POST /api/acquisition/crawl`
- `POST /api/acquisition/extract`
- `GET /api/content-items`
- `POST /api/scenario-plans`
- `POST /api/templates/:id/clone`
- `POST /api/marketplace/listings`
- `POST /api/studio/projects`（scenario mode）

---

## 五、实施顺序（不设时间，仅按依赖关系）

### 阶段 1：基础设施与模型层

- 建立测试基础设施与 feature flags
- 建立 `ScenarioType / ContentSource / ContentItem / Template / TemplateVersion / TemplateListing / MarketplaceOrder / CreatorLedger / ScenarioRun` 模型
- 明确存储边界：
  - `StudioProject` 继续用 JSON
  - 来源/模板/订单/收益/场景运行进入 SQLite

### 阶段 2：搜索/抓取 provider 层

- 建立 `AcquisitionProvider` 抽象
- 接入 Firecrawl 作为第一阶段生产 provider
- 建立 provider registry、配置、缓存、成本和错误分类

### 阶段 3：内容处理与场景规划层

- 实现内容归一化、去重、排序、归因
- 实现通用场景规划器，并以 `AI 资讯` 作为重点测试样例

### 阶段 4：模板系统与模板库页面

- 实现模板后端、模板版本、分享、克隆
- 改造 `/dashboard/templates`
- 内置首批种子模板

### 阶段 5：Template Marketplace

- 实现创作者资料、模板上架申请、审核流、listing 页面
- 实现定价、license、订单、收益台账
- 接通买家克隆/使用路径

### 阶段 6：Studio 场景入口与一键初稿

- 改造 Studio 新建入口为“场景优先”
- 接通一键初稿生成
- 保持旧入口兼容

### 阶段 7：自建 provider 扩展与回归

- 接入 Crawl4AI adapter
- 评估 Firecrawl / Crawl4AI 切换路径
- 补齐文档、种子数据说明、运维和合规说明

---

## 六、验收清单

- [ ] Studio 新建入口支持“普通主题视频 / 场景视频”双模式
- [ ] 至少一个信息型场景（如 `AI 资讯` 测试样例）可以基于搜索/来源生成 4-5 帧初稿
- [ ] 每帧都具备来源归因，不再是纯“科技氛围片”式泛化文案
- [ ] Firecrawl 作为默认 provider 可正常完成 search / crawl / extract
- [ ] provider registry 已预留 Crawl4AI adapter 接口
- [ ] 模板库支持模板浏览、筛选、克隆、分享、发布状态
- [ ] 模板具备版本化能力
- [ ] marketplace 支持至少“创作者提交、平台审核、listing 展示、买家克隆、收益台账”
- [ ] `npm run lint` 通过
- [ ] `npm run build` 通过
- [ ] 旧项目与旧创建入口不受破坏

---

## 七、风险与回滚

### 风险

- Firecrawl 成本、credits 与 rate limit 不稳定，影响批量搜索/抓取成本
- provider 切换设计不当，导致 Firecrawl 的响应结构污染业务模型
- 搜索结果噪音大，导致场景规划输出仍然空泛
- 模板 marketplace 引入审核、版权、收益分账等运营复杂度
- 模板抽象过早，导致模板结构复杂但不易用
- 场景入口改造影响旧用户习惯

### 回滚策略

- 场景化总开关：`studioScenarioMode=false`
- provider 层开关：`acquisitionProvidersV1=false`
- 模板库开关：`templateLibraryV1=false`
- marketplace 开关：`marketplaceV1=false`
- 新入口异常时，回退到原始 `title + description` 创建路径
- 保持现有 `StudioProject` 渲染链路不变，确保旧项目不受影响

---

## 八、后续扩展（下一阶段）

- 从 `AI 资讯` 测试样例扩展到更多正式场景：产品测评、趋势解读、知识总结、行业简报
- 从 Firecrawl 单一生产 provider 扩展到 Firecrawl + Crawl4AI 的可切换生产策略
- 引入更强的 provider fallback、缓存策略和成本优化策略
- 对 marketplace 增加推荐排序、创作者等级、模板合集、热门模板榜单
- 引入更细的 license 管理、退款策略与自动分账能力
- 如果业务验证通过，再评估更开放的网页抓取能力与更完整的创作者生态
