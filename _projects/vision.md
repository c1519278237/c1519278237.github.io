---
layout: project
key: vision
title: 猪群视频检测与轨迹绘制
description: 用 Vue 和 Flask 串联视频上传、目标检测和本地回放，另用独立脚本将逐帧检测框中心连成猪群运动轨迹。
role: 检测应用集成与轨迹脚本
group: 计算机视觉
stack: ["Vue 3", "Element Plus", "Python", "Flask", "YOLOv5", "OpenCV", "中心点关联"]
flow: ["上传视频", "校验格式", "目标检测", "本地回放"]
repo: https://github.com/c1519278237/yolov5
order: 3
---

## 我做的工作

查看猪群活动时，单帧检测框能标出猪的位置，但很难看出它刚才往哪走。我基于 [Ultralytics YOLOv5](https://github.com/ultralytics/yolov5) 搭建了图片和视频检测界面，又写了独立的轨迹脚本，尝试把连续几帧的位置变化画回原视频。

## 从上传到回放

[Vue 页面](https://github.com/c1519278237/yolov5_frontend/blob/master/src/App.vue)把选中的文件放入 FormData。[Flask 接口](https://github.com/c1519278237/yolov5/blob/master/web/app.py)在 `/upload` 检查文件名和扩展名，再调用[检测入口](https://github.com/c1519278237/yolov5/blob/master/detect.py)处理文件。服务端返回结果文件路径。对于 MP4，服务端还会在运行检测程序的电脑上打开播放器。

## 轨迹如何绘制

上传接口不会自动生成轨迹。[独立脚本](https://github.com/c1519278237/yolov5/blob/master/thetest.py)读取逐帧标签，用首帧检测框的中心初始化路径，再根据位置距离尝试关联后续帧。绘制时，脚本按画面宽高还原像素坐标，每条路径最多回看 15 段，只画长度小于 20 像素的线段。

## 120 帧离线回放

我从公开脚本中保留原始 PositionTest 类，给它输入三组模拟的逐帧检测框。120 帧的中心坐标逐点核对通过，绿色轨迹由原脚本绘制。输入中的序号用于区分测试样本。画面没有经过 YOLO 推理，不能据此推断实拍准确率。

## 实拍视频还要验证什么

用一段包含两头猪交叉经过的短视频，先对照原片检查检测框，再逐帧查看轨迹输出。重点检查交叉前后是否连到了另一头猪。绘制时过滤长线段仍可能保留短距离误连，遮挡后的个体身份连续性还需单独评估。
