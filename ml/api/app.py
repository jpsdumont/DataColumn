"""Serviço de IA: recebe uma radiografia lombar lateral e devolve os cantos previstos,
a estimativa do deslizamento e a checagem de identidade dos cantos.

Rodar a partir da pasta ml/:
    MODEL_PATH=<caminho>/best.pt uvicorn api.app:app --port 8000

Não é um diagnóstico. A resposta sempre inclui o aviso de triagem.
"""
import os
import sys
from pathlib import Path

import cv2
import numpy as np
import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from torchvision.models.detection import keypointrcnn_resnet50_fpn

ML_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ML_ROOT))
from datacolumn_ml.estimativa import estimar_percentual, faixa_incerteza, grau_de  # noqa: E402
from datacolumn_ml.geometry import is_identity_consistent  # noqa: E402

MODEL_PATH = Path(os.environ.get("MODEL_PATH", Path.home() / "datacolumn-data/runs/kp_v2/best.pt"))
MODEL_VERSION = os.environ.get("MODEL_VERSION", "kp_v2-best")
MAX_BYTES = 15 * 1024 * 1024
SCORE_MIN = 0.5
IMG_SIZE = 640
ROTULO_ESTIMATIVA = "estimativa aproximada"
LIMITE_FAIXA_PONTOS = 20.0  # faixa de incerteza máxima para exibir o percentual
AVISO = ("Esta análise foi gerada por inteligência artificial como triagem de apoio e não "
         "substitui o laudo de um radiologista nem a consulta com um médico.")

app = FastAPI(title="DataColumn - serviço de IA", version=MODEL_VERSION)
_model = None


def carregar_modelo():
    """Constrói a rede sem os pesos COCO e carrega o checkpoint treinado."""
    m = keypointrcnn_resnet50_fpn(weights=None, weights_backbone=None,
                                  num_classes=2, num_keypoints=4,
                                  min_size=IMG_SIZE, max_size=IMG_SIZE)
    estado = torch.load(MODEL_PATH, map_location="cpu")
    m.load_state_dict(estado)
    m.roi_heads.score_thresh = SCORE_MIN
    m.eval()
    return m


@app.on_event("startup")
def _startup():
    global _model
    if not MODEL_PATH.exists():
        raise RuntimeError(f"modelo não encontrado: {MODEL_PATH}")
    _model = carregar_modelo()


@app.get("/health")
def health():
    return {"status": "UP" if _model is not None else "DOWN", "versao_modelo": MODEL_VERSION}


@app.post("/predict")
async def predict(arquivo: UploadFile = File(...)):
    if arquivo.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(status_code=415, detail="envie uma imagem JPEG ou PNG")
    dados = await arquivo.read()
    if len(dados) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="imagem maior que 15 MB")
    img = cv2.imdecode(np.frombuffer(dados, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=422, detail="não foi possível ler a imagem")
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    x = torch.from_numpy(img_rgb).permute(2, 0, 1).float() / 255.0

    with torch.no_grad():
        out = _model([x])[0]
    boxes = out["boxes"].numpy()
    kps = out["keypoints"][..., :2].numpy()
    scores = out["scores"].numpy()

    # Vértebras de cima para baixo.
    ordem = np.argsort((boxes[:, 1] + boxes[:, 3]) / 2) if len(boxes) else np.array([], dtype=int)
    vertebras = [
        {
            "caixa": [float(v) for v in boxes[i]],
            "cantos": [[float(px), float(py)] for px, py in kps[i]],
            "score": float(scores[i]),
        }
        for i in ordem
    ]

    pct, idx_l5, idx_s1 = estimar_percentual(boxes, kps) if len(boxes) >= 2 else (None, None, None)
    consistente = False
    if pct is not None:
        consistente = bool(is_identity_consistent(kps[idx_l5]) and is_identity_consistent(kps[idx_s1]))

    # Regras de exibição: o percentual só aparece com identidade consistente, até 100%
    # e com faixa de incerteza menor que LIMITE_FAIXA_PONTOS.
    faixa = faixa_incerteza(boxes, kps) if (pct is not None and consistente) else None
    largura_faixa = (faixa[1] - faixa[0]) if faixa else None
    mostrar = (pct is not None and consistente and pct <= 100
               and largura_faixa is not None and largura_faixa < LIMITE_FAIXA_PONTOS)
    resposta = {
        "versao_modelo": MODEL_VERSION,
        "vertebras": vertebras,
        "l5_encontrado": idx_l5 is not None,
        "s1_encontrado": idx_s1 is not None,
        "identidade_consistente": consistente,
        "rotulo": ROTULO_ESTIMATIVA if mostrar else None,
        "percentual_estimado": round(float(pct), 1) if mostrar else None,
        "faixa_incerteza": [round(faixa[0], 1), round(faixa[1], 1)] if (faixa and mostrar) else None,
        "grau_estimado": grau_de(pct) if mostrar else None,
        "aviso": AVISO,
    }
    if not mostrar:
        if pct is None:
            resposta["motivo"] = "L5 ou S1 não encontrados com segurança."
        elif not consistente:
            resposta["motivo"] = "identidade dos cantos de L5 ou S1 incerta. Revisão manual necessária."
        elif pct > 100:
            resposta["motivo"] = "estimativa acima de 100%, valor provavelmente impreciso. Revisão manual necessária."
        else:
            resposta["motivo"] = "faixa de incerteza muito larga para exibir o percentual. Revisão manual necessária."
    return resposta
