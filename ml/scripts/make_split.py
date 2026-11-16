"""Gera a divisão treino/validação por ID base (sem vazamento entre pastas).

Cada radiografia original aparece em várias cópias aumentadas pelo Roboflow
(sufixo `_jpg.rf.<hash>`). O ID base é o nome antes desse sufixo. Todas as
cópias de um mesmo ID base ficam no mesmo conjunto.

Uso:
    python make_split.py --data <pasta>/Dataset --out ../splits/split.json
"""
import argparse
import json
from collections import defaultdict
from pathlib import Path


def base_id(filename: str) -> str:
    stem = Path(filename).stem          # ex.: 3209-F-073Y1_jpg.rf.abc
    return stem.split("_jpg")[0]        # ex.: 3209-F-073Y1


def collect(folder: Path):
    """Retorna {split: {base_id: [nomes de imagem]}} para treino e validação."""
    out = {}
    for split in ("train", "val"):
        imgs = folder / "Train" / "Keypointrcnn_data" / "images" / split
        groups = defaultdict(list)
        for img in sorted(imgs.glob("*.jpg")):
            groups[base_id(img.name)].append(img.name)
        out[split] = groups
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    args = ap.parse_args()

    groups = collect(args.data)
    train, val = groups["train"], groups["val"]

    # IDs presentes nas duas pastas: vão todos para treino (evita vazamento).
    leaked = sorted(set(train) & set(val))
    for bid in leaked:
        train.setdefault(bid, [])
        train[bid].extend(val.pop(bid))

    test_dir = args.data / "Test"
    test_ids = sorted({base_id(p.name) for p in test_dir.glob("*.jpg")})
    # Imagens de teste cujo ID também aparece em treino/validação (cópia aumentada
    # da mesma radiografia). Elas não podem ser usadas como teste independente.
    test_overlap = sorted(set(test_ids) & (set(train) | set(val)))

    split = {
        "train": {bid: sorted(names) for bid, names in sorted(train.items())},
        "val": {bid: sorted(names) for bid, names in sorted(val.items())},
        "test_reserved": test_ids,
        "test_ids_also_in_train_or_val": test_overlap,
        "leaked_moved_to_train": leaked,
        "counts": {
            "train_images": sum(len(v) for v in train.values()),
            "train_ids": len(train),
            "val_images": sum(len(v) for v in val.values()),
            "val_ids": len(val),
            "test_images": len(test_ids),
        },
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(split, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(split["counts"], indent=2))
    print("ids movidos para treino por vazamento:", leaked)


if __name__ == "__main__":
    main()
