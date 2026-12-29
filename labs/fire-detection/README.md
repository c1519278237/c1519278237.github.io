# 天眼卫林 · 烟火检测实验室

公开模型替代实验。原项目为 YOLOv5，本目录没有原项目权重和训练数据。使用公开 YOLOv8n 检测单张照片，保留检出、疑似误检和漏检。与 [蔓延推演](../forest/) 独立运行，图像坐标不会转为地面起火点。仅用于学习图像检测，禁止用于预警、调度或安全决策。

## 两种运行方式

- 直接打开 [index.html](index.html) 或[静态网页](https://c1519278237.github.io/labs/fire-detection/)。查看四张图在 CPU 上的推理记录，筛选类别和最低分数，对照原图或导出 JSON。静态站不上传照片、不下载模型、不重复推理。
- 在本机准备 Python 及以下依赖，将[固定版本 ONNX 文件](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx/resolve/209a8de93ad707768a2ed86a90fe99593b562ab5/fire-smoke-yolov8n.onnx)存为仓库外的 `fire.onnx`。进入本目录运行以下命令，按实际文件位置替换模型路径。程序离线运行，加载前强制核对 SHA-256。

```sh
python -m pip install opencv-python-headless==5.0.0.93 Pillow==12.3.0 numpy==2.4.6
python reproduce.py --model /path/to/fire.onnx
python reproduce.py --model /path/to/fire.onnx --serve
```

首条 Python 脚本命令重新计算四张图片并覆盖 [results.js](results.js)。加 `--serve` 只启动本机推理服务。访问 http://127.0.0.1:8765/ ，通过右栏选择可信单张 JPEG 或 PNG（最多 8 MiB、1600 万像素）。浏览器将原图发往同机回环地址 `POST /api/detect`，只在内存中处理。可用 `--port` 更换端口。按 Ctrl+C 结束，无公网部署或多用户支持。自选照片导出的 JSON 包含图片哈希和检测位置，请按需保管。

## 检测与复核

[reproduce.py](reproduce.py) 按 EXIF 方向读取 RGB，等比缩放至 640 方框内，靠左上放置，右侧和下方用 114 补足。按 NCHW、float32、除以 255 输入 OpenCV DNN。输出 1 × 6 × 8400 含中心坐标、宽高、烟雾分数和火焰分数。每个候选保留最高分类且分数 ≥ 0.05，映射回原图并裁边，再按类执行 IoU 0.45 的非极大值抑制。结果包含图片和模型 SHA-256、原图尺寸、类别、分数与左上角 x、y、宽、高（像素）。页面以未四舍五入的分数筛选。不同 CPU 和运行库可能有微小浮点差异。

默认阈值 0.25。以下为有意选取的教学样例，没有独立标注或与模型训练集去重，不用于评估精确率、召回率和实战效果。

| 图片与出处 | 作者及授权（按来源页） | 模型输出与人工观察 |
| --- | --- | --- |
| [river.jpg · Deerfire high res](https://commons.wikimedia.org/wiki/File:Deerfire_high_res.jpg) | John McColgan，BLM / Alaska Fire Service，美国联邦政府作品，公有领域 | 3 个火焰框，最高 0.6456，其中 0.3728 的框位于河面反光处，疑似误检 |
| [plume.jpg · Forsyth Fire Smoke Plume](https://commons.wikimedia.org/wiki/File:Forsyth_Fire_Smoke_Plume.jpg) | Hurricane Wind and Fire，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 1 个烟雾框，0.2599，调至 0.27 后不显示 |
| [ridge.jpg · Mendocino](https://commons.wikimedia.org/wiki/File:Landscape_(20180807-Mendocino-CTJ-007).jpg) | Colby Jackson，BLM / Forest Service Photography，美国联邦政府作品，公有领域 | 摄影说明明确有山火烟雾，降至 0.05 仍无框，漏检 |
| [forest.jpg · Forest](https://commons.wikimedia.org/wiki/File:Forest_(a5d852da-1dd8-b71b-0b25-e382d7857ad0).jpg) | 美国国家公园管理局 NPS，美国联邦政府作品，公有领域 | 普通林地对照，无框 |

照片采用 Wikimedia Commons 提供的 1280 或 960 像素 JPEG 缩略图。检测框为页面单独绘制，未写入照片。

## 模型来源

[tanzfisch 的 ONNX 导出](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx/tree/209a8de93ad707768a2ed86a90fe99593b562ab5) 来自 [rabahdev/fire-smoke-yolov8n](https://huggingface.co/rabahdev/fire-smoke-yolov8n)，模型标注 [AGPL-3.0](https://huggingface.co/tanzfisch/fire-smoke-yolov8n-onnx/blob/main/LICENSE)。请遵守上游条款。本目录仅提供调用源码、公开照片和推理结果，未分发权重或训练数据。

ONNX SHA-256 为 `e0f424ebecedd80ba9be95e06d22a68015098762ceecade0eebfd3029a35f48c`。
