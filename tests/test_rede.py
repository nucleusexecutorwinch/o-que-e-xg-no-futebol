"""Baixa as cinco partidas do StatsBomb Open Data e confere os números do README.

Sem rede, os testes são pulados. Os arquivos vão para uma pasta temporária e
são apagados no fim.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
import urllib.request

AQUI = os.path.dirname(__file__)
sys.path.insert(0, os.path.join(AQUI, "..", "scripts"))
import build_data  # noqa: E402
import resumo  # noqa: E402


def tem_rede():
    try:
        urllib.request.urlopen(f"{build_data.BASE}/matches/43/106.json", timeout=15).close()
        return True
    except OSError:
        return False


@unittest.skipUnless(tem_rede(), "sem acesso a raw.githubusercontent.com")
class TestNumerosDoReadme(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        saida = os.path.join(cls.tmp.name, "partidas.json")
        subprocess.run([sys.executable, os.path.join(AQUI, "..", "scripts", "build_data.py"),
                        "--saida", saida], check=True, capture_output=True)
        cls.dados = resumo.carregar(saida)
        cls.por_id = {p["id"]: p for p in cls.dados["partidas"]}
        cls.chutes = [c for p in cls.dados["partidas"] for c in p["chutes"]]

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_tamanho(self):
        self.assertEqual(len(self.dados["partidas"]), 5)
        self.assertEqual(len(self.chutes), 131)

    def test_placar_bate_com_os_gols(self):
        for p in self.dados["partidas"]:
            gols = [resumo.resumo_time(p, lado)["gols"] for lado in ("m", "v")]
            self.assertEqual(gols, p["placar"], p["id"])

    def test_tabela_de_partidas(self):
        esperado = {
            3857258: ((23, 2.12, 2, 0.673), (5, 0.16, 0, 1.0)),
            3869253: ((18, 3.26, 4, 0.412), (8, 0.34, 1, 0.303)),
            3869420: ((9, 0.63, 1, 0.491), (20, 1.82, 1, 0.875)),
            3869685: ((20, 2.76, 3, 0.554), (10, 2.27, 3, 0.380)),
            3857300: ((15, 2.49, 1, 0.976), (3, 0.15, 2, 0.007)),
        }
        for pid, alvo in esperado.items():
            for lado, a in zip(("m", "v"), alvo):
                r = resumo.resumo_time(self.por_id[pid], lado)
                self.assertEqual((r["chutes"], r["xg"], r["gols"], round(resumo.pelo_menos(r), 3)), a, pid)

    def test_penaltis(self):
        self.assertEqual({c["xg"] for c in self.chutes if c["tipo"] == "pênalti"}, {0.7835})
        self.assertEqual(sum(c["tipo"] == "pênalti" for c in self.chutes), 5)

    def test_fatores(self):
        f = {(a, b): (n, m, g) for a, b, n, m, g in resumo.por_fator(self.chutes)}
        self.assertEqual(f[("distância", "até 12 jd")], (30, 0.195, 6))
        self.assertEqual(f[("distância", "12 a 18 jd")], (35, 0.124, 4))
        self.assertEqual(f[("distância", "mais de 18 jd")], (61, 0.032, 3))
        self.assertEqual(f[("parte do corpo", "cabeça")], (15, 0.091, 0))
        self.assertEqual(f[("parte do corpo", "pé")], (109, 0.09, 13))
        self.assertEqual(f[("tipo de chute", "falta ou escanteio direto")], (6, 0.033, 0))
        cab = max(resumo.distancia(c) for c in self.chutes if c["parte"] == "cabeça")
        self.assertLess(cab, 13)

    def test_final_e_croacia(self):
        final = self.por_id[3869685]
        sem_pen = [round(sum(c["xg"] for c in final["chutes"] if c["lado"] == lado and c["tipo"] != "pênalti"), 2)
                   for lado in ("m", "v")]
        self.assertEqual(sem_pen, [1.97, 0.71])
        cro = self.por_id[3869420]
        t90 = [round(sum(c["xg"] for c in cro["chutes"] if c["lado"] == lado and c["per"] <= 2), 2)
               for lado in ("m", "v")]
        self.assertEqual(t90, [0.40, 1.06])


if __name__ == "__main__":
    unittest.main()
