---
layout: project
key: alove
title: 归音 · 家庭 AI 助手
description: "异地子女想知道长辈需要什么帮助，长辈又希望保留私人谈话。归音将需求转达与对话摘要分开授权，家人可以跟进具体待办，也能按授权查询家庭资料。"
problem: "长辈怕打扰子女，电话里常说“一切都好”，买药、复诊等需求容易被遗漏。怎样让异地子女及时帮忙，又让长辈自己决定分享哪些信息？"
solution: "我把需求转达和对话摘要拆成两项授权。长辈可只分享一件待办，子女接手后标记完成。家庭问答也先校验权限，再用向量和关键词检索资料。"
outcome: "接口测试中，模拟长辈提出买菜需求，子女接手并标记完成，七天摘要显示 1 项已完成、0 项待处理。子女尝试代替长辈授权时，系统拒绝了请求。"
role: 全栈开发
group: AI 应用
stack: ["pywebview", "WebView2", "JavaScript", "Flutter", "Riverpod", "Dio", "Python 3.12+", "FastAPI", "Qwen2.5-7B-Instruct", "PyTorch", "Transformers", "DeepSeek", "混合检索 RAG", "SQLAlchemy 2", "SQLite / PostgreSQL", "asyncio", "Docker Compose"]
flow: [家人上传资料, 分块建立索引, 按授权检索, 回看原文]
repo: https://github.com/c1519278237/Alove
post: /posts/guiyin-portal/
order: 1
---

## 只请家人帮忙买菜，需要分享整段对话吗

长辈可以只把一件事交给子女。比如，长辈希望周六有人帮忙买菜，子女收到待办后可以接手，再标记完成。家人要查看近期的对话摘要，长辈还需另行授权。

我在[关怀服务](https://github.com/c1519278237/Alove/blob/main/services/api/app/routers/care.py)里分别检查这两类权限。服务端确认双方仍在同一家庭，并核对授权人、接收人和授权有效期。[接口测试](https://github.com/c1519278237/Alove/blob/main/services/api/tests/test_core_flow.py)覆盖了买菜待办的创建、接手和完成，也验证了子女尝试代替长辈授权时，服务会返回 HTTP 403。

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
