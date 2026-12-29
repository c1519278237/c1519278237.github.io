---
layout: project
key: alove
title: 归音 · 家庭 AI 助手
description: 我为异地家庭开发了带授权校验的知识问答和语音交互。桌面窗口与浏览器共用一个本机服务，手机端可上传资料、拍图提问和收听回答。
role: 全栈开发
group: AI 应用
stack: ["pywebview", "WebView2", "JavaScript", "Flutter", "Riverpod", "Dio", "Python 3.12+", "FastAPI", "DeepSeek", "混合检索 RAG", "SQLAlchemy 2", "SQLite / PostgreSQL", "asyncio", "Docker Compose"]
flow: [家人上传资料, 分块建立索引, 按授权检索, 回答并朗读]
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

## 测试与可追溯性

[接口测试](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/tests/test_rag_voice_calls.py#L5-L115)覆盖日程上传与搜索、表达样本授权和声线服务回退。搜索用例检查首条标题与分数，回答是否忠于原文还需要单独验证。

服务默认最多取四条证据，[手机端](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/apps/mobile/lib/features/conversation/conversation_screen.dart#L370-L381)显示总数和前三个标题。如果支撑“女儿代取”的恰好是第四条，长辈就看不到它。我会优先补上全部来源的展开入口和原文片段，方便逐条核对。

技术依据　[客户端依赖](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/apps/mobile/pubspec.yaml) · [后端依赖](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/pyproject.toml) · [周报调度](https://github.com/c1519278237/Alove/blob/704683edce1ee7155d919b710462bbfadab546c4/services/api/app/jobs.py)
