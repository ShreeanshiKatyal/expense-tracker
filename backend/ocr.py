"""Reads text from a photo of a bill. The OCR model is loaded once, on first use."""
import io
import math

import numpy as np
from PIL import Image, ImageOps

_engine = None
MAX_SIDE = 1800


def _get_engine():
    global _engine
    if _engine is None:
        from rapidocr_onnxruntime import RapidOCR
        _engine = RapidOCR(text_score=0.3)
    return _engine


def read_lines(image_bytes: bytes) -> list[str]:
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img).convert("RGB")      # phone photos are often rotated
    if max(img.size) > MAX_SIDE:
        img.thumbnail((MAX_SIDE, MAX_SIDE))
    result, _ = _get_engine()(np.array(img))
    if not result:
        return []
    # tilt of the photo: median angle of the top edge of each text box
    angles = []
    for box, _, _ in result:
        dx, dy = box[1][0] - box[0][0], box[1][1] - box[0][1]
        if dx > 0:
            angles.append(math.atan2(dy, dx))
    tilt = sorted(angles)[len(angles) // 2] if angles else 0.0
    if abs(tilt) < math.radians(0.7):
        tilt = 0.0
    cos, sin = math.cos(-tilt), math.sin(-tilt)

    boxes = []
    for box, text, score in result:
        cx = sum(p[0] for p in box) / 4
        cy = sum(p[1] for p in box) / 4
        h = max(p[1] for p in box) - min(p[1] for p in box)
        boxes.append({"text": text.strip(), "x": cx * cos - cy * sin, "yc": cx * sin + cy * cos, "h": h})
    boxes.sort(key=lambda b: b["yc"])
    # join boxes that sit on the same row ("TOTAL ........ 450.00")
    rows, current = [], []
    for b in boxes:
        if current and abs(b["yc"] - current[-1]["yc"]) <= max(b["h"], current[-1]["h"]) * 0.6:
            current.append(b)
        else:
            if current:
                rows.append(current)
            current = [b]
    if current:
        rows.append(current)
    return [" ".join(b["text"] for b in sorted(r, key=lambda b: b["x"])) for r in rows if r]
