import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken } from '@/lib/auth'
import { successResponse, unauthorizedResponse, errorResponse } from '@/lib/response'

const DEMO_ARTICLES = [
    {
        title: 'AI 时代：自媒体创作者的效率革命',
        tags: 'AI,自媒体,效率,创作',
        description: '探讨 AI 如何改变内容创作的方式',
        content: `# AI 时代：自媒体创作者的效率革命

> 当人工智能遇上内容创作，一场效率革命正在悄然发生。

## 前言

2024 年以来，AI 技术在内容创作领域的应用进入了爆发期。从 ChatGPT 到各种专业创作工具，AI 正在深刻改变自媒体从业者的工作方式。

## 一、AI 给自媒体带来的三大变革

### 1. 创意生成：从"灵感枯竭"到"创意无限"

传统创作中，最痛苦的环节莫过于**找选题**和**定框架**。AI 的出现让这个过程变得轻而易举：

- 输入关键词即可生成数十个选题方向
- 自动分析热点趋势，推荐潜在爆款话题
- 根据历史数据预测内容表现

### 2. 内容生成：从"字斟句酌"到"快速产出"

AI 写作助手可以帮助创作者：

1. **生成初稿** — 根据大纲快速生成完整文章
2. **多风格改写** — 同一内容适配不同平台的语言风格
3. **标题优化** — 生成多个备选标题，提高点击率

### 3. 多平台分发：从"逐一搬运"到"一键发布"

> 一篇文章，N 个平台，一键搞定。

过去，创作者需要手动将内容发布到各个平台，调整格式、上传封面。如今，智能发布系统可以自动完成这些工作。

## 二、实用工具推荐

| 工具 | 功能 | 推荐度 |
|------|------|--------|
| StarMedia AI | 全栈内容创作+发布 | ⭐⭐⭐⭐⭐ |
| ChatGPT | 通用 AI 写作 | ⭐⭐⭐⭐ |
| Cursor | AI 编程助手 | ⭐⭐⭐⭐ |

## 三、注意事项

使用 AI 创作需要注意：

- [ ] 确保内容原创性，避免简单复制
- [ ] AI 生成的内容需要人工审核和润色
- [ ] 保持个人风格，不要完全依赖 AI
- [x] 善用 AI 提高效率，但不放弃思考

## 结语

AI 不是要取代创作者，而是成为创作者最强大的**工具**。拥抱 AI，让创作更高效、更有价值。

---

*本文由 StarMedia AI 智能工作站生成*`,
    },
    {
        title: '5 个让你的自媒体账号快速涨粉的秘诀',
        tags: '涨粉,运营,自媒体,技巧',
        description: '分享自媒体运营的实战经验',
        content: `# 5 个让你的自媒体账号快速涨粉的秘诀

> 从零到万粉，这些方法亲测有效！

## 引言

做自媒体最难的不是创作内容，而是**让你的内容被更多人看到**。经过一年的实战总结，我整理了 5 个最有效的涨粉策略。

---

## 秘诀一：找准你的"超级定位"

好的定位 = **目标用户** + **独特价值** + **持续输出**

一个清晰的定位应该用一句话就能说清楚：

> "我专注于教 **零基础小白** 用 **AI 工具** 提升 **写作效率**"

### 定位的三个维度

1. **垂直细分** — 越细越好，宁可做小领域的头部
2. **差异化** — 找到你和别人不同的切入角度
3. **可持续** — 选你能长期输出的方向

## 秘诀二：标题决定 80% 的打开率

好标题的公式：

\`\`\`
数字 + 痛点/好奇 + 解决方案
\`\`\`

**反面案例：** "关于 AI 写作的一些想法"
**正面案例：** "3 个 AI 写作技巧，让我日产 10 篇优质内容"

## 秘诀三：建立你的内容矩阵

不要只做一种类型的内容：

- 📝 **深度长文** (30%) — 建立专业度
- 🎯 **实操教程** (40%) — 增加实用价值
- 💬 **互动内容** (20%) — 提高粉丝粘性
- 🔥 **热点评论** (10%) — 蹭流量红利

## 秘诀四：学会"钩子"开头

前 3 秒（前 3 句）决定用户是否继续阅读：

- ❌ "今天给大家分享一些自媒体经验..."
- ✅ "上个月，我用一个方法从 0 涨到了 5000 粉，今天免费公开..."

## 秘诀五：持续输出 + 数据复盘

> 坚持比完美更重要。

每周复盘一次数据：
- 哪些内容阅读量最高？
- 用户在哪个环节流失？
- 什么时间发布效果最好？

---

## 总结

涨粉没有捷径，但有**方法**。用对方法，持续行动，结果自然会来。

**记住这个公式：**

\`涨粉 = 精准定位 × 优质内容 × 持续输出 × 平台算法\`

开始行动吧！🚀`,
    },
    {
        title: '深入理解 Markdown：自媒体人必备的排版利器',
        tags: 'Markdown,排版,写作工具,教程',
        description: 'Markdown 从入门到精通的完整教程',
        content: `# 深入理解 Markdown：自媒体人必备的排版利器

## 什么是 Markdown？

Markdown 是一种**轻量级标记语言**，让你用纯文本就能写出格式优美的文章。相比富文本编辑器，它有三大优势：

1. **专注写作** — 不用频繁切换工具栏
2. **格式统一** — 所有平台通用
3. **高效排版** — 几个符号搞定复杂排版

## 基础语法速查

### 标题

\`\`\`markdown
# 一级标题
## 二级标题
### 三级标题
\`\`\`

### 文字格式

| 语法 | 效果 | 用途 |
|------|------|------|
| \`**粗体**\` | **粗体** | 强调重点 |
| \`*斜体*\` | *斜体* | 引用术语 |
| \`~~删除线~~\` | ~~删除线~~ | 修改标记 |

### 列表

**无序列表用 \`-\`：**
- 要点一
- 要点二
- 要点三

**有序列表用数字：**
1. 第一步
2. 第二步
3. 第三步

### 引用

> 好的写作是改出来的，不是写出来的。—— 海明威

### 代码

行内代码用反引号：这是 \`console.log()\` 的用法。

代码块用三个反引号：

\`\`\`javascript
function hello() {
  console.log("Hello, Markdown!")
}
\`\`\`

### 链接和图片

- 链接：\`[文字](网址)\`
- 图片：\`![描述](图片地址)\`

## 进阶技巧

### 任务列表

- [x] 学会基础语法
- [x] 掌握进阶技巧
- [ ] 自定义样式

### 表格

\`\`\`markdown
| 列1 | 列2 | 列3 |
|------|------|------|
| 数据 | 数据 | 数据 |
\`\`\`

## 推荐工具

1. **StarMedia AI** — 内置 Markdown 编辑器 + AI 写作
2. **Typora** — 所见即所得
3. **VS Code** — 程序员最爱

---

*掌握 Markdown，让你的写作效率提升 200%！*`,
    },
]

