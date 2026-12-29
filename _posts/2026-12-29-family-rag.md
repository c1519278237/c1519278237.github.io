---
layout: post
title: 归音的家庭 RAG，哪些资料能参与排序？
description: 从一条家庭日程出发，拆解资料可见性、授权失效、混合检索和整文回退的测试边界。
category: AI 工程
date: 2026-12-29 20:10:00 +0800
---

“女儿什么时候打电话？”归音的测试里，女儿上传了一份《家庭日程》，写着每周日晚上八点给妈妈打电话。妈妈授权后，助手能搜到这份日程。沿着这条用例往下追，我更关心另一个问题。假如妈妈撤回授权，搜索词和原文依然高度匹配，这份日程还能排第一吗？

## 先决定哪些资料能打分

[对话服务](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/orchestrator.py#L117-L143)用会话所属家庭、会话所有者和本轮问题检索，再把证据放进系统消息。资料一旦进入这条消息，模型就能读到原文片段。可见性检查必须发生在这之前。

[检索入口](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L70-L115)先校验家庭成员身份，只取本家庭处于活跃状态的文档。文档所有者能看到自己的资料。其他人能否看到，取决于共享范围和角色。例如，仅子女可见的文档也允许管理员读取。

长辈读取别人上传的资料还要过[授权检查](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L39-L67)。即使文档标了全家共享，也要找到这位长辈在当前家庭给出的 `family_knowledge` 授权。授权可以不限定对象，也可以指定上传者。已撤销或已到期的记录都不算数。如果没有其他有效授权，这份日程连候选集都进不了。

## 混合检索怎么算

[分块打分](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L116-L136)同时看向量相似度和[查询词覆盖率](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L24-L36)。以“周日电话”为例，中文相邻双字组成“周日”“日电”“电话”。假设片段写着“周日晚上打电话”，命中两组，覆盖率为 2/3。若余弦相似度为 0.6，综合分约为 `0.65 × 0.6 + 0.35 × 2/3 = 0.6233`。

[个人记忆](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L155-L175)也参与排序，只取当前家庭里本人已确认且未删除的记录。各类证据合并后按分数降序排列，默认取前四条。

{% include rag.html %}

## 一条正向测试容易漏掉什么

[现有用例](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/tests/test_rag_voice_calls.py#L5-L31)检查了上传成功、首条标题和正分。即使分块没有生效，[整文回退](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L137-L152)也可能让这些断言通过。尤其当所有分块都停用、父文档仍然活跃时，检索会重新读取整篇正文。

我又在[历史资料回看测试](https://github.com/c1519278237/Alove/blob/main/services/api/tests/test_message_evidence.py)中检查了撤回授权的情形。原消息检索到四条资料，后来一条改写、一条删除，重新打开只剩两条。撤回授权后，原消息的可查看资料减为零。这个检查验证了回看权限，已经发出的回答文字仍然存在。

检索阶段还有一个值得单测的边界。分块有效时先断言来源类型为 `knowledge_chunk`，再停用全部分块，单独验证整文回退。如果产品需要撤下整份资料，就应同时停用父文档。

[我的归音项目提交 · 704683e](https://github.com/c1519278237/Alove/commit/704683edce1ee7155d919b710462bbfadab546c4)
