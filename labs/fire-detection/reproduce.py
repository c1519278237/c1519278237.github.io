"""Local CPU smoke/fire inference. No model download or outbound requests."""
import argparse
import hashlib
import io
import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
MODEL = "e0f424ebecedd80ba9be95e06d22a68015098762ceecade0eebfd3029a35f48c"
SAMPLES = ("river", "plume", "ridge", "forest")
LIMIT = 8 * 1024 * 1024


def detect(net, data):
    with Image.open(io.BytesIO(data), formats=["JPEG", "PNG"]) as image:
        if image.width * image.height > 16_000_000 or getattr(image, "is_animated", False):
            raise ValueError("Requires single image, up to 16 MP")
        rgb = ImageOps.exif_transpose(image).convert("RGB")
    w, h = rgb.size
    scale = 640 / max(w, h)
    a, b = max(1, int(w * scale)), max(1, int(h * scale))
    pixels = np.full((640, 640, 3), 114, dtype=np.uint8)
    pixels[:b, :a] = rgb.resize((a, b), Image.Resampling.BILINEAR)
    net.setInput(cv2.dnn.blobFromImage(pixels, 1 / 255))
    output = net.forward()
    if output.shape != (1, 6, 8400):
        raise ValueError("Unexpected tensor")
    rows = output[0].T
    ids = rows[:, 4:].argmax(axis=1)
    boxes = []
    for index, label in enumerate(("smoke", "fire")):
        candidates = rows[(ids == index) & (rows[:, 4 + index] >= 0.05)]
        rects, scores = [], []
        for row in candidates:
            x, y, width, height = map(float, row[:4])
            left = max(0, (x - width / 2) * w / a)
            top = max(0, (y - height / 2) * h / b)
            right = min(w, (x + width / 2) * w / a)
            bottom = min(h, (y + height / 2) * h / b)
            if right > left and bottom > top:
                rects.append([left, top, right - left, bottom - top])
                scores.append(float(row[4 + index]))
        if rects:
            for i in np.ravel(cv2.dnn.NMSBoxes(rects, scores, 0.0, 0.45)):
                boxes.append(dict(label=label, score=scores[i],
                                  xywh=[round(x, 2) for x in rects[i]]))
    return dict(width=w, height=h, sha256=hashlib.sha256(data).hexdigest(),
                boxes=sorted(boxes, key=lambda x: -x["score"]))


class Lab(BaseHTTPRequestHandler):
    def reply(self, data, kind="application/json", code=200):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob:; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.headers.get("Host") != self.server.host:
            return self.send_error(403)
        if self.path == "/api/status":
            return self.reply(json.dumps({"model": MODEL}).encode())
        files = {"index.html": "text/html; charset=utf-8", "app.js": "text/javascript",
                 "style.css": "text/css", "results.js": "text/javascript",
                 **{s + ".jpg": "image/jpeg" for s in SAMPLES}}
        name = self.path[1:] or "index.html"
        if name not in files:
            return self.send_error(404)
        self.reply((ROOT / name).read_bytes(), files[name])

    def do_POST(self):
        if (self.path != "/api/detect" or self.headers.get("Host") != self.server.host
                or self.headers.get("Origin") != "http://" + self.server.host
                or self.headers.get("X-Forest-Lab") != "1"):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= LIMIT:
                return self.send_error(413)
            result = detect(self.server.net, self.rfile.read(size))
        except (OSError, ValueError, SyntaxError, Image.DecompressionBombError, cv2.error):
            return self.send_error(400)
        self.reply(json.dumps(result).encode())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--serve", action="store_true")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    model = args.model.read_bytes()
    if hashlib.sha256(model).hexdigest() != MODEL:
        raise SystemExit("Wrong model SHA-256")
    cv2.ocl.setUseOpenCL(False)
    net = cv2.dnn.readNetFromONNX(np.frombuffer(model, np.uint8))
    if args.serve:
        with HTTPServer(("127.0.0.1", args.port), Lab) as server:
            server.host = f"127.0.0.1:{server.server_port}"
            server.net = net
            print("http://" + server.host + "/", flush=True)
            server.serve_forever()
    else:
        samples = {s: detect(net, (ROOT / (s + ".jpg")).read_bytes()) for s in SAMPLES}
        results = json.dumps(dict(model=MODEL, samples=samples), indent=2)
        (ROOT / "results.js").write_text("const evidence = " + results + ";\n", encoding="utf8")


if __name__ == "__main__":
    main()
