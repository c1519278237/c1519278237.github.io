---
layout: project
key: alove
title: 归音 · 家庭 AI 助手
description: "聚餐时间和接送安排散落在多条家庭消息里，长辈要反复翻找才能确认谁来接、几点到。归音把家人上传的日程集中到知识库，长辈可以直接提问，再打开回答下的原文核对。"
problem: "长辈想确认谁来接、几点到，要翻找家人分几次发来的安排。日程一旦改动，旧回答还可能指向已经变更的原文。"
solution: "手机、桌面和网页共用家庭知识库。我先按授权筛选资料，再用关键词和向量检索日程。回看对话时，服务端复核权限和原文。"
outcome: "本机模型从虚构日程中答对了聚餐时间、接送人和接送时间。撤销共享后，原回答保留，已撤权的资料无法再打开。"
role: 全栈开发
group: AI 应用
stack: ["pywebview", "WebView2", "JavaScript", "Flutter", "Riverpod", "Dio", "Python 3.12+", "FastAPI", "Qwen2.5-7B-Instruct", "PyTorch", "Transformers", "DeepSeek", "混合检索 RAG", "SQLAlchemy 2", "SQLite / PostgreSQL", "asyncio", "Docker Compose"]
flow: [家人上传资料, 分块建立索引, 按授权检索, 回看原文]
repo: https://github.com/c1519278237/Alove
post: /posts/guiyin-portal/
order: 1
---

## 桌面和网页如何共用一次对话

两个入口在启动时检查本机服务状态和版本，再决定是否启动 Uvicorn。pywebview 窗口和浏览器访问同一套页面，各自登录，用账号标识查找历史对话。我把 SQLite 和媒体目录的路径固定到项目根目录，避免从另一个快捷方式启动时读到新建的空数据库。

[双入口实现与测试记录](/posts/guiyin-portal/) · [桌面与网页源码](https://github.com/c1519278237/Alove/commit/446d3a5b417378e9c97ba7660fe668fafbafad77) · [家庭知识库检索复盘](/posts/family-rag/)

## 移动端与家庭知识库

子女在异地，家里的事情常散落在几段聊天、一张便签和一份日程里。归音希望长辈能直接开口问，听完回答还能看到助手参考了哪些资料。项目处于 MVP 技术验证阶段，尚未开展家庭试点。

我负责归音的 Flutter 客户端和 FastAPI 后端开发。在[这次提交](https://github.com/c1519278237/Alove/commit/704683edce1ee7155d919b710462bbfadab546c4)中把文件上传、检索和手机端对话串起来，也接入了声线授权、设备朗读和快捷呼叫。长辈需要找家人确认时，可以从应用发起电话。

## 长辈拍下一张取件单，问“谁来帮我拿？”

假设女儿已上传一份家庭安排，里面写着周三由她代取快递。这里有两份输入。照片提供取件单上的信息，谁答应代取则要查家庭安排。

**入库时保留上下文。** [文件处理接口](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/routers/knowledge.py#L29-L117)默认每段最多取 700 个字符，优先在后半段找到句末标点或换行，下一段向前重叠 100 个字符。这样，“周三有快递”和下一句“我下班去拿”有机会出现在同一片段里。生成向量时还会拼上标题。

**提问时分开处理照片和文字。** 手机先上传图片，再把媒体编号和问题交给会话接口。[对话服务](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/orchestrator.py#L104-L149)先做输入安全检查，通过后用文字检索。只有共享范围允许、长辈授权有效的他人资料才能参与[向量与词项打分](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/ai/retrieval.py#L70-L136)。图片在生成回答时才交给视觉模型。

这也暴露了一个具体问题。“谁来帮我拿”省略了“快递”，检索时又看不到照片，可能漏掉日程。我的下一步是对比这句问法和“周三谁帮我拿快递”，记录目标片段在两次检索中的排名。

## 第四条资料也能打开吗

一次提问默认最多检索四条资料。早期手机只显示前三个标题，如果关于“女儿代取”的安排排在第四，长辈就没法核对。我给[手机对话](https://github.com/c1519278237/Alove/blob/main/apps/mobile/lib/features/conversation/evidence_sheet.dart)和[网页、桌面窗口](https://github.com/c1519278237/Alove/blob/main/apps/portal/app.js)加了「查看检索资料」。同一账号在网页里打开最近的历史对话，也能回看手机上已结束的会话。

如果女儿改了安排，今天的文字不该出现在昨天的回答下面。我让[会话服务](https://github.com/c1519278237/Alove/blob/main/services/api/app/routers/conversations.py)只保存资料类型、编号和校验值。每次点开，服务都要[重新检查](https://github.com/c1519278237/Alove/blob/main/services/api/app/ai/retrieval.py)家庭关系、资料可见范围、授权和原片段。内容变了、授权撤回了或个人记忆过期了，这一条就不再显示。已经发送的回答仍然保留。

## 如何验证

[回归测试](https://github.com/c1519278237/Alove/blob/main/services/api/tests/test_message_evidence.py)先让长辈检索到四条资料，结束对话后重新打开，再修改一条、删除一条，确认只剩原来的后两条。撤销授权后，能查看的条目降为零。同一家庭的另一位成员也不能用消息编号读取这份记录。

本机模式接入后，25 项后端测试和 4 项 Flutter 测试通过。另用[本机文字模型](https://github.com/c1519278237/Alove/blob/main/docs/LOCAL_MODEL.md)检查一份虚构日程，模型答对了聚餐时间、接送人和接送时间。检索记录说明系统当时取回了哪些资料。要判断回答有没有忠实复述原文，还需单独对照核验。旧版消息没有保存引用，升级后也不会用新资料补写来源。

技术依据　[客户端依赖](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/apps/mobile/pubspec.yaml) · [后端依赖](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/pyproject.toml) · [周报调度](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/jobs.py)
