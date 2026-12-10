"""Partida inventada, no formato do StatsBomb Open Data, para testar sem rede.

Os nomes, as posições e os valores de xG foram escolhidos à mão; não vêm da StatsBomb.
"""


def chute(minuto, periodo, time, jogador_id, x, y, xg, resultado, parte="Right Foot", tipo="Open Play"):
    return {
        "type": {"name": "Shot"}, "minute": minuto, "second": 0, "period": periodo,
        "team": {"name": time}, "player": {"id": jogador_id, "name": f"Jogador {jogador_id}"},
        "location": [x, y],
        "shot": {"statsbomb_xg": xg, "outcome": {"name": resultado},
                 "body_part": {"name": parte}, "type": {"name": tipo}},
    }


def partida():
    meta = {
        "match_id": 1, "match_date": "2030-01-01",
        "competition_stage": {"name": "Final"},
        "home_team": {"home_team_name": "Time A"},
        "away_team": {"away_team_name": "Time B"},
        "home_score": 2, "away_score": 1,
    }
    eventos = [
        {"type": {"name": "Pass"}, "period": 1, "team": {"name": "Time A"}},
        chute(10, 1, "Time A", 1, 108.0, 40.0, 0.78349, "Goal", tipo="Penalty"),
        chute(30, 1, "Time A", 2, 100.0, 30.0, 0.05, "Saved"),
        chute(50, 2, "Time B", 3, 114.0, 40.0, 0.4, "Off T", parte="Head"),
        {"type": {"name": "Own Goal For"}, "period": 2, "team": {"name": "Time A"}},
        chute(95, 3, "Time B", 3, 110.0, 50.0, 0.25, "Goal", parte="Left Foot"),
        chute(121, 5, "Time A", 1, 108.0, 40.0, 0.78, "Goal", tipo="Penalty"),  # disputa de pênaltis
    ]
    lineups = [{"lineup": [{"player_id": 1, "player_name": "Jogador Um da Silva", "player_nickname": "Um"},
                           {"player_id": 2, "player_name": "Jogador Dois", "player_nickname": None}]},
               {"lineup": [{"player_id": 3, "player_name": "Jogador Três", "player_nickname": "Três"}]}]
    return meta, eventos, lineups
