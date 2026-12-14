"""Estimativa aproximada do deslizamento a partir dos pontos previstos.

Usa as duas caixas mais baixas: S1 é a mais baixa e L5 é a segunda. Os cantos
inferiores de L5 e os superiores de S1 são escolhidos pela posição vertical, sem
identidade anatômica. O percentual é o maior deslocamento horizontal entre os dois
lados, dividido pela largura superior de S1.

Isso é uma estimativa, não o Meyerding formal, que depende de saber qual lado é
posterior. Use com a checagem de identidade (datacolumn_ml.geometry).
"""
import numpy as np

GRADES = {"I": (0, 25), "II": (25, 50), "III": (50, 75), "IV": (75, 1e9)}


def estimar_percentual(boxes: np.ndarray, kps: np.ndarray):
    """boxes (N,4) e kps (N,4,2) em pixels. Retorna (percentual, idx_L5, idx_S1) ou (None, None, None)."""
    if len(boxes) < 2:
        return None, None, None
    cy = (boxes[:, 1] + boxes[:, 3]) / 2
    order = np.argsort(cy)
    s1, l5 = int(order[-1]), int(order[-2])
    k5, k1 = kps[l5], kps[s1]
    l5_bot = k5[np.argsort(k5[:, 1])[-2:]]
    s1_top = k1[np.argsort(k1[:, 1])[:2]]
    width = abs(s1_top[0, 0] - s1_top[1, 0])
    if width < 5:
        return None, None, None
    off = max(abs(l5_bot[:, 0].min() - s1_top[:, 0].min()),
              abs(l5_bot[:, 0].max() - s1_top[:, 0].max()))
    return 100.0 * off / width, l5, s1


def grau_de(pct: float) -> str:
    if pct <= 25:
        return "I"
    if pct <= 50:
        return "II"
    if pct <= 75:
        return "III"
    if pct <= 100:
        return "IV"
    return "V"  # acima de 100%: deslizamento completo (espondiloptose)


MOTIVO_SEM_L5_S1 = "sem_l5_s1"
MOTIVO_IDENTIDADE = "identidade_incerta"
MOTIVO_ACIMA_100 = "acima_100"
MOTIVO_FAIXA_LARGA = "faixa_larga"


def decidir_exibicao(pct, consistente: bool, largura_faixa, limite_faixa: float = 20.0):
    """Decide se o percentual pode ser exibido. Retorna (mostrar, codigo_do_motivo).

    O código é None quando o percentual pode ser exibido. As regras seguem esta ordem:
    L5 e S1 encontrados, identidade dos cantos consistente, percentual até 100% e
    faixa de incerteza menor que o limite.
    """
    if pct is None:
        return False, MOTIVO_SEM_L5_S1
    if not consistente:
        return False, MOTIVO_IDENTIDADE
    if pct > 100:
        return False, MOTIVO_ACIMA_100
    if largura_faixa is None or largura_faixa >= limite_faixa:
        return False, MOTIVO_FAIXA_LARGA
    return True, None


ERRO_LOCALIZACAO_PX = 3.4  # mediana do erro dos pontos na validação (avaliação da v2)


def faixa_incerteza(boxes: np.ndarray, kps: np.ndarray, erro_px: float = ERRO_LOCALIZACAO_PX,
                    amostras: int = 300, seed: int = 0):
    """Intervalo de 5% a 95% do percentual quando os cantos são perturbados por erro_px.

    Mede só a sensibilidade ao erro de localização. Não inclui o erro do método
    de estimativa, que depende da validação manual.
    """
    rng = np.random.default_rng(seed)
    valores = []
    for _ in range(amostras):
        ruido = rng.uniform(-erro_px, erro_px, size=kps.shape)
        pct, _, _ = estimar_percentual(boxes, kps + ruido)
        if pct is not None:
            valores.append(pct)
    if not valores:
        return None
    return float(np.percentile(valores, 5)), float(np.percentile(valores, 95))
