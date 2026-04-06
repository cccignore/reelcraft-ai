import type { FunctionDeclaration, Type } from '@google/genai'

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'web_search',
    description:
      '搜索互联网获取与主题相关的最新信息。返回标题、URL、摘要列表。' +
      '你可以多次调用此工具尝试不同的查询词组合，以获取更全面的信息。',
    parameters: {
      type: 'OBJECT' as Type,
      properties: {
        query: {
          type: 'STRING' as Type,
          description: '搜索查询词，支持中英文',
        },
        timeWindow: {
          type: 'STRING' as Type,
          description: '时间范围过滤，可选值：24h、7d、30d，不传则不限',
          enum: ['24h', '7d', '30d'],
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'extract_article',
    description:
      '提取指定 URL 的文章正文内容。用于深入阅读搜索结果中感兴趣的文章。' +
      '返回标题和 markdown 格式正文。仅在需要深入了解某篇文章时调用。',
    parameters: {
      type: 'OBJECT' as Type,
      properties: {
        url: {
          type: 'STRING' as Type,
          description: '要提取正文的文章 URL',
        },
        focus: {
          type: 'STRING' as Type,
          description: '可选，指定关注的重点方向，帮助提取更相关的内容',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'plan_video',
    description:
      '确定视频的整体规划。在完成研究后调用此工具来确定视频标题、摘要和关键帧结构。' +
      '必须在调用 create_keyframe 之前先调用此工具。',
    parameters: {
      type: 'OBJECT' as Type,
      properties: {
        title: {
          type: 'STRING' as Type,
          description: '视频最终标题',
        },
        summary: {
          type: 'STRING' as Type,
          description: '视频内容摘要，50-100字',
        },
        frames: {
          type: 'ARRAY' as Type,
          description: '关键帧规划列表，4-8帧',
          items: {
            type: 'OBJECT' as Type,
            properties: {
              title: {
                type: 'STRING' as Type,
                description: '帧小标题，3-8字的方向定位词',
              },
              visualIntent: {
                type: 'STRING' as Type,
                description: '视觉意图描述，说明这一帧要表达什么画面',
              },
            },
            required: ['title', 'visualIntent'],
          },
        },
      },
      required: ['title', 'summary', 'frames'],
    },
  },
  {
    name: 'create_keyframe',
    description:
      '创建单个关键帧的完整内容。必须先调用 plan_video 确定整体规划后，再逐帧调用此工具。' +
      '按 plan_video 中的帧顺序依次创建，每次调用创建一帧。',
    parameters: {
      type: 'OBJECT' as Type,
      properties: {
        index: {
          type: 'NUMBER' as Type,
          description: '帧索引（从0开始），对应 plan_video 中的帧顺序',
        },
        title: {
          type: 'STRING' as Type,
          description: '帧小标题，3-8字，用于方向定位',
        },
        text: {
          type: 'STRING' as Type,
          description: '帧文案，10-25字，用于最终成片字幕。简洁有力，避免空泛修辞',
        },
        imagePrompt: {
          type: 'STRING' as Type,
          description:
            '英文图像生成 prompt。包含场景、主体、景别、光线、色调、构图等细节。' +
            '不要包含任何文字/字母/数字/logo/水印的描述。',
        },
      },
      required: ['index', 'title', 'text', 'imagePrompt'],
    },
  },
]
