# c1519278237 的个人站与技术博客

[个人主页](https://c1519278237.github.io/) · [技术博客](https://c1519278237.github.io/blog/) · [查看部署](https://github.com/c1519278237/c1519278237.github.io/actions)

本站使用 GitHub Pages 与 Jekyll，从 `main` 分支根目录发布。浏览器端使用原生 JavaScript、WebGL 2 和 Fetch API，无需安装前端依赖或配置密钥。

## 写一篇技术笔记

1. 登录 GitHub，点击[在 _posts 下新建文章](https://github.com/c1519278237/c1519278237.github.io/new/main/_posts/)。
2. 文件名按 `YYYY-MM-DD-英文短名.md` 填写。示例为 `2026-12-29-vector-search.md`。每篇使用不同的英文短名。
3. 复制下面的模板，修改标题、摘要、分类和正文。文章日期默认取文件名中的日期。
4. 点击 **Commit changes**，提交到 `main`。构建完成后，主页最近四篇、技术博客、全文索引和订阅源会一起更新。

```markdown
---
layout: post
title: "向量检索的一个小实验"
description: "比较两种检索方式返回的片段。"
category: AI 工程
---

在这里写正文。

## 方法

写下问题、实现和验证过程。
```

示例路径为 `/posts/vector-search/`。写作时可使用 Markdown 的图片、代码块和表格。文章里引用图片时可放在 `assets` 下，使用 `![示意图](/assets/example.png)`。

## 更新个人资料

- 在 [index.html](index.html) 修改教育经历、研究方向、奖项和技术栈，在 [_data/projects.yml](_data/projects.yml) 修改代表项目。
- 在 [_config.yml](_config.yml) 修改站点标题与摘要。在 [assets](assets/) 更新作品集 PDF、分享预览图和项目插图。
- 个人提交面板通过 GitHub 公开接口读取提交，限流或离线时显示已核对的快照。添加交互项目时，需要同步更新 [commits.js](assets/commits.js) 的项目及快照。
- [Pages 设置](https://github.com/c1519278237/c1519278237.github.io/settings/pages) 的发布源为 **Deploy from a branch**，使用 `main` 下的 `/ (root)`。
