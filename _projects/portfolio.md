---
layout: project
key: portfolio
title: 交互式作品集与技术博客
description: "面试官想核对一个项目时，往往要在简历、仓库和演示视频之间来回切换。我把实录、架构图和对应源码放在同一页，也支持按多项技术筛选项目。"
problem: "面试官要核对一项技术经历，往往要在简历、仓库和视频之间反复切换。只看技术名称，也很难判断它解决了哪个具体问题。"
solution: "我把实录、两张架构图和模块源码放在同一页。目录支持按多项技术筛选，提交面板按需读取对应仓库的记录。"
outcome: "项目页支持键盘和触屏切换。切换仓库时取消旧请求，GitHub 接口不可用时显示标明来源的提交快照。"
role: 页面设计与前端开发
group: Web 开发
stack: [Jekyll, Liquid, Markdown, YAML, HTML, CSS, JavaScript, WebGL 2, GLSL, Fetch API, AbortController, sessionStorage, GitHub Pages]
flow: [编写内容, 构建静态页面, 按需取数, 交互展示]
repo: https://github.com/c1519278237/c1519278237.github.io
order: 7
---
## 为什么把检索和提交记录分开

文章和项目随每次提交一起发布，文章索引也能在构建时生成。GitHub 提交记录随其他仓库变化，适合在读者打开面板时查询。两者更新频率不同，也有各自的失败处理方式。

在[博客搜索](/blog/)里，第一次聚焦输入框才会请求全文索引。输入时根据空格切分关键词，所有词都命中才显示文章。下载失败时，标题、分类和摘要仍然可以直接从 HTML 检索。[搜索逻辑](https://github.com/c1519278237/c1519278237.github.io/blob/main/assets/site.js)

## 如何避免旧请求覆盖新项目

打开[代表项目](/#projects)里的提交记录，选中 FtoF，再快速切到 Alove。即便 FtoF 的响应更晚到达，也应当继续显示 Alove。

[提交面板](https://github.com/c1519278237/c1519278237.github.io/blob/main/assets/commits.js)先取消前一个请求，再查对应仓库的会话缓存。请求返回后，面板检查当前请求对象和窗口状态，确认用户仍在查看同一仓库才更新列表。缓存有效期为 5 分钟，手动刷新会跳过缓存。超过 8 秒、断网或触发接口限流时，面板展示带来源的历史快照。

## 动画怎样让出渲染资源

[首页的三维曲线](/)随指针移动和拖动旋转。只有画布位于视口内且标签页可见时才调度下一帧。切回页面时重置计时，避免累积的时间差造成大幅跳动。系统开启减少动态效果，或浏览器无法建立 WebGL 2 上下文时，页面保留静态图。[渲染代码](https://github.com/c1519278237/c1519278237.github.io/blob/main/assets/field.js)
