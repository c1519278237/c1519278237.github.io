---
layout: project
key: drama
title: OpenDramaFlow · 本地短剧制作工作台
description: "短剧作者改动一个镜头的时长，后面的字幕和画面也要跟着调整。OpenDramaFlow 让分镜表和成片共用一条时间线，改动镜头后自动重算后续起点，再导出短片。"
problem: "剪掉一个镜头的几秒钟，后面的字幕和画面就可能错位。创作者每改一次分镜，都要重新核对后续时间。"
solution: "我让编辑、预览和导出共用同一条时间线。工作台按镜头时长计算起点，修改一镜后自动重排后续画面和字幕。"
outcome: "用四幅原创画面导出一段 12 秒、288 帧的无声短片。本地模型另行生成文字分镜，画面由程序绘制。"
role: 工作流设计与全栈开发
group: Web 开发
stack: ["Python 3.12+", "FastAPI", "Pydantic", "SQLite", "JavaScript", "CSS Grid", "Qwen2.5", "FFmpeg", "H.264", "pytest"]
flow: ["拆分故事", "编辑分镜", "保存版本", "合成短片"]
repo: https://github.com/c1519278237/OpenDramaFlow
order: 5
---

## 模型起草与短片渲染如何衔接

我给工作台保留了两种起稿方式。规则拆分可以直接编辑，本机模型则可结合上下文安排镜头。用 Qwen2.5-7B-Instruct 实测，模型返回两场三镜的文字草稿，时长分别为 4、6、5 秒。人物、构图与时长都可继续改动。

上方的《灯还亮着》用另一份四镜示例检验[渲染流程](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/opendramaflow/film.py)。四幅画由程序绘制，每镜三秒，FFmpeg 按镜头运动、字幕和时间顺序合成为 12 秒短片。用户可以替换成自己的图片。两项功能分别验收，模型在这个流程中负责文字。

## 从《潮汐邮局》的一句对白开始

“今天是最后一班邮船了。”同一句话，可以拍林岚的近景，也可以拍她按住被风掀起的邮戳簿。工作台先把对白拆成一镜，作者再决定拍什么、说多久，以及这一镜是否定稿。

我把原先只有健康检查的 FastAPI 服务扩展成一个本地策划工具。打开[项目说明](https://github.com/c1519278237/OpenDramaFlow#readme)按步骤启动服务，选择“试用原创示例”，就能编辑这部三场、十四镜的短剧。

## 原稿与分镜分开保存

[拆分器](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/opendramaflow/planning.py)把以 `#` 开头的行当作场景标题，从“角色名：对白”收集人物，其他内容行默认作为画面动作。对白按每秒四字估算时长。这个规则可以在本机重复运行，遇到“时间：清晨”这样的说明也会误认角色，需要人工校订。

[编辑页](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/opendramaflow/static/studio.js)支持改名、复制镜头、调整顺序和切换审阅状态。改动一镜的时长，后续镜头的起始秒跟着更新。修改原文时可以保留人工调整过的分镜，也可以另建项目重新拆分。

## 怎样避免两次修改互相覆盖

[SQLite 存储层](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/opendramaflow/store.py)用项目编号和版本号共同限定更新。两个窗口打开同一版时，第一个窗口保存成功，第二个窗口再保存会收到 HTTP 409。数据库只保留当前文档，旧版冲突需要手工合并。

[自动化测试](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/tests/test_studio.py)覆盖重新打开数据库、无效输入、版本冲突和导出内容等场景。浏览器实测中，我为林岚补写动作，保存并刷新，再分别下载 TXT 和 CSV，确认两个文件都保留了这次修改。这条规则拆分路径保留在工作台里，离线也能使用。