// POST /api/article/demo - 创建 Demo 示例文章
export async function POST(request: NextRequest) {
    try {
        const token = request.headers.get('authorization')?.replace('Bearer ', '')
        if (!token) return unauthorizedResponse()

        const decoded = verifyToken(token)
        if (!decoded) return unauthorizedResponse()

        // 检查是否已有 Demo 文章
        const existing = await prisma.project.count({
            where: {
                userId: decoded.userId,
                type: 'ARTICLE',
                tags: { contains: 'demo' },
            },
        })

        if (existing >= 3) {
            return errorResponse('Demo 文章已存在，无需重复创建', 400)
        }

        const created = []

        for (const demo of DEMO_ARTICLES) {
            const project = await prisma.project.create({
                data: {
                    userId: decoded.userId,
                    title: demo.title,
                    type: 'ARTICLE',
                    status: 'COMPLETED',
                    content: demo.content,
                    description: demo.description,
                    tags: demo.tags,
                },
            })
            created.push({
                id: project.id,
                title: project.title,
            })
        }

        return successResponse({
            message: `成功创建 ${created.length} 篇 Demo 文章`,
            articles: created,
        }, 201)
    } catch (err) {
        console.error('Demo creation error:', err)
        return errorResponse('创建 Demo 文章失败')
    }
}
