"""Testes da decisão de exibir ou bloquear o percentual.

Rodar a partir da pasta ml/:
    python -m pytest tests -q
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from datacolumn_ml.estimativa import decidir_exibicao  # noqa: E402


class DecidirExibicaoTest(unittest.TestCase):
    def test_exibe_quando_tudo_ok(self):
        self.assertEqual(decidir_exibicao(60.0, True, 5.0), (True, None))

    def test_sem_l5_ou_s1(self):
        self.assertEqual(decidir_exibicao(None, False, None), (False, "sem_l5_s1"))

    def test_identidade_incerta(self):
        self.assertEqual(decidir_exibicao(60.0, False, None), (False, "identidade_incerta"))

    def test_acima_de_100(self):
        self.assertEqual(decidir_exibicao(241.4, True, 91.6), (False, "acima_100"))

    def test_100_exato_ainda_exibe(self):
        self.assertEqual(decidir_exibicao(100.0, True, 5.0), (True, None))

    def test_faixa_larga(self):
        self.assertEqual(decidir_exibicao(60.0, True, 20.0), (False, "faixa_larga"))
        self.assertEqual(decidir_exibicao(60.0, True, None), (False, "faixa_larga"))

    def test_ordem_das_regras(self):
        # identidade vence acima de 100%; acima de 100% vence faixa larga.
        self.assertEqual(decidir_exibicao(150.0, False, 50.0)[1], "identidade_incerta")
        self.assertEqual(decidir_exibicao(150.0, True, 50.0)[1], "acima_100")


if __name__ == "__main__":
    unittest.main()
