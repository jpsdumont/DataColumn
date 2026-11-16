"""Cálculo do deslizamento de Meyerding a partir de três pontos.

Pontos (coordenadas em pixels, (x, y)):
- s1_ant: canto anterossuperior de S1
- s1_post: canto posterossuperior de S1
- l5_post: canto posteroinferior de L5

A = largura do platô superior de S1 (distância entre s1_ant e s1_post).
B = distância, paralela ao platô de S1, entre s1_post e a projeção de l5_post
    sobre a direção do platô.
Percentual = B / A * 100.

Esta função não decide qual canto é posterior. Quem chama é responsável por
passar os pontos na ordem certa, o que hoje depende da identidade prevista pelo modelo.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Meyerding:
    percentual: float
    grau: str
    largura_s1: float
    deslocamento: float


def grau_de(percentual: float) -> str:
    if percentual <= 25:
        return "I"
    if percentual <= 50:
        return "II"
    if percentual <= 75:
        return "III"
    if percentual <= 100:
        return "IV"
    return "V"


def calcular(s1_ant, s1_post, l5_post) -> Meyerding:
    ax, ay = s1_ant
    bx, by = s1_post
    cx, cy = l5_post
    A = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5
    if A < 1e-9:
        raise ValueError("platô de S1 degenerado: os dois cantos de S1 coincidem")
    ux, uy = (bx - ax) / A, (by - ay) / A
    B = abs((cx - bx) * ux + (cy - by) * uy)
    pct = 100.0 * B / A
    return Meyerding(percentual=pct, grau=grau_de(pct), largura_s1=A, deslocamento=B)
