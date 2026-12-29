---
layout: project
key: vision
title: 猪群视频检测与轨迹绘制
description: "猪群互相遮挡后，轨迹可能中断，也可能连到另一头猪。为区分漏检和误连，我把检测框与轨迹分开保存，支持逐帧回放，并能复用同一份标签检查不同的关联规则。"
problem: "两头猪交叉后，轨迹可能断掉或连错。只看最后的视频，很难区分是检测器漏掉了目标，还是关联算法连错了对象。"
solution: "我把逐帧检测与跨帧关联拆开。用户可以下载检测框，回放轨迹，也能复用同一份标签重新连线，单独检查关联规则。"
outcome: "用 326 帧实拍画面训练检测器。同栏舍后续画面的检测召回率为 83.35%，换到另一栏舍为 54.94%。这组指标只衡量检测框。"
role: 模型训练与前后端集成
post: /posts/pigtrack-transfer/
group: 计算机视觉
stack: ["Vue 3", "Element Plus", "Python", "Flask", "PyTorch", "CNN", "YOLOv5 兼容输出", "OpenCV DNN", "ONNX", "FFmpeg", "中心点关联"]
flow: ["上传视频", "检测或导入标签", "逐帧关联", "回放与下载"]
repo: https://github.com/c1519278237/yolov5
order: 4
---

## 检测框和轨迹为什么要分开保存

看一帧画面能知道猪在哪儿。想知道它刚才从哪边走来，还要判断相邻两帧里的框是否对应同一头猪。早期我用[独立脚本](https://github.com/c1519278237/yolov5/blob/master/thetest.py)连线，遇到标签缺号就可能提前结束。现在上传一次视频，就能在浏览器里看轨迹，还可以把逐帧检测框另存为 ZIP。改动连线规则后，重新导入同一份标签，就能单独检查轨迹变化。

## 从一个视频到两份可下载结果

[Vue 页面](https://github.com/c1519278237/yolov5_frontend/blob/master/src/App.vue)先检查本机有没有配置 ONNX 模型。配置后，[OpenCV DNN](https://github.com/c1519278237/yolov5/blob/master/web/detector.py)可逐帧运行自训 ONNX 检测器，过滤低置信度和同类别的重复框。手头已有标签时，用户也可以选一组 TXT 或一个 ZIP，直接进入[同一条合成流程](https://github.com/c1519278237/yolov5/blob/master/web/pipeline.py)。

[Flask 服务](https://github.com/c1519278237/yolov5/blob/master/web/app.py)返回帧数、检测框数、轨迹数和结果地址。网页可以拖动回放，下载带轨迹的无声 MP4 和逐帧标签。标签只存检测框，轨迹编号画在视频上。删除任务会清理服务端的结果文件，原始素材仍留在用户电脑上。

## 漏掉一帧，下一帧该怎么接

[轨迹关联模块](https://github.com/c1519278237/yolov5/blob/master/web/tracking.py)只在同类别中比较框中心的距离。候选按距离从小到大分配，同一帧里每条轨迹和每个框最多用一次。距离超出门限的框会获得新编号。

假设第 30 帧有框，第 31 帧没有标签，第 32 帧又出现了一个相近的框。程序会保留第 31 帧，在第 32 帧尝试沿用原编号，同时清空旧尾迹，避免画出一段没有观测依据的连线。连续漏掉两帧仍可尝试重接，超过两帧就重新编号。

## 怎么判断一次漏检发生在哪里

我在同一工作台保留两种输入。上传实拍视频可以看整条链路，导入已知框可以单独测试轨迹模块。用三个模拟矩形测试，120 帧、360 个框连接为三条轨迹。换成实拍片段后，要先把[导出标签和人工标注逐帧匹配](/posts/pigtrack-transfer/)，再分析断开的编号。

这次训练没有使用原项目的旧权重。自训模型与 YOLOv5 的输出格式兼容，结构独立。同一栏舍后续画面的召回率为 83.35%，另一栏舍为 54.94%。这是固定阈值下的检测表现。相邻两头猪交叉时，即使框都找对，最近中心点也可能连错身份。

[运行说明](https://github.com/c1519278237/yolov5/blob/master/web/README.md) · [训练与评测](https://github.com/c1519278237/yolov5/blob/master/web/pig/README.md) · [Vue 客户端](https://github.com/c1519278237/yolov5_frontend)
