# 人间操作系统

一个收录人生哲学思考的博客，分为宇宙篇、人性篇、修行篇、未来篇、自由篇与互联网理论。

## 使用

```bash
npm install
npm run dev      # 本地运行，可在网页上写作
npm run build    # 生成只读的静态站点到 dist/
npm run preview  # 预览静态站点
npm test         # 运行测试
```

本地运行时，点击右上角的「写作」新建文章；在文章页点击「编辑」可以修改或删除。正文支持 Markdown，也可以插入图片。

## 文章格式

所有文章都直接保存在 `content/` 下，所属目录由文件头的 `category` 字段决定。也可以直接手动新建 Markdown 文件：

```markdown
---
title: 秩序的代价
category: cosmos
date: 2026-12-28
summary: 一句话摘要
tags:
  - 熵增
---

正文使用 Markdown 书写。插入图片：

![说明](/images/图片.png)
```

图片放在 `public/images/`，正文里用 `/images/文件名` 引用。本地写作时，也可以在正文框点击「插入图片」，或直接粘贴、拖入图片。

`category` 取值：`cosmos` 宇宙篇、`humanity` 人性篇、`practice` 修行篇、`future` 未来篇、`freedom` 自由篇、`internet` 互联网理论。也可以直接写中文名称。

序章读取 `content/人间操作系统.md`。目录名称和主题标签在 `src/lib/categories.ts` 中维护。

## 原始稿件

新写的原始文档放在 `.origin/` 中，网站不会读取这个目录。格式整理完成后，按上面的格式保存到 `content/`。
