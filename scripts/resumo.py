"""Resumo de xG por partida e por fator, lido de data/partidas.json.

Uso:
    python3 scripts/build_data.py   # baixa os dados da StatsBomb para data/
    python3 scripts/resumo.py
"""

import json
import math
import os

ARQUIVO = os.path.join(os.path.dirname(__file__), "..", "data", "partidas.json")


def carregar(caminho=ARQUIVO):
    if not os.path.exists(caminho):
        raise SystemExit("data/partidas.json não existe. Gere antes com: python3 scripts/build_data.py")
    with open(caminho, encoding="utf-8") as f:
        return json.load(f)


def distancia(c):
    """Distância em jardas do ponto do chute ao centro do gol (120, 40)."""
    return math.hypot(120 - c["x"], 40 - c["y"])


def distribuicao_gols(xgs):
    """Probabilidade de 0, 1, 2... gols, tratando cada chute como independente."""
    dist = [1.0]
    for p in xgs:
        nova = [0.0] * (len(dist) + 1)
        for k, v in enumerate(dist):
            nova[k] += v * (1 - p)
            nova[k + 1] += v * p
        dist = nova
    return dist


def resumo_time(partida, lado):
    chutes = [c for c in partida["chutes"] if c["lado"] == lado]
    gols = sum(c["resultado"] == "gol" for c in chutes)
    i = 0 if lado == "m" else 1
    return {
        "time": partida["mandante"] if lado == "m" else partida["visitante"],
        "chutes": len(chutes),
        "xg": round(sum(c["xg"] for c in chutes), 2),
        "gols": gols + partida["gols_contra"][i],
        "gc": partida["gols_contra"][i],
        "maior": max(chutes, key=lambda c: c["xg"]),
        "dist": distribuicao_gols([c["xg"] for c in chutes]),
    }


def pelo_menos(r):
    """Chance de marcar pelo menos os gols que o time marcou em chutes (sem gol contra)."""
    return sum(r["dist"][r["gols"] - r.get("gc", 0):])


def media(chutes):
    return sum(c["xg"] for c in chutes) / len(chutes) if chutes else 0.0


def por_fator(chutes):
    """Média de xG por grupo, sem pênaltis (que têm valor quase fixo)."""
    sem_pen = [c for c in chutes if c["tipo"] != "pênalti"]
    grupos = {}

    def add(fator, rotulo, c):
        grupos.setdefault((fator, rotulo), []).append(c)

    for c in sem_pen:
        d = distancia(c)
        faixa = "até 12 jd" if d <= 12 else "12 a 18 jd" if d <= 18 else "mais de 18 jd"
        add("distância", faixa, c)
        if c["parte"] in ("cabeça", "pé direito", "pé esquerdo"):
            add("parte do corpo", "cabeça" if c["parte"] == "cabeça" else "pé", c)
        add("tipo de chute", "falta ou escanteio direto" if c["tipo"] in ("falta", "escanteio") else "jogo corrido", c)
    return [(f, r, len(cs), round(media(cs), 3), sum(c["resultado"] == "gol" for c in cs))
            for (f, r), cs in grupos.items()]


def main():
    dados = carregar()
    todos = [c for p in dados["partidas"] for c in p["chutes"]]
    print(f"{dados['competicao']}: {len(dados['partidas'])} partidas, {len(todos)} chutes\n")
    print(f"{'Partida':<34}{'Time':<16}{'Chutes':>7}{'xG':>7}{'Gols':>6}{'P(>=gols)':>11}  Maior chance")
    for p in dados["partidas"]:
        nome = f"{p['mandante']} {p['placar'][0]}x{p['placar'][1]} {p['visitante']}"
        for lado in ("m", "v"):
            r = resumo_time(p, lado)
            m = r["maior"]
            print(f"{nome:<34}{r['time']:<16}{r['chutes']:>7}{r['xg']:>7.2f}{r['gols']:>6}{pelo_menos(r):>11.1%}"
                  f"  {m['jogador']} {m['xg']:.2f} ({m['tipo']}, {m['resultado']})")
            nome = ""
    for p in dados["partidas"]:
        if any(c["per"] >= 3 for c in p["chutes"]):
            t90 = [sum(c["xg"] for c in p["chutes"] if c["lado"] == lado and c["per"] <= 2)
                   for lado in ("m", "v")]
            print(f"  {p['mandante']} x {p['visitante']}, só os 90 minutos: xG {t90[0]:.2f} x {t90[1]:.2f}")
    pens = [c for c in todos if c["tipo"] == "pênalti"]
    print(f"\nPênaltis em jogo: {len(pens)}, xG de cada um: "
          + ", ".join(sorted({f'{c["xg"]:.4f}' for c in pens})))
    print(f"\n{'Fator (sem pênaltis)':<22}{'Grupo':<27}{'Chutes':>7}{'xG médio':>10}{'Gols':>6}")
    for f, r, n, m, g in sorted(por_fator(todos)):
        print(f"{f:<22}{r:<27}{n:>7}{m:>10.3f}{g:>6}")
    cab = [distancia(c) for c in todos if c["parte"] == "cabeça"]
    pe = sorted(distancia(c) for c in todos
                if c["parte"] in ("pé direito", "pé esquerdo") and c["tipo"] != "pênalti")
    print(f"\nCabeçadas: a mais distante a {max(cab):.1f} jd; chutes de pé sem pênalti: "
          f"mediana de {pe[len(pe) // 2]:.0f} jd")
    final = next(p for p in dados["partidas"] if p["fase"] == "Final")
    print(f"\nFinal: {sum(c['xg'] for c in final['chutes']):.2f} de xG somados, "
          f"{sum(final['placar'])} gols")
    for lado in ("m", "v"):
        r = resumo_time(final, lado)
        d = r["dist"]
        sem_pen = [c["xg"] for c in final["chutes"] if c["lado"] == lado and c["tipo"] != "pênalti"]
        print(f"\nFinal, {r['time']}: xG {r['xg']:.2f} ({sum(sem_pen):.2f} sem pênaltis, "
              f"{len(sem_pen)} chutes), chance de 0 gols {d[0]:.1%}, de 3 ou mais {sum(d[3:]):.1%}")


if __name__ == "__main__":
    main()
