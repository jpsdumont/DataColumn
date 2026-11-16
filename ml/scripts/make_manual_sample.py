"""Sorteia a amostra para a medição manual do deslizamento (Meyerding).

Duas saídas:
- manual_sample_list.csv: só o nome da imagem e colunas em branco. É o que quem mede recebe.
- manual_sample_key.csv: o grau estimado pelo modelo. Fica com quem analisa os dados,
  nunca com quem mede.

O grau estimado pelo modelo serve só para equilibrar a amostra entre os graus I a IV.
Ele é uma estimativa aproximada, sem a identidade correta dos cantos.

Estimativa usada: L5 é a segunda caixa mais baixa e S1 é a mais baixa. O deslizamento
aproximado é o maior deslocamento horizontal entre os cantos inferiores de L5 e os
superiores de S1, dividido pela largura superior de S1, em percentual.

Uso:
    python make_manual_sample.py --data <pasta>/Dataset --split splits/split.json \
        --weights <best.pt> --outdir splits --n 30 --seed 2026
"""
import argparse
import csv
import json
import random
import sys
from pathlib import Path

import numpy as np
import torch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))
import evaluate as E  # noqa: E402
from train import build_model  # noqa: E402
from datacolumn_ml.estimativa import estimar_percentual, grau_de  # noqa: E402

GRADES = {"I": (0, 25), "II": (25, 50), "III": (50, 75), "IV": (75, 1e9)}  # usado na contagem da amostra


def approx_slip(boxes, kps):
    pct, _, _ = estimar_percentual(boxes, kps)
    return pct


def grade_of(pct: float) -> str:
    return grau_de(pct)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, type=Path)
    ap.add_argument("--split", required=True, type=Path)
    ap.add_argument("--weights", required=True, type=Path)
    ap.add_argument("--outdir", required=True, type=Path)
    ap.add_argument("--n", type=int, default=30)
    ap.add_argument("--seed", type=int, default=2026)
    args = ap.parse_args()

    split = json.loads(args.split.read_text(encoding="utf-8"))
    names = [n for v in split["val"].values() for n in v]

    model = build_model(size=640)
    model.load_state_dict(torch.load(args.weights, map_location="cpu"))
    model.roi_heads.score_thresh = 0.5
    model.eval()

    rows = []
    with torch.no_grad():
        for nm in names:
            img = E.load_image(args.data, "val", nm)
            x = torch.from_numpy(img).permute(2, 0, 1).float() / 255.0
            o = model([x])[0]
            pct = approx_slip(o["boxes"].numpy(), o["keypoints"][..., :2].numpy())
            if pct is None:
                continue
            rows.append({"imagem": nm, "percentual_aprox": round(pct, 1), "grau_aprox": grade_of(pct)})

    rng = random.Random(args.seed)
    per_grade = args.n // len(GRADES)
    chosen = []
    for g in GRADES:
        pool = [r for r in rows if r["grau_aprox"] == g]
        rng.shuffle(pool)
        chosen += pool[:per_grade]
    # Completa até n com o que sobrar, se algum grau tiver menos imagens.
    rest = [r for r in rows if r not in chosen]
    rng.shuffle(rest)
    chosen += rest[: args.n - len(chosen)]
    rng.shuffle(chosen)

    args.outdir.mkdir(parents=True, exist_ok=True)
    with open(args.outdir / "manual_sample_list.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id", "imagem", "medicao_1_percentual", "medicao_1_grau",
                    "medicao_2_percentual", "medicao_2_grau", "observacoes"])
        for i, r in enumerate(chosen, 1):
            w.writerow([i, r["imagem"], "", "", "", "", ""])
    with open(args.outdir / "manual_sample_key.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["imagem", "percentual_aprox", "grau_aprox"])
        w.writeheader()
        w.writerows(chosen)

    counts = {g: sum(1 for r in chosen if r["grau_aprox"] == g) for g in GRADES}
    print("imagens com L5 e S1 detectados:", len(rows), "| amostra:", len(chosen))
    print("graus aproximados na amostra:", counts)


if __name__ == "__main__":
    main()
