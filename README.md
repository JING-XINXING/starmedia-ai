# StarMedia AI

自媒体内容创作与发布助手。用大模型生成文章 / 脚本 / 标题，支持 TTS 配音、素材管理与多平台发布（部分能力仍在迭代）。前后端同进程（Next.js App Router）。

## 技术栈

- Next.js 16 + React 19 + TypeScript + Tailwind CSS
- Prisma + SQLite
- JWT 认证
- 可选 Remotion 视频预览

## 端口

| 服务 | 端口 |
|------|------|
| Web / API | 48715 |
| Remotion 预览 | 48901 |

## 快速开始

```bash
git clone https://github.com/JING-XINXING/starmedia-ai.git
cd starmedia-ai

cp .env.example .env
# 填写 JWT_SECRET；各 LLM API Key 可稍后在设置页配置

npm install
npx prisma db push
npm run dev
```

打开 http://localhost:48715

## 测试

当前以手工冒烟为主：

```bash
npm run lint
# 启动后访问首页与 /dashboard（需先注册登录）
curl -s -o /dev/null -w "%{http_code}" http://localhost:48715
```

## 安全说明

- 不要提交 `.env` 与 `*.db`（可能含用户与密钥）。
- 生产环境必须设置强随机 `JWT_SECRET`。

## 许可证

MIT
