// node --test tests/xg.test.js
// Parte sem rede usa uma partida inventada; a parte com rede baixa os dados da
// StatsBomb e é pulada se raw.githubusercontent.com não responder.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const XG = require("../assets/xg.js");
const SB = require("../assets/statsbomb.js");

function chute(min, per, time, id, x, y, xg, resultado, parte = "Right Foot", tipo = "Open Play") {
  return {
    type: { name: "Shot" }, minute: min, second: 0, period: per, team: { name: time },
    player: { id, name: "Jogador " + id }, location: [x, y],
    shot: { statsbomb_xg: xg, outcome: { name: resultado }, body_part: { name: parte }, type: { name: tipo } },
  };
}

// Mesma partida inventada de tests/fixture.py (valores escolhidos à mão).
const meta = {
  match_id: 1, match_date: "2030-01-01", competition_stage: { name: "Final" },
  home_team: { home_team_name: "Time A" }, away_team: { away_team_name: "Time B" },
  home_score: 2, away_score: 1,
};
const eventos = [
  { type: { name: "Pass" }, period: 1, team: { name: "Time A" } },
  chute(10, 1, "Time A", 1, 108, 40, 0.78349, "Goal", "Right Foot", "Penalty"),
  chute(30, 1, "Time A", 2, 100, 30, 0.05, "Saved"),
  chute(50, 2, "Time B", 3, 114, 40, 0.4, "Off T", "Head"),
  { type: { name: "Own Goal For" }, period: 2, team: { name: "Time A" } },
  chute(95, 3, "Time B", 3, 110, 50, 0.25, "Goal", "Left Foot"),
  chute(121, 5, "Time A", 1, 108, 40, 0.78, "Goal", "Right Foot", "Penalty"),
];
const lineups = [
  { lineup: [{ player_id: 1, player_name: "Jogador Um da Silva", player_nickname: "Um" },
             { player_id: 2, player_name: "Jogador Dois", player_nickname: null }] },
  { lineup: [{ player_id: 3, player_name: "Jogador Três", player_nickname: "Três" }] },
];
const P = SB.montarPartida(meta, eventos, lineups);

test("montarPartida: tira a disputa de pênaltis e conta gol contra", () => {
  assert.strictEqual(P.chutes.length, 4);
  assert.deepStrictEqual(P.gols_contra, [1, 0]);
  assert.deepStrictEqual(XG.resumo(P).map((t) => t.gols), [2, 1]);
  assert.deepStrictEqual([P.chutes[0].jogador, P.chutes[0].tipo, P.chutes[0].xg], ["Um", "pênalti", 0.7835]);
  assert.strictEqual(P.chutes[1].jogador, "Jogador Dois");
});

test("filtro sem pênaltis", () => {
  const r = XG.resumo(P, { semPenaltis: true });
  assert.deepStrictEqual(r.map((t) => t.chutes), [1, 2]);
  assert.strictEqual(XG.formatarXg(r[1].xg), "0,65");
});

test("visitante é espelhado no mapa e pênalti fica a 12 jardas", () => {
  assert.deepStrictEqual(XG.posicaoNoMapa({ lado: "m", x: 108, y: 40 }), { x: 108, y: 40 });
  assert.deepStrictEqual(XG.posicaoNoMapa({ lado: "v", x: 108, y: 30 }), { x: 12, y: 50 });
  assert.strictEqual(XG.distancia(P.chutes[0]), 12);
});

test("distribuição de gols", () => {
  assert.deepStrictEqual(XG.distribuicaoGols([0.5, 0.5]), [0.25, 0.5, 0.25]);
  const d = XG.distribuicaoGols([0.1, 0.2, 0.3]);
  assert.ok(Math.abs(d.reduce((a, b) => a + b, 0) - 1) < 1e-12);
});

test("curva acumulada não volta no tempo", () => {
  const cs = [{ per: 2, min: 93, seg: 0, xg: 0.2 }, { per: 3, min: 91, seg: 0, xg: 0.3 }];
  const pts = XG.xgAcumulado(cs, 125);
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i].t >= pts[i - 1].t);
  assert.ok(Math.abs(pts[pts.length - 1].xg - 0.5) < 1e-12);
});

test("dados reais: números do README e mesma saída do build_data.py", async (t) => {
  let metas;
  try {
    metas = await SB.carregarLista(fetch);
  } catch (e) {
    t.skip("sem acesso a raw.githubusercontent.com: " + e.message);
    return;
  }
  const partidas = [];
  for (const m of metas) partidas.push(await SB.carregarPartida(m, fetch));
  const linhas = partidas.map((p) => XG.resumo(p).map((r) => [r.time, r.chutes, XG.formatarXg(r.xg), r.gols]));
  assert.deepStrictEqual(linhas, [
    [["Brasil", 23, "2,12", 2], ["Sérvia", 5, "0,16", 0]],
    [["Brasil", 18, "3,26", 4], ["Coreia do Sul", 8, "0,34", 1]],
    [["Croácia", 9, "0,63", 1], ["Brasil", 20, "1,82", 1]],
    [["Argentina", 20, "2,76", 3], ["França", 10, "2,27", 3]],
    [["Argentina", 15, "2,49", 1], ["Arábia Saudita", 3, "0,15", 2]],
  ]);
  const final = XG.resumo(partidas[3], { semPenaltis: true });
  assert.deepStrictEqual(final.map((r) => XG.formatarXg(r.xg)), ["1,97", "0,71"]);

  // O JSON do script Python tem de ser igual ao que a página monta no navegador.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xg-"));
  const saida = path.join(tmp, "partidas.json");
  try {
    execFileSync("python3", [path.join(__dirname, "..", "scripts", "build_data.py"), "--saida", saida]);
  } catch (e) {
    t.diagnostic("python3 indisponível, comparação com build_data.py pulada");
    return;
  } finally {
    if (!fs.existsSync(saida)) fs.rmSync(tmp, { recursive: true, force: true });
  }
  const py = JSON.parse(fs.readFileSync(saida, "utf8"));
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.deepStrictEqual(partidas, py.partidas);
});
