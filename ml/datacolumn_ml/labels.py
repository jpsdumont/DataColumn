"""Leitura dos rótulos do dataset em um formato único.

O dataset tem dois formatos por imagem:
- JSON (torchvision): caixas em pixels [x1, y1, x2, y2] e keypoints [x, y, v].
- TXT (YOLO-pose): uma linha por vértebra com cx cy w h (normalizados) e
  4 keypoints x y v (normalizados).

Saída: dict com `boxes` (N, 4) e `keypoints` (N, 4, 3) em pixels, e `size` (H, W).
A ordem dos keypoints é a do arquivo; a convenção anatômica ainda não está confirmada.
"""
import json
from pathlib import Path

import numpy as np


def read_label(label_path: Path, image_size: tuple[int, int]) -> dict:
    """image_size = (H, W) da imagem original."""
    H, W = image_size
    if label_path.suffix == ".json":
        d = json.loads(label_path.read_text(encoding="utf-8"))
        boxes = np.asarray(d["boxes"], dtype=np.float32).reshape(-1, 4)
        kps = np.asarray(d["keypoints"], dtype=np.float32).reshape(-1, 4, 3)
    elif label_path.suffix == ".txt":
        rows = [list(map(float, ln.split())) for ln in label_path.read_text().splitlines() if ln.strip()]
        boxes, kps = [], []
        for v in rows:
            cx, cy, w, h = v[1] * W, v[2] * H, v[3] * W, v[4] * H
            boxes.append([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2])
            k = v[5:17]
            pts = [(k[i] * W, k[i + 1] * H, k[i + 2]) for i in range(0, 12, 3)]
            kps.append(pts)
        boxes = np.asarray(boxes, dtype=np.float32).reshape(-1, 4)
        kps = np.asarray(kps, dtype=np.float32).reshape(-1, 4, 3)
    else:
        raise ValueError(f"formato desconhecido: {label_path}")
    # Visibilidade: o JSON usa 1 e o TXT usa 2 para ponto visível. O modelo trata
    # ambos como visível (valor 1).
    kps[..., 2] = 1.0
    return {"boxes": boxes, "keypoints": kps, "size": (H, W)}
