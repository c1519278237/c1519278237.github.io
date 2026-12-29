---
layout: project
key: ftof
title: FtoF · 多模态模拟面试
description: 为求职者提供多轮口语面试练习。我担任项目负责人，接入轮次管理、数字面试官和浏览器端面部动作分析，让反馈能区分回答内容与表达表现。
role: 项目负责人 · 多轮面试、数字人与视觉分析
group: AI 应用
stack: ["Java 21", "Spring Boot 4", "Spring AI", "React 18", "TypeScript", "WebSocket", "Qwen3 ASR / TTS", "Three.js", "MediaPipe", "PostgreSQL / pgvector", "Redis Streams", "MinIO", "Docker Compose"]
flow: [配置轮次, 语音问答, 汇总面部动作, 生成反馈]
repo: https://github.com/c1519278237/FtoF
post: /posts/interview-feedback/
order: 3
---

## 项目分工

我担任 FtoF 项目负责人。这个求职练习平台的功能包括简历分析、知识库问答、模拟面试和历史报告。我负责的部分集中在视频面试页及其后端接口。候选人需要知道现在是哪一轮、面试官是否还在说话，以及练习结束后哪些表现值得回看。

我分两次接入这些能力。先让[多轮面试与 VRM 数字面试官](https://github.com/c1519278237/FtoF/commit/276c4fc811c55dc323b200b55f3c9bf043e31bc8)共用语音会话，再把[浏览器端面部动作分析](https://github.com/c1519278237/FtoF/commit/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882)接到已有的实时评审和报告里。

## 从技术面切到项目面

假设候选人刚解释完向量检索，接着要介绍自己做过的搜索系统。这时有三件事要同步。

**把回答记到正确的轮次。** 创建会话时，后端按配置启用初筛、技术、项目和终面中的若干轮。[阶段切换](https://github.com/c1519278237/FtoF/blob/276c4fc811c55dc323b200b55f3c9bf043e31bc8/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewService.java#L245-L303)时更新会话和缓存，再激活计划中对应的轮次。消息保存时带上轮次代码，回看记录时可以区分技术题和项目追问。

**让人物跟着问题开口。** 候选人的声音经 WebSocket 发往后端。识别、生成和合成完成后，浏览器播放面试官的语音。[渲染组件](https://github.com/c1519278237/FtoF/blob/276c4fc811c55dc323b200b55f3c9bf043e31bc8/frontend/src/components/DigitalInterviewerVRM.tsx#L131-L146)读取音频波形，计算均方根振幅，再映射到 VRM 的张嘴幅度。声音越强，嘴张得越大。这个办法能跟随停顿，无法区分具体音素的口型。

**让视觉反馈独立更新。** [跟踪组件](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/frontend/src/components/FacialExpressionTracker.tsx#L318-L355)把推理间隔限制在至少 160 毫秒，每五秒发布一次累计摘要，记录跟踪比例、嘴部和头部动作等。页面对[常规上传](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/frontend/src/pages/VideoInterviewPage.tsx#L99-L136)另设七秒间隔，并让相邻请求按顺序执行，避免旧摘要晚到覆盖新结果。

## 测试边界与不足

我会优先测两个边界。第一，固定回答和跟踪时长，让有效样本从 19 个增加到 20 个，观察[视觉评分](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceExpressionMetricsService.java#L65-L108)是否只在时长和跟踪比例也达标时参与加权。面部动作只能用来回看表达习惯，无法据此判断求职者是否紧张。

第二，在上传途中[结束面试](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/frontend/src/pages/VideoInterviewPage.tsx#L678-L710)。页面会等最后一次摘要请求结束，但失败时只记警告。下一步应模拟网络中断，对照报告中的样本数，并让候选人看见视觉数据是否保存完整。

技术依据　[前端依赖](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/frontend/package.json) · [后端构建](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/build.gradle) · [语音评估任务](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/listener/VoiceEvaluateStreamConsumer.java)
