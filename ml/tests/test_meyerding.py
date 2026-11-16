"""Testes do cálculo de Meyerding com casos de geometria conhecida.

Rodar a partir da pasta ml/:
    python -m unittest tests/test_meyerding.py -v
"""
import math
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from datacolumn_ml.meyerding import calcular, grau_de  # noqa: E402


class CasosGeometricos(unittest.TestCase):
    def test_platô_horizontal_60_por_cento(self):
        # platô de (0,0) a (100,0); L5 em x=40 abaixo do platô => B = 60 de A = 100
        r = calcular((0, 0), (100, 0), (40, 30))
        self.assertAlmostEqual(r.percentual, 60.0, places=6)
        self.assertEqual(r.grau, "III")

    def test_platô_girado_40_por_cento(self):
        # platô girado 30 graus; deslocamento de 40 px ao longo do platô
        t = math.pi / 6
        s1_post = (100 * math.cos(t), 100 * math.sin(t))
        l5 = (s1_post[0] - 40 * math.cos(t), s1_post[1] - 40 * math.sin(t))
        r = calcular((0, 0), s1_post, l5)
        self.assertAlmostEqual(r.percentual, 40.0, places=6)
        self.assertEqual(r.grau, "II")

    def test_deslocamento_zero(self):
        r = calcular((0, 0), (100, 0), (100, 30))
        self.assertAlmostEqual(r.percentual, 0.0, places=6)
        self.assertEqual(r.grau, "I")

    def test_invariante_a_translacao(self):
        r1 = calcular((0, 0), (100, 0), (40, 30))
        r2 = calcular((500, 300), (600, 300), (540, 330))
        self.assertAlmostEqual(r1.percentual, r2.percentual, places=9)

    def test_platô_degenerado_levanta_erro(self):
        with self.assertRaises(ValueError):
            calcular((10, 10), (10, 10), (50, 50))


class GrausDeMeyerding(unittest.TestCase):
    def test_limites(self):
        casos = {
            0: "I", 25: "I", 25.1: "II", 50: "II", 50.1: "III",
            75: "III", 75.1: "IV", 100: "IV", 100.1: "V", 253.5: "V",
        }
        for pct, esperado in casos.items():
            with self.subTest(pct=pct):
                self.assertEqual(grau_de(pct), esperado)


if __name__ == "__main__":
    unittest.main()
