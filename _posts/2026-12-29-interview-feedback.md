---
layout: post
title: 多轮面试里，评审超时怎么算分？
description: 拆解 FtoF 的并行评审、部分失败、历史评分快照与视觉信号门槛。
category: AI 工程
date: 2026-12-29 20:09:00 +0800
---

假设一次模拟面试刚结束第三轮，三位评审中，两位给了 80 分和 60 分，另一位超时。把空缺填成零，简单平均只有 47 分。候选人明明回答了问题，却要为一次请求超时承担分数损失。复盘 FtoF 的实时反馈时，我把这条链路拆成三个问题。

## 本轮有足够的回答吗？

[实时评估入口](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L119-L158)按顺序读取消息，只统计已有候选人回答的轮次。轮数没达到配置下限，方法直接返回空值。达到下限后，服务截取最近若干轮，整理成一份各评审共用的对话文本，附上岗位技能参考和视觉表达摘要。

各评审异步执行，每次刷新用一个信号量限制并发数。[任务内部](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L216-L301)先申请许可，再调用评审。超时设置在整个异步任务上，所以排队也会消耗时间预算。若一位评审在队列里等了很久，看到超时日志就断定模型响应慢，很容易找错原因。

## 谁的分数进了分母？

服务只收集[拿到评分快照的结果](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L160-L173)。部分评审超时或报错时，[评审明细](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L397-L445)仍保留对应条目，分数和置信度留空。成功评审的分数按置信度[加权并取整](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L814-L828)。

回到开头的例子，假设两位成功评审的置信度分别为 90 和 60，内容分就是 `(80 × 90 + 60 × 60) ÷ (90 + 60) = 72`。超时的评审没有进入分母。这里的置信度是评审给出的权重，不能直接读成评分正确的概率。

如果全部失败，服务会生成[待更新结果](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceInterviewLiveEvaluationService.java#L464-L532)。有稳定历史快照时沿用上次总分和维度分，否则总分留空。返回值里的轮数已经更新，分数却可能来自上一轮。我会给快照补一个“评分截至第几轮”字段，让前端直接展示分数的来源。

## 视觉信号够用吗？

[视觉指标服务](https://github.com/c1519278237/FtoF/blob/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882/app/src/main/java/interview/guide/modules/voiceinterview/service/VoiceExpressionMetricsService.java#L65-L108)要求有效跟踪样本至少 20 个、跟踪比例至少 35%、时长至少 5 秒，三项同时满足才可用。即使跟踪了 10 秒，只采到 19 个有效样本，最终加权时仍保留内容分。

启用视觉分析且样本达标时，视觉分在最终公式中的权重上限为 20%。还有一条容易忽略的路径。视觉摘要也会进入评审提示词，可能提前影响内容分。要验证这两条路径各自的影响，我会固定同一段回答，分别开关提示词里的摘要和最终加权，比较四种组合的结果。

我的相关提交包括[多轮面试与数字面试官](https://github.com/c1519278237/FtoF/commit/276c4fc811c55dc323b200b55f3c9bf043e31bc8)和[实时视觉表达分析](https://github.com/c1519278237/FtoF/commit/4620c24c6ed352a2fe8a8e8c234b4bb1b0689882)。
