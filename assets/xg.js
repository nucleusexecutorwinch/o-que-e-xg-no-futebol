// Funções puras do mapa de chutes. Rodam no navegador (window.XG) e no Node (require).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.XG = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Campo StatsBomb: 120 x 80 jardas, gol adversário em x = 120, centro em y = 40.
  var COMPRIMENTO = 120, LARGURA = 80;

  // Cada time ataca da esquerda para a direita nos dados. No mapa, o mandante
  // ataca para a direita e o visitante é espelhado para atacar para a esquerda.
  function posicaoNoMapa(chute) {
    if (chute.lado === "m") return { x: chute.x, y: chute.y };
    return { x: COMPRIMENTO - chute.x, y: LARGURA - chute.y };
  }

  function distancia(chute) {
    return Math.hypot(COMPRIMENTO - chute.x, LARGURA / 2 - chute.y);
  }

  function filtrar(chutes, opcoes) {
    opcoes = opcoes || {};
    return chutes.filter(function (c) {
      if (opcoes.semPenaltis && c.tipo === "pênalti") return false;
      if (opcoes.lado && c.lado !== opcoes.lado) return false;
      return true;
    });
  }

  function somaXg(chutes) {
    return chutes.reduce(function (s, c) { return s + c.xg; }, 0);
  }

  function gols(chutes) {
    return chutes.filter(function (c) { return c.resultado === "gol"; }).length;
  }

  // Probabilidade de 0, 1, 2... gols, com cada chute independente.
  function distribuicaoGols(xgs) {
    var dist = [1];
    xgs.forEach(function (p) {
      var nova = new Array(dist.length + 1).fill(0);
      dist.forEach(function (v, k) {
        nova[k] += v * (1 - p);
        nova[k + 1] += v * p;
      });
      dist = nova;
    });
    return dist;
  }

  // Minuto corrido para o eixo do tempo: o 2º tempo começa em 45, a
  // prorrogação em 90 e 105. Acréscimos ficam no minuto em que aconteceram.
  function minutoCorrido(chute) {
    return chute.min + chute.seg / 60;
  }

  // Pontos de uma curva de xG acumulado: começa em 0 e sobe a cada chute.
  // Um chute nos acréscimos do 2º tempo (93') vem antes de um da prorrogação (91'):
  // o tempo nunca volta, para a curva não andar para trás.
  function xgAcumulado(chutes, fim) {
    var ordenados = chutes.slice().sort(function (a, b) {
      return a.per - b.per || minutoCorrido(a) - minutoCorrido(b);
    });
    var total = 0, pontos = [{ t: 0, xg: 0 }];
    ordenados.forEach(function (c) {
      var t = Math.max(minutoCorrido(c), pontos[pontos.length - 1].t);
      pontos.push({ t: t, xg: total });
      total += c.xg;
      pontos.push({ t: t, xg: total, chute: c });
    });
    pontos.push({ t: Math.max(fim, pontos[pontos.length - 1].t), xg: total });
    return pontos;
  }

  function resumo(partida, opcoes) {
    var base = filtrar(partida.chutes, opcoes);
    return ["m", "v"].map(function (lado, i) {
      var cs = base.filter(function (c) { return c.lado === lado; });
      return {
        time: lado === "m" ? partida.mandante : partida.visitante,
        chutes: cs.length,
        xg: somaXg(cs),
        gols: gols(cs) + (partida.gols_contra ? partida.gols_contra[i] : 0),
        dist: distribuicaoGols(cs.map(function (c) { return c.xg; })),
      };
    });
  }

  function formatarXg(v) {
    return v.toFixed(2).replace(".", ",");
  }

  return {
    posicaoNoMapa: posicaoNoMapa, distancia: distancia, filtrar: filtrar,
    somaXg: somaXg, gols: gols, distribuicaoGols: distribuicaoGols,
    minutoCorrido: minutoCorrido, xgAcumulado: xgAcumulado, resumo: resumo,
    formatarXg: formatarXg,
  };
});
