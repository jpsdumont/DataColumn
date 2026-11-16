"""Avaliação do Keypoint R-CNN: erro dos pontos em pixels no conjunto de validação.

Para cada vértebra prevista, procura a caixa anotada de maior IoU (acima de 0,5)
e compara os 4 pontos, um a um. Reporta o erro médio por canto e no total.

A validação foi usada para escolher a época do `best.pt`, então o número sai
levemente otimista. Por isso, este script é uma medida de desempenho, não de
generalização final.

Uso:
    python evaluate.py --data <pasta>/Dataset --split ../splits/split.json \
        --weights best.pt --out resultado_val.json
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
import torch
from torchvision.ops import box_iou

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))
from datacolumn_ml.labels import read_label  # noqa: E402
from datacolumn_ml.geometry import is_identity_consistent  # noqa: E402
from train import build_model  # noqa: E402
import cv2  # noqa: E402


def load_image(root: Path, sp: str, name: str):
    p = root / "Train" / "Keypointrcnn_data" / "images" / sp / name
    img = cv2.cvtColor(cv2.imread(str(p)), cv2.COLOR_BGR2RGB)
    return img


def label_path(root: Path, sp: str, name: str) -> Path:
    stem = name[: -len(".jpg")]
    base = root / "Train" / "Keypointrcnn_data" / "labels" / sp
    for ext in (".json", ".txt"):
        if (base / (stem + ext)).exists():
            return base / (stem + ext)
    raise FileNotFoundError(name)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, type=Path)
    ap.add_argument("--split", required=True, type=Path)
    ap.add_argument("--weights", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--size", type=int, default=640)
    ap.add_argument("--iou", type=float, default=0.5)
    ap.add_argument("--score", type=float, default=0.5)
    args = ap.parse_args()

    split = json.loads(args.split.read_text(encoding="utf-8"))
    names = [n for v in split["val"].values() for n in v]

    model = build_model(size=args.size)
    model.load_state_dict(torch.load(args.weights, map_location="cpu"))
    model.roi_heads.score_thresh = args.score
    model.eval()

    per_corner = [[] for _ in range(4)]
    err_mean_by_vertebra = []  # (erro médio em px, identidade consistente?)
    n_gt = n_matched = n_pred = 0
    per_image = []

    with torch.no_grad():
        for name in names:
            img = load_image(args.data, "val", name)
            x = torch.from_numpy(img).permute(2, 0, 1).float() / 255.0
            H, W = img.shape[:2]
            gt = read_label(label_path(args.data, "val", name), (H, W))
            gt_boxes = torch.from_numpy(gt["boxes"])
            gt_kps = gt["keypoints"][..., :2]  # (N, 4, 2)

            out = model([x])[0]
            pb = out["boxes"]
            pk = out["keypoints"][..., :2]  # (M, 4, 2)
            n_gt += len(gt_boxes)
            n_pred += len(pb)
            if len(pb) == 0 or len(gt_boxes) == 0:
                continue

            iou = box_iou(pb, gt_boxes)  # (M, N)
            used = set()
            for i in range(len(pb)):
                j = int(torch.argmax(iou[i]))
                if iou[i, j] < args.iou or j in used:
                    continue
                used.add(j)
                n_matched += 1
                d = np.linalg.norm(pk[i].numpy() - gt_kps[j], axis=1)
                for c in range(4):
                    per_corner[c].append(float(d[c]))
                per_image.append(float(d.mean()))
                err_mean_by_vertebra.append((float(d.mean()), is_identity_consistent(pk[i].numpy())))

    accepted = [v for v in err_mean_by_vertebra if v[1]]
    flagged = [v for v in err_mean_by_vertebra if not v[1]]
    flat = [v for c in per_corner for v in c]
    result = {
        "imagens": len(names),
        "vertebras_anotadas": n_gt,
        "vertebras_previstas": n_pred,
        "vertebras_casadas": n_matched,
        "recall_caixas": round(n_matched / max(1, n_gt), 4),
        "erro_medio_px_total": round(float(np.mean(flat)), 2) if flat else None,
        "erro_medio_px_por_canto": {
            f"canto_{c + 1}": round(float(np.mean(per_corner[c])), 2) if per_corner[c] else None
            for c in range(4)
        },
        "erro_mediano_px_total": round(float(np.median(flat)), 2) if flat else None,
        "erro_p90_px_total": round(float(np.percentile(flat, 90)), 2) if flat else None,
        "parametros": {"iou_minimo": args.iou, "score_minimo": args.score, "tamanho": args.size},
        "checagem_geometrica": {
            "vertebras_aceitas": len(accepted),
            "fracao_aceitas": round(len(accepted) / max(1, len(err_mean_by_vertebra)), 4),
            "erro_medio_px_aceitas": round(float(np.mean([v[0] for v in accepted])), 2) if accepted else None,
            "erro_mediano_px_aceitas": round(float(np.median([v[0] for v in accepted])), 2) if accepted else None,
            "vertebras_sinalizadas": len(flagged),
            "erro_medio_px_sinalizadas": round(float(np.mean([v[0] for v in flagged])), 2) if flagged else None,
            "erro_mediano_px_sinalizadas": round(float(np.median([v[0] for v in flagged])), 2) if flagged else None,
        },
    }
    args.out.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
