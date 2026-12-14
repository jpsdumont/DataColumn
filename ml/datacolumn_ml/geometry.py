"""Checagem geométrica da identidade dos 4 cantos de uma vértebra.

Convenção empírica: o contorno dos cantos na ordem (1, 2, 4, 3) tem área com
sinal -1 em 83% das vértebras anotadas do dataset. Esse é o sentido majoritário.
Quando um conjunto de cantos previstos tem o sentido oposto, ou área quase nula,
a identidade dos cantos é considerada incerta e o sistema não deve exibir o
percentual de deslizamento.

Isso não prova que a identidade está certa quando o sinal bate: é só um filtro.
"""
import numpy as np

CONTOUR_ORDER = [0, 1, 3, 2]  # índices 0-based: cantos 1, 2, 4, 3
MAJORITY_SIGN = -1
MIN_AREA_PX2 = 10.0  # abaixo disso, o quadrilátero é degenerado


def signed_area(kps_xy: np.ndarray) -> float:
    """Área com sinal do contorno (1, 2, 4, 3). kps_xy: (4, 2)."""
    p = np.asarray(kps_xy, dtype=float)[CONTOUR_ORDER]
    x, y = p[:, 0], p[:, 1]
    return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))


def is_identity_consistent(kps_xy: np.ndarray) -> bool:
    a = signed_area(kps_xy)
    return bool(np.sign(a) == MAJORITY_SIGN and abs(a) >= MIN_AREA_PX2)
