---
layout: project
key: drama
title: OpenDramaFlow 早期后端
description: 为 AI 短剧工作流搭建最小 FastAPI 服务，用健康检查和自动化测试验证请求路由、响应状态与 JSON 内容。
role: 后端原型与接口测试
group: 原型
stack: ["Python 3.12+", "FastAPI", "Uvicorn", "TestClient", "pytest 9", "Ruff"]
flow: ["发起请求", "匹配路由", "返回状态", "校验响应"]
repo: https://github.com/c1519278237/OpenDramaFlow
order: 8
---

## 我做的工作

OpenDramaFlow 的长期目标是支持 AI 短剧制作。我从最小后端开始，配置 Python 项目、实现健康检查，并为第一个接口写了自动化测试。

## 请求如何处理

[应用入口](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/opendramaflow/main.py)创建 FastAPI 实例，将 `GET /health` 绑定到异步函数。函数直接返回 `{"status": "ok"}`。这个响应能说明应用可以接收请求，但没有检查数据库或模型服务。

## 如何验证

[接口测试](https://github.com/c1519278237/OpenDramaFlow/blob/main/backend/tests/test_health.py)使用 TestClient 向应用发送请求，分别断言 HTTP 状态码为 200、解析后的 JSON 与预期完全一致。这样，即使接口仍返回 200，字段名发生变化也会触发测试失败。

[进度记录](https://github.com/c1519278237/OpenDramaFlow/blob/main/PROJECT_STATUS.md)列出的下一步是用内存存储实现项目创建与查询。当前原型尚未接入剧本生成或视频制作。
