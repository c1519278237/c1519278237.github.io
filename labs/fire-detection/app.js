"use strict";
const el = id => document.getElementById(id);
const scenes = {
  river: ["河岸火场", "Deerfire_high_res.jpg", "得分 0.3728 的框落在河面反光处，疑似误检。把阈值从 0.25 调到 0.40，三个框中只剩最高分的一处。"],
  plume: ["林区烟柱", "Forsyth_Fire_Smoke_Plume.jpg", "这处烟柱得分约 0.260。把阈值提高到 0.27，烟雾框就会消失。"],
  ridge: ["黄昏山脊", "Landscape_(20180807-Mendocino-CTJ-007).jpg", "漏检样例。摄影说明记录了山火烟雾，但模型在 0.05 的保留阈值下也没有检出。"],
  forest: ["林地对照", "Forest_(a5d852da-1dd8-b71b-0b25-e382d7857ad0).jpg", "对照照片未见明显烟火。单张照片没有检测框，无法据此判断整片林地是否安全。"]
};
const colors = {fire: "#ffbc49", smoke: "#71f3ec"};
const names = {fire: "火焰", smoke: "烟雾"};
let scene, record, visible, overlay = true, objectUrl, generation = 0;
for (const [key, [title]] of Object.entries(scenes)) {
  const button = document.createElement("button");
  button.dataset.key = key;
  const image = new Image();
  image.alt = "";
  image.src = key + ".jpg";
  button.append(image, title);
  button.onclick = () => select(key, evidence.samples[key], image.src);
  el("gallery").append(button);
}
function select(key, data, src) {
  generation++;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = key === "local" ? src : null;
  scene = key;
  record = data;
  const [title, source, note] = scenes[key] || ["本机照片", null, "本机 CPU 推理 · 仅展示模型输出，请自行核对。"];
  for (const button of el("gallery").children) button.setAttribute("aria-pressed", button.dataset.key === key);
  el("scene").textContent = el("photo").alt = title;
  el("source").hidden = !source;
  if (source) el("source").href = "https://commons.wikimedia.org/wiki/File:" + source;
  el("note").textContent = note;
  el("dimensions").textContent = data.width + " × " + data.height + " px";
  el("photo").src = src;
  el("status").textContent = "限 8 MiB、1600 万像素。仅在本机处理。";
  overlay = true;
  render();
}
function render() {
  const threshold = el("threshold").value / 100;
  el("value").textContent = threshold.toFixed(2);
  visible = record.boxes.filter(b => b.score >= threshold && el(b.label).checked);
  el("count").textContent = "当前结果 · " + visible.length;
  el("toggle").textContent = overlay ? "查看原图" : "显示检测框";
  el("toggle").setAttribute("aria-pressed", overlay);
  const canvas = el("boxes");
  const scale = 1200 / Math.max(record.width, record.height);
  canvas.width = Math.max(1, Math.round(record.width * scale));
  canvas.height = Math.max(1, Math.round(record.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 4;
  ctx.font = "bold 21px Arial";
  const list = el("list");
  list.replaceChildren();
  list.scrollTop = 0;
  if (!visible.length) list.textContent = record.boxes.length ? "当前筛选条件下无结果" : "未检出分数达到 0.05 的目标";
  visible.forEach(({label, score, xywh}, i) => {
    const row = document.createElement("div");
    row.className = "row " + label;
    const value = document.createElement("strong");
    value.textContent = score.toFixed(4);
    row.append((i + 1) + "　" + names[label], value);
    list.append(row);
    if (!overlay) return;
    const [x, y, w, h] = xywh.map(v => v * scale);
    ctx.strokeStyle = ctx.fillStyle = colors[label];
    ctx.strokeRect(x, y, w, h);
    const tx = Math.max(0, Math.min(x - 2, canvas.width - 94));
    const ty = Math.max(0, y - 32);
    ctx.fillRect(tx, ty, 94, 32);
    ctx.fillStyle = "#132821";
    ctx.fillText((i + 1) + "  " + score.toFixed(2), tx + 6, ty + 23);
  });
}
for (const key of ["threshold", "fire", "smoke"]) el(key).oninput = render;
el("toggle").onclick = () => { overlay = !overlay; render(); };
el("reset").onclick = () => {
  el("threshold").value = 25;
  overlay = el("fire").checked = el("smoke").checked = true;
  render();
};
el("save").onclick = () => {
  const result = {scene, model: evidence.model, threshold: el("threshold").value / 100,
    classes: Object.keys(names).filter(k => el(k).checked), nmsIoU: 0.45,
    coordinates: "left, top, width, height in pixels", ...record, boxes: visible};
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], {type: "application/json"}));
  link.download = scene + "-detections.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};
select("river", evidence.samples.river, "river.jpg");
if (location.hostname === "127.0.0.1" && location.pathname === "/") {
  fetch("/api/status").then(r => r.json()).then(info => {
    if (info.model !== evidence.model) return;
    el("mode").textContent = "本机 CPU 可用　 /　 样例为推理记录";
    el("local").hidden = false;
    el("upload").onchange = async event => {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      const task = ++generation;
      el("status").textContent = "正在本机检测…";
      try {
        if (file.size > 8 * 1024 * 1024 || !["image/jpeg","image/png"].includes(file.type)) throw Error();
        const res = await fetch("/api/detect", {method:"POST", headers:{"X-Forest-Lab":"1"}, body:file, redirect:"error"});
        if (!res.ok) throw Error();
        const data = await res.json();
        if (task === generation) select("local", data, URL.createObjectURL(file));
      } catch {
        if (task === generation) el("status").textContent = "检测失败，请检查格式、大小和本机服务。";
      }
    };
  }).catch(() => {});
}
