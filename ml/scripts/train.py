"""Treino do Keypoint R-CNN (4 keypoints por vértebra).

Pensado para rodar no Google Colab (GPU) ou na CPU. Salva o checkpoint a cada
época e retoma automaticamente se o arquivo já existir, porque a sessão do
Colab pode cair.

Uso:
    python train.py --data <pasta>/Dataset --split ../splits/split.json \
        --out <pasta de saída> --epochs 20
"""
import argparse
import json
import os
import sys
import time
from pathlib import Path

import cv2
import torch
from torch.utils.data import DataLoader, Dataset
from torchvision.models.detection import keypointrcnn_resnet50_fpn

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))  # permite importar datacolumn_ml
from datacolumn_ml.labels import read_label  # noqa: E402

COCO_WEIGHTS = "https://download.pytorch.org/models/keypointrcnn_resnet50_fpn_coco-9f466800.pth"


class VertebraDataset(Dataset):
    """Lê as imagens e rótulos listados em split.json.

    Não há aumentação com espelhamento horizontal: ele troca lados anatômicos
    e invalidaria a ordem dos cantos.
    """

    def __init__(self, root: Path, names_by_split: dict, augment: bool = False):
        self.augment = augment
        self.items = []
        for sp, names in names_by_split.items():
            for name in names:
                self.items.append((root, sp, name))

    def __len__(self):
        return len(self.items)

    def __getitem__(self, i):
        root, sp, name = self.items[i]
        img_path = root / "Train" / "Keypointrcnn_data" / "images" / sp / name
        stem = name[: -len(".jpg")]  # tira só a extensão .jpg, sem with_suffix
        base_dir = root / "Train" / "Keypointrcnn_data" / "labels" / sp
        lbl = base_dir / (stem + ".json")
        if not lbl.exists():
            lbl = base_dir / (stem + ".txt")
        if not lbl.exists():
            raise FileNotFoundError(f"sem rótulo para {name}")

        img = cv2.cvtColor(cv2.imread(str(img_path)), cv2.COLOR_BGR2RGB)
        H, W = img.shape[:2]
        lab = read_label(lbl, (H, W))
        x = torch.from_numpy(img).permute(2, 0, 1).float() / 255.0
        if self.augment:
            # Brilho e contraste só mudam a intensidade, não a posição dos pontos.
            # Sem espelhamento e sem rotação: ambos trocam a geometria dos cantos.
            c = torch.empty(1).uniform_(0.8, 1.2).item()
            b = torch.empty(1).uniform_(-0.1, 0.1).item()
            x = (x * c + b).clamp(0.0, 1.0)
        target = {
            "boxes": torch.from_numpy(lab["boxes"]),
            "labels": torch.ones(len(lab["boxes"]), dtype=torch.int64),
            "keypoints": torch.from_numpy(lab["keypoints"]),
        }
        return x, target


def collate(batch):
    return tuple(zip(*batch))


def build_model(num_keypoints=4, size=640):
    model = keypointrcnn_resnet50_fpn(
        weights=None, weights_backbone=None,
        num_classes=2, num_keypoints=num_keypoints,
        min_size=size, max_size=size,
    )
    # Pesos COCO: o arquivo já baixado tem prioridade sobre o download.
    local = os.environ.get("KP_WEIGHTS")
    if local and Path(local).exists():
        state = torch.load(local, map_location="cpu")
    else:
        state = torch.hub.load_state_dict_from_url(COCO_WEIGHTS, map_location="cpu", progress=False)
    # As cabeças de classe e de keypoints têm formas diferentes do COCO; ficam aleatórias.
    skip = ("roi_heads.box_predictor", "roi_heads.keypoint_predictor")
    state = {k: v for k, v in state.items() if not k.startswith(skip)}
    missing, unexpected = model.load_state_dict(state, strict=False)
    print(f"pesos COCO carregados | camadas novas: {len(missing)} | sobrando: {len(unexpected)}", flush=True)
    return model


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, type=Path)
    ap.add_argument("--split", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--epochs", type=int, default=20)
    ap.add_argument("--batch", type=int, default=4)
    ap.add_argument("--lr", type=float, default=0.01)
    ap.add_argument("--size", type=int, default=640)
    ap.add_argument("--workers", type=int, default=2)
    args = ap.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    split = json.loads(args.split.read_text(encoding="utf-8"))
    # Cada ID base tem uma lista de nomes; juntamos por pasta (train ou val).
    train_names = {"train": [n for names in split["train"].values() for n in names]}
    val_names = {"val": [n for names in split["val"].values() for n in names]}

    dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("dispositivo:", dev, "| imagens treino:", len(train_names["train"]),
          "| validação:", len(val_names["val"]), flush=True)

    train_ds = VertebraDataset(args.data, train_names, augment=True)
    val_ds = VertebraDataset(args.data, val_names, augment=False)
    train_dl = DataLoader(train_ds, batch_size=args.batch, shuffle=True,
                          num_workers=args.workers, collate_fn=collate)
    val_dl = DataLoader(val_ds, batch_size=args.batch, shuffle=False,
                        num_workers=args.workers, collate_fn=collate)

    model = build_model(size=args.size).to(dev)
    params = [p for p in model.parameters() if p.requires_grad]
    opt = torch.optim.SGD(params, lr=args.lr, momentum=0.9, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=args.epochs)

    start = 0
    best_val = float("inf")
    last = args.out / "last.pt"
    if last.exists():
        ck = torch.load(last, map_location="cpu")
        model.load_state_dict(ck["model"])
        opt.load_state_dict(ck["opt"])
        sched.load_state_dict(ck["sched"])
        start = ck["epoch"] + 1
        best_val = ck.get("best_val", float("inf"))
        print(f"retomando da época {start}", flush=True)

    for epoch in range(start, args.epochs):
        model.train()
        t0 = time.time()
        total = 0.0
        seen = 0
        for i, (imgs, tgts) in enumerate(train_dl):
            seen += 1
            imgs = [im.to(dev) for im in imgs]
            tgts = [{k: v.to(dev) for k, v in t.items()} for t in tgts]
            losses = model(imgs, tgts)
            loss = sum(losses.values())
            opt.zero_grad()
            loss.backward()
            opt.step()
            total += loss.item()
        if seen == 0:
            raise RuntimeError("nenhum lote de treino foi gerado; confira os caminhos do split")
        sched.step()

        # Perda de validação: o modelo precisa estar em modo treino para devolver perdas.
        vtotal = 0.0
        with torch.no_grad():
            for imgs, tgts in val_dl:
                imgs = [im.to(dev) for im in imgs]
                tgts = [{k: v.to(dev) for k, v in t.items()} for t in tgts]
                vtotal += sum(model(imgs, tgts).values()).item()

        n_tr = max(1, len(train_dl)); n_va = max(1, len(val_dl))
        val_loss = vtotal / n_va
        print(f"época {epoch + 1}/{args.epochs} | treino {total / n_tr:.3f} | "
              f"validação {val_loss:.3f} | {time.time() - t0:.0f}s", flush=True)
        if val_loss < best_val:
            best_val = val_loss
            torch.save(model.state_dict(), args.out / "best.pt")
            print(f"  melhor até agora (validação {best_val:.3f}), salvo em best.pt", flush=True)
        torch.save({"model": model.state_dict(), "opt": opt.state_dict(),
                    "sched": sched.state_dict(), "epoch": epoch, "best_val": best_val}, last)

    torch.save(model.state_dict(), args.out / "final.pt")
    print("treino concluído. Use best.pt para avaliação:", args.out / "best.pt", flush=True)


if __name__ == "__main__":
    main()
