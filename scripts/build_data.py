"""Gera data/partidas.json a partir do StatsBomb Open Data.

Os dados não ficam no repositório (data/ está no .gitignore): o acordo de uso da
StatsBomb não permite redistribuí-los. A página baixa os mesmos arquivos direto do
GitHub da StatsBomb; este script serve para ter o JSON localmente e rodar
scripts/resumo.py.

Uso:
    python3 scripts/build_data.py                 # baixa do GitHub da StatsBomb
    python3 scripts/build_data.py --fonte PASTA   # le arquivos ja baixados

Na pasta local o script espera events/<id>.json, lineups/<id>.json e
matches/43/106.json, a mesma estrutura de data/ no repositorio da StatsBomb.
So a biblioteca padrao do Python.
"""

import argparse
import json
import os
import sys
import urllib.request

BASE = "https://raw.githubusercontent.com/hudl/open-data/master/data"
COMPETICAO, TEMPORADA = 43, 106  # Copa do Mundo FIFA 2022

PARTIDAS = [3857258, 3869253, 3869420, 3869685, 3857300]

TIMES = {
    "Brazil": "Brasil", "Serbia": "Sérvia", "South Korea": "Coreia do Sul",
    "Croatia": "Croácia", "Argentina": "Argentina", "France": "França",
    "Saudi Arabia": "Arábia Saudita",
}
FASES = {
    "Group Stage": "Fase de grupos", "Round of 16": "Oitavas de final",
    "Quarter-finals": "Quartas de final", "Semi-finals": "Semifinal",
    "Final": "Final",
}
RESULTADO = {
    "Goal": "gol", "Saved": "defendido", "Saved to Post": "defendido",
    "Off T": "fora", "Wayward": "fora", "Saved Off Target": "fora",
    "Post": "trave", "Blocked": "bloqueado",
}
PARTE = {"Right Foot": "pé direito", "Left Foot": "pé esquerdo",
         "Head": "cabeça", "Other": "outra"}
TIPO = {"Open Play": "jogo corrido", "Penalty": "pênalti",
        "Free Kick": "falta", "Corner": "escanteio", "Kick Off": "saída"}


def carregar(fonte, caminho):
    if fonte:
        with open(os.path.join(fonte, caminho), encoding="utf-8") as f:
            return json.load(f)
    with urllib.request.urlopen(f"{BASE}/{caminho}", timeout=60) as r:
        return json.load(r)


def apelidos(lineups):
    nomes = {}
    for time in lineups:
        for j in time["lineup"]:
            nomes[j["player_id"]] = j.get("player_nickname") or j["player_name"]
    return nomes


def montar_partida(meta, eventos, lineups):
    mandante = meta["home_team"]["home_team_name"]
    nomes = apelidos(lineups)
    chutes, gols_contra = [], {"m": 0, "v": 0}
    for e in eventos:
        if e.get("period", 0) >= 5:  # disputa de pênaltis fica de fora
            continue
        nome = e["type"]["name"]
        if nome == "Own Goal For":
            gols_contra["m" if e["team"]["name"] == mandante else "v"] += 1
        if nome != "Shot":
            continue
        s = e["shot"]
        chutes.append({
            "min": e["minute"], "seg": e["second"], "per": e["period"],
            "lado": "m" if e["team"]["name"] == mandante else "v",
            "jogador": nomes.get(e["player"]["id"], e["player"]["name"]),
            "x": e["location"][0], "y": e["location"][1],
            "xg": round(s["statsbomb_xg"], 4),
            "resultado": RESULTADO[s["outcome"]["name"]],
            "parte": PARTE.get(s["body_part"]["name"], "outra"),
            "tipo": TIPO.get(s["type"]["name"], s["type"]["name"]),
            "primeira": bool(s.get("first_time", False)),
        })
    return {
        "id": meta["match_id"],
        "data": meta["match_date"],
        "fase": FASES.get(meta["competition_stage"]["name"], meta["competition_stage"]["name"]),
        "mandante": TIMES.get(mandante, mandante),
        "visitante": TIMES.get(meta["away_team"]["away_team_name"], meta["away_team"]["away_team_name"]),
        "placar": [meta["home_score"], meta["away_score"]],
        "gols_contra": [gols_contra["m"], gols_contra["v"]],
        "chutes": chutes,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fonte", help="pasta local com a estrutura data/ da StatsBomb")
    ap.add_argument("--saida", default=os.path.join(
        os.path.dirname(__file__), "..", "data", "partidas.json"))
    args = ap.parse_args()

    metas = {m["match_id"]: m for m in carregar(args.fonte, f"matches/{COMPETICAO}/{TEMPORADA}.json")}
    partidas = []
    for pid in PARTIDAS:
        partidas.append(montar_partida(
            metas[pid],
            carregar(args.fonte, f"events/{pid}.json"),
            carregar(args.fonte, f"lineups/{pid}.json"),
        ))
    saida = {
        "fonte": "StatsBomb Open Data, https://github.com/statsbomb/open-data",
        "competicao": "Copa do Mundo FIFA 2022",
        "coordenadas": "campo StatsBomb de 120 x 80, cada time ataca da esquerda para a direita",
        "partidas": partidas,
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.saida)), exist_ok=True)
    with open(args.saida, "w", encoding="utf-8") as f:
        json.dump(saida, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    total = sum(len(p["chutes"]) for p in partidas)
    print(f"{len(partidas)} partidas, {total} chutes -> {os.path.normpath(args.saida)}")


if __name__ == "__main__":
    sys.exit(main())
