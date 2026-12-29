---
layout: project
key: ftof
title: FtoF · 多模态模拟面试
description: "求职者很难靠刷题发现项目经历与目标岗位的差距，线下辅导也难以反复参加。FtoF 按岗位组织模拟面试，根据回答继续追问，并分别反馈回答内容和表达表现。"
problem: "求职者刷完题仍不清楚自己的项目经历是否符合岗位要求。线下辅导成本高，通用题库又缺乏临场追问和口头表达反馈。"
solution: "我把目标岗位、简历和问答历史接入多轮面试，按轮保存记录供复盘。视频模式用数字面试官进行语音问答，回答内容和面部动作分开评估，跟踪不足时只评内容。"
outcome: "本机文字面试中，候选人提到混合检索后，模型依次追问排序融合参数的设置和验证方法。三题结束后逐题给出建议。"
role: 项目负责人 · 多轮面试、数字人与视觉分析
group: AI 应用
stack: ["Java 21", "Spring Boot 4", "Spring AI", "Node.js", "Qwen2.5-7B-Instruct", "React 18", "TypeScript", "WebSocket", "Qwen3 ASR / TTS", "Three.js", "MediaPipe", "PostgreSQL / pgvector", "Redis Streams", "MinIO", "Docker Compose"]
flow: [配置轮次, 语音问答, 汇总面部动作, 生成反馈]
repo: https://github.com/c1519278237/FtoF
post: /posts/interview-feedback/
order: 3
---

## 用三题看模型如何接续回答

[本机文字练习](https://github.com/c1519278237/FtoF/blob/main/frontend/local/interview.mjs)从四种岗位中选择一套技能材料。每次提交携带当前问答记录。模型先了解项目，再沿候选人的回答追问，三题后返回逐题建议。录屏中的图书检索项目和标注数据是练习情境。

我用 Qwen2.5-7B-Instruct 实测了四次请求，并运行了 6 项本机模式测试和 3 项原有前端测试。文字模式可以单独演示。下面的语音链路仍由 Java 服务处理，依赖语音识别与合成配置。

## 项目分工

我担任 FtoF 项目负责人。这个求职练习平台的功能包括简历分析、知识库问答、模拟面试和历史报告。我负责的部分集中在视频面试页及其后端接口。候选人需要知道现在是哪一轮、面试官是否还在说话，以及练习结束后哪些表现值得回看。

我分两次接入这些能力。先让[多轮面试与 VRM 数字面试官](https://github.com/c1519278237/FtoF/commit/276c4fc811c55dc323b200b55f3c9bf043e31bc8)共用语音会话，再把[浏览器端面部动作分析](https://github.com/c1519278237/FtoF/commit/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882)接到已有的实时评审和报告里。

## 从技术面切到项目面

假设候选人刚解释完向量检索，接着要介绍自己做过的搜索系统。这时有三件事要同步。

**把回答记到正确的轮次。** 创建会话时，后端按配置启用初筛、技术、项目和终面中的若干轮。[阶段切换](https://github.com/c1519278237/FtoF/blob/276c4fc811c55dc323b200b55f3c9bf043e31bc8/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewService.java#L245-L303)时更新会话和缓存，再激活计划中对应的轮次。消息保存时带上轮次代码，回看记录时可以区分技术题和项目追问。

**让人物跟着问题开口。** 候选人的声音经 WebSocket 发往后端。识别、生成和合成完成后，浏览器播放面试官的语音。[渲染组件](https://github.com/c1519278237/FtoF/blob/276c4fc811c55dc323b200b55f3c9bf043e31bc8/frontend/src/components/DigitalInterviewerVRM.tsx#L131-L146)读取音频波形，计算均方根振幅，再映射到 VRM 的张嘴幅度。声音越强，嘴张得越大。这个办法能跟随停顿，无法区分具体音素的口型。

**让视觉反馈独立更新。** [跟踪组件](https://github.com/c1519278237/FtoF/blob/main/frontend/src/components/FacialExpressionTracker.tsx)每次推理至少间隔 160 毫秒，每五秒发布一次累计摘要，记录跟踪比例、嘴部和头部动作。常规上传间隔至少七秒。如果网络响应慢，[队列](https://github.com/c1519278237/FtoF/blob/main/frontend/src/utils/summaryQueue.ts)只保留一个在途请求和一份最新快照。

## 暂停面试，为什么不能先断开连接？

服务端会自动结束失去连接的进行中会话。如果浏览器先关闭 WebSocket，暂停请求到达时，面试可能已经结束。

[视频面试页](https://github.com/c1519278237/FtoF/blob/main/frontend/src/pages/VideoInterviewPage.tsx)现在先读取末次快照、停止采集、等待前序请求，再保存这份摘要。失败时可以重试，也可以明确跳过末次摘要。服务器确认暂停或结束后，页面才断开连接并跳转。浏览器接口测试分别让两种操作第一次返回失败，均保留重试入口，第二次成功后才跳转。强制关闭标签页仍可能丢失末次数据。

## 19 个有效样本与 20 个的差别

[评分单测](https://github.com/c1519278237/FtoF/blob/main/app/src/test/java/interview/guide/modules/voiceinterview/service/VoiceExpressionMetricsServiceTest.java)覆盖 19 与 20 个有效样本的边界。达到 20 个还需要至少 5 秒采样，且上报跟踪率与按计数计算的跟踪率均不低于 35%。不达标时保留内容分。面部动作反馈用于回顾表达习惯，不能据此推断心理状态。

在隔离环境中运行了 40 项 Java 用例和 3 项前端队列测试。评估派发使用测试替身，浏览器用模拟接口验证收尾时序，未调用云端语音服务。

技术依据　[前端依赖](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/frontend/package.json) · [后端构建](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/build.gradle) · [语音评估任务](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/listener/VoiceEvaluateStreamConsumer.java)
