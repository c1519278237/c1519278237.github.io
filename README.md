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

## 维护项目

[项目目录](https://c1519278237.github.io/projects/)支持按技术和方向筛选。新增项目时，在 [_projects](_projects/) 复制一篇 Markdown，文件名与前置信息中的 `key` 保持一致。按 `order` 排序，`stack` 在目录直接可见。

在 [_data/modules.yml](_data/modules.yml) 填写技术栈。演示媒体维护在 [_includes/demo.html](_includes/demo.html)，注明演示环境、样例数据与实测范围。

### 两种架构视图

在 [_data/projects.yml](_data/projects.yml) 维护各项目的架构数据。`technical` 描述客户端、接口、模块依赖、外部服务和数据归属。`sequence` 描述一次具体业务操作，按阶段记录参与方、调用、返回、异步消息与分支。`routes` 存放可展开的代码依据和测试范围。

在含 PyYAML 的 Python 3.10 或更新环境中执行 `python _tools/render_arch.py`。提交生成的 `assets/arch-项目键名.svg` 和 `assets/design-项目键名.svg`。GitHub Pages 直接提供这两张矢量图，无需在服务器运行 Python。

[千预千寻技术架构](assets/arch-parking.svg) · [千预千寻实现时序](assets/design-parking.svg)

## 更新个人资料

- 在 [index.html](index.html) 修改教育经历、研究方向和奖项，在 [_includes/skills.html](_includes/skills.html) 修改技术能力，在 [_data/projects.yml](_data/projects.yml) 修改代表项目。
- [履历佐证](evidence.html) 按项目和竞赛列出证明节选、官方名单与查找位置。更新时保留已有的片段链接。公开节选存放在 `assets/evidence/`，提交前逐张核对，排除个人信息和签章。
- 作品集的可编辑源文件在 [_tools/portfolio.html](_tools/portfolio.html)。使用 Chromium 内核浏览器打开，在打印设置中选择 A4、100% 缩放、无边距、背景图形，关闭页眉和页脚。确认只有一页后，另存至 `assets/c1519278237-portfolio.pdf`。
- 在 [_config.yml](_config.yml) 修改站点标题与摘要。在 [assets](assets/) 更新作品集 PDF、分享预览图和项目实录。
- 个人提交面板通过 GitHub 公开接口读取提交，限流或离线时显示已核对的快照。添加交互项目时，需要同步更新 [commits.js](assets/commits.js) 的项目及快照。
- [Pages 设置](https://github.com/c1519278237/c1519278237.github.io/settings/pages) 的发布源为 **Deploy from a branch**，使用 `main` 下的 `/ (root)`。
