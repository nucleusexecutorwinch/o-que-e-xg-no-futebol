"""Testes sem rede, sobre uma partida inventada (tests/fixture.py).

    python3 -m unittest discover -s tests
"""

import os
import sys
import unittest

AQUI = os.path.dirname(__file__)
sys.path.insert(0, os.path.join(AQUI, "..", "scripts"))
sys.path.insert(0, AQUI)
import build_data  # noqa: E402
import fixture  # noqa: E402
import resumo  # noqa: E402

P = build_data.montar_partida(*fixture.partida())


class TestMontarPartida(unittest.TestCase):
    def test_disputa_de_penaltis_fica_de_fora(self):
        self.assertEqual(len(P["chutes"]), 4)
        self.assertTrue(all(c["per"] < 5 for c in P["chutes"]))

    def test_campos(self):
        c = P["chutes"][0]
        self.assertEqual((c["jogador"], c["lado"], c["tipo"], c["resultado"], c["xg"]),
                         ("Um", "m", "pênalti", "gol", 0.7835))
        self.assertEqual(P["chutes"][1]["jogador"], "Jogador Dois")  # sem apelido
        self.assertEqual(P["chutes"][2]["parte"], "cabeça")
        self.assertEqual(P["fase"], "Final")
        self.assertEqual((P["mandante"], P["visitante"]), ("Time A", "Time B"))

    def test_gol_contra_conta_no_placar(self):
        self.assertEqual(P["gols_contra"], [1, 0])
        gols = [resumo.resumo_time(P, lado)["gols"] for lado in ("m", "v")]
        self.assertEqual(gols, P["placar"])


class TestResumo(unittest.TestCase):
    def test_distancia(self):
        self.assertAlmostEqual(resumo.distancia({"x": 108, "y": 40}), 12.0)
        self.assertAlmostEqual(resumo.distancia({"x": 100, "y": 25}), 25.0)

    def test_distribuicao(self):
        self.assertEqual(resumo.distribuicao_gols([0.5, 0.5]), [0.25, 0.5, 0.25])
        d = resumo.distribuicao_gols([0.1, 0.2, 0.3])
        self.assertAlmostEqual(sum(d), 1.0, places=12)
        self.assertAlmostEqual(d[0], 0.9 * 0.8 * 0.7)

    def test_pelo_menos_ignora_gol_contra(self):
        r = resumo.resumo_time(P, "m")  # 1 gol em chute + 1 gol contra
        self.assertEqual(r["gols"], 2)
        self.assertAlmostEqual(resumo.pelo_menos(r), 1 - (1 - 0.7835) * (1 - 0.05))

    def test_fatores_sem_penalti(self):
        f = {(a, b): n for a, b, n, m, g in resumo.por_fator(P["chutes"])}
        self.assertEqual(f[("parte do corpo", "cabeça")], 1)
        self.assertEqual(sum(n for (a, b), n in f.items() if a == "distância"), 3)


if __name__ == "__main__":
    unittest.main()
