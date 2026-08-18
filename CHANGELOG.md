# 更新日志 (Changelog)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.1.0] - 2026-03-10

### Added
- 项目开发文档 (PROJECT_DOC.md) 完整版
- README.md 项目说明文档
- 开发进度追踪功能

### Changed
- 更新数据库 schema，添加更多字段
- 完善用户界面细节
- 优化 API 错误处理

### Known Issues
- 发布功能为模拟实现，需对接真实平台 API
- 视频功能仅支持 TTS，缺少视频合成
- 数据统计为模拟数据

---

## [1.0.0] - 2026-02-27

### Added
- 基础框架搭建 (Next.js + Prisma)
- 用户认证系统 (注册/登录/JWT)
- AI 内容生成功能 (MiniMax 集成)
  - 文章生成
  - 视频脚本生成
  - 标题生成
  - 文案改写
- AI 配音功能 (ElevenLabs 集成)
- 多平台发布框架
- 素材管理基础功能
- Dashboard 用户界面
- 写作工作台
- 视频生成页面
- 发布中心
- 素材库页面
- 系统设置页面

---

## [0.1.0] - 2026-02-27

### Added
- 初始项目结构
- 基础依赖安装
- 数据库设计草稿