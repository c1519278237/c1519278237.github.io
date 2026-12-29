---
layout: project
key: vision
title: 猪群视频检测与轨迹绘制
description: 我把视频上传、检测框关联和轨迹回放接到同一张网页。可以调用本机 YOLOv5，也可以用已有标签反复检查轨迹。
role: 检测应用集成与轨迹回放
group: 计算机视觉
stack: ["Vue 3", "Element Plus", "Python", "Flask", "YOLOv5", "OpenCV DNN", "ONNX", "FFmpeg", "中心点关联"]
flow: ["上传视频", "检测或导入标签", "逐帧关联", "回放与下载"]
repo: https://github.com/c1519278237/yolov5
order: 6
---

## 检测框和轨迹为什么要分开保存

看一帧画面能知道猪在哪儿。想知道它刚才从哪边走来，还要判断相邻两帧里的框是否对应同一头猪。早期我用[独立脚本](https://github.com/c1519278237/yolov5/blob/master/thetest.py)连线，遇到标签缺号就可能提前结束。现在上传一次视频，就能在浏览器里看轨迹，还可以把逐帧检测框另存为 ZIP。改动连线规则后，重新导入同一份标签，就能单独检查轨迹变化。

## 从一个视频到两份可下载结果

[Vue 页面](https://github.com/c1519278237/yolov5_frontend/blob/master/src/App.vue)先检查本机有没有配置 ONNX 模型。配置后，[OpenCV DNN](https://github.com/c1519278237/yolov5/blob/master/web/detector.py)可逐帧运行 YOLOv5，过滤低置信度和同类别的重复框。手头已有标签时，用户也可以选一组 TXT 或一个 ZIP，直接进入[同一条合成流程](https://github.com/c1519278237/yolov5/blob/master/web/pipeline.py)。

[Flask 服务](https://github.com/c1519278237/yolov5/blob/master/web/app.py)返回帧数、检测框数、轨迹数和结果地址。网页可以拖动回放，下载带轨迹的无声 MP4 和逐帧标签。标签只存检测框，轨迹编号画在视频上。删除任务会清理服务端的结果文件，原始素材仍留在用户电脑上。

## 漏掉一帧，下一帧该怎么接

[轨迹关联模块](https://github.com/c1519278237/yolov5/blob/master/web/tracking.py)只在同类别中比较框中心的距离。候选按距离从小到大分配，同一帧里每条轨迹和每个框最多用一次。距离超出门限的框会获得新编号。

假设第 30 帧有框，第 31 帧没有标签，第 32 帧又出现了一个相近的框。程序会保留第 31 帧，在第 32 帧尝试沿用原编号，同时清空旧尾迹，避免画出一段没有观测依据的连线。连续漏掉两帧仍可尝试重接，超过两帧就重新编号。

## 这段实录验证了什么

实录用[示例生成器](https://github.com/c1519278237/yolov5/blob/master/web/example.py)绘制三个移动矩形，6 秒共 120 帧。网页导入 360 个框，合成 3 条轨迹。浏览器测试覆盖播放、两种下载、窄屏刷新、删除后无法访问和错误标签提示。[后端测试](https://github.com/c1519278237/yolov5/blob/master/web/test_playback.py)还用固定输出的测试网络检查了 ONNX 处理流程。

这些数字验证的是程序如何处理给定输入。实拍中两头猪交叉时，距离最近的框可能属于另一头猪。要衡量识别与跟踪质量，还需要匹配猪群的权重、带标注的实拍片段和遮挡前后的身份核对。

[运行说明](https://github.com/c1519278237/yolov5/blob/master/web/README.md) · [Vue 客户端](https://github.com/c1519278237/yolov5_frontend) · [上游 Ultralytics YOLOv5](https://github.com/ultralytics/yolov5)
