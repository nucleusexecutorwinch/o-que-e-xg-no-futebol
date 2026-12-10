// Lê os arquivos do StatsBomb Open Data e devolve só os chutes de cada partida.
// Mesma lógica de scripts/build_data.py. Roda no navegador (window.SB) e no Node.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.SB = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // O repositório statsbomb/open-data hoje fica em hudl/open-data. O raw dos dois
  // endereços responde 200 com Access-Control-Allow-Origin: *, sem redirecionar.
  var BASE = "https://raw.githubusercontent.com/hudl/open-data/master/data";
  var COMPETICAO = 43, TEMPORADA = 106; // Copa do Mundo FIFA 2022
  var PARTIDAS = [3857258, 3869253, 3869420, 3869685, 3857300];

  var TIMES = {
    "Brazil": "Brasil", "Serbia": "Sérvia", "South Korea": "Coreia do Sul",
    "Croatia": "Croácia", "Argentina": "Argentina", "France": "França",
    "Saudi Arabia": "Arábia Saudita",
  };
  var FASES = {
    "Group Stage": "Fase de grupos", "Round of 16": "Oitavas de final",
    "Quarter-finals": "Quartas de final", "Semi-finals": "Semifinal", "Final": "Final",
  };
  var RESULTADO = {
    "Goal": "gol", "Saved": "defendido", "Saved to Post": "defendido",
    "Off T": "fora", "Wayward": "fora", "Saved Off Target": "fora",
    "Post": "trave", "Blocked": "bloqueado",
  };
  var PARTE = { "Right Foot": "pé direito", "Left Foot": "pé esquerdo", "Head": "cabeça", "Other": "outra" };
  var TIPO = { "Open Play": "jogo corrido", "Penalty": "pênalti", "Free Kick": "falta", "Corner": "escanteio", "Kick Off": "saída" };

  function arred4(v) { return Math.round(v * 1e4) / 1e4; }

  function apelidos(lineups) {
    var nomes = {};
    lineups.forEach(function (time) {
      time.lineup.forEach(function (j) { nomes[j.player_id] = j.player_nickname || j.player_name; });
    });
    return nomes;
  }

  function montarPartida(meta, eventos, lineups) {
    var mandante = meta.home_team.home_team_name;
    var nomes = apelidos(lineups);
    var chutes = [], contra = { m: 0, v: 0 };
    eventos.forEach(function (e) {
      if ((e.period || 0) >= 5) return; // disputa de pênaltis fica de fora
      var lado = e.team && e.team.name === mandante ? "m" : "v";
      if (e.type.name === "Own Goal For") contra[lado] += 1;
      if (e.type.name !== "Shot") return;
      var s = e.shot;
      chutes.push({
        min: e.minute, seg: e.second, per: e.period, lado: lado,
        jogador: nomes[e.player.id] || e.player.name,
        x: e.location[0], y: e.location[1],
        xg: arred4(s.statsbomb_xg),
        resultado: RESULTADO[s.outcome.name],
        parte: PARTE[s.body_part.name] || "outra",
        tipo: TIPO[s.type.name] || s.type.name,
        primeira: !!s.first_time,
      });
    });
    return {
      id: meta.match_id, data: meta.match_date,
      fase: FASES[meta.competition_stage.name] || meta.competition_stage.name,
      mandante: TIMES[mandante] || mandante,
      visitante: TIMES[meta.away_team.away_team_name] || meta.away_team.away_team_name,
      placar: [meta.home_score, meta.away_score],
      gols_contra: [contra.m, contra.v],
      chutes: chutes,
    };
  }

  function baixarJson(url, buscar) {
    return buscar(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " em " + url);
      return r.json();
    });
  }

  // Lista das partidas (metadados) a partir do arquivo de jogos da temporada.
  function carregarLista(buscar) {
    return baixarJson(BASE + "/matches/" + COMPETICAO + "/" + TEMPORADA + ".json", buscar).then(function (ms) {
      var porId = {};
      ms.forEach(function (m) { porId[m.match_id] = m; });
      return PARTIDAS.map(function (id) {
        if (!porId[id]) throw new Error("partida " + id + " não encontrada no StatsBomb Open Data");
        return porId[id];
      });
    });
  }

  function carregarPartida(meta, buscar) {
    var id = meta.match_id;
    return Promise.all([
      baixarJson(BASE + "/events/" + id + ".json", buscar),
      baixarJson(BASE + "/lineups/" + id + ".json", buscar),
    ]).then(function (r) { return montarPartida(meta, r[0], r[1]); });
  }

  return {
    BASE: BASE, PARTIDAS: PARTIDAS, TIMES: TIMES, FASES: FASES,
    montarPartida: montarPartida, carregarLista: carregarLista, carregarPartida: carregarPartida,
  };
});
