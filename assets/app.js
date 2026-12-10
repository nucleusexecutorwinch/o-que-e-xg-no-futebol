/* global d3, XG, SB */
(function () {
  "use strict";

  var ESCALA = 10; // 1 jarda = 10 unidades do SVG (campo de 120 x 80)
  var mapa = d3.select("#mapa");
  var linha = d3.select("#acumulado");
  var seletor = document.getElementById("partida");
  var semPen = document.getElementById("sem-penaltis");
  var detalhe = document.getElementById("detalhe");
  var atual;

  function desenharCampo() {
    var g = mapa.append("g").attr("class", "linhas");
    g.append("rect").attr("x", 0).attr("y", 0).attr("width", 1200).attr("height", 800).attr("class", "gramado");
    g.append("line").attr("x1", 600).attr("x2", 600).attr("y1", 0).attr("y2", 800);
    g.append("circle").attr("cx", 600).attr("cy", 400).attr("r", 100);
    g.append("circle").attr("cx", 600).attr("cy", 400).attr("r", 4).attr("class", "ponto");
    [0, 1].forEach(function (lado) {
      function x(v) { return lado ? 1200 - v * ESCALA : v * ESCALA; }
      function ret(x0, x1, y0, y1) {
        g.append("rect").attr("x", Math.min(x(x0), x(x1))).attr("y", y0 * ESCALA)
          .attr("width", Math.abs(x(x1) - x(x0))).attr("height", (y1 - y0) * ESCALA);
      }
      ret(0, 18, 18, 62);
      ret(0, 6, 30, 50);
      g.append("circle").attr("cx", x(12)).attr("cy", 400).attr("r", 4).attr("class", "ponto");
      g.append("line").attr("class", "gol").attr("x1", x(0)).attr("x2", x(0)).attr("y1", 360).attr("y2", 440);
    });
    mapa.append("g").attr("class", "chutes");
  }

  function rotuloTime(p, lado) { return lado === "m" ? p.mandante : p.visitante; }

  function textoChute(p, c) {
    return c.min + "' " + rotuloTime(p, c.lado) + ", " + c.jogador + ": xG " + XG.formatarXg(c.xg) +
      ", " + c.tipo + ", " + c.parte + ", " + Math.round(XG.distancia(c)) + " jd do gol, " + c.resultado;
  }

  function mostrar(p, c) {
    detalhe.innerHTML = "";
    var forte = document.createElement("strong");
    forte.textContent = "xG " + XG.formatarXg(c.xg);
    var info = document.createElement("p");
    info.appendChild(forte);
    info.appendChild(document.createTextNode(" " + c.min + "' " + c.jogador + " (" + rotuloTime(p, c.lado) + ")"));
    var extra = document.createElement("p");
    extra.textContent = c.tipo + ", " + c.parte + (c.primeira ? ", de primeira" : "") + ", " +
      Math.round(XG.distancia(c)) + " jardas do centro do gol. Resultado: " + c.resultado + ".";
    detalhe.appendChild(info);
    detalhe.appendChild(extra);
  }

  function desenharPlacar(p, chutes) {
    var r = XG.resumo({ chutes: chutes, mandante: p.mandante, visitante: p.visitante, gols_contra: p.gols_contra });
    var el = document.getElementById("placar");
    el.innerHTML = "";
    r.forEach(function (t, i) {
      var bloco = document.createElement("div");
      bloco.className = "time " + (i === 0 ? "mandante" : "visitante");
      bloco.innerHTML = '<span class="nome"></span><span class="num"><b></b> <i></i></span><span class="num"><b></b> xG</span><span class="num"><b></b> <i></i></span>';
      bloco.querySelector(".nome").textContent = t.time;
      var bs = bloco.querySelectorAll("b");
      bs[0].textContent = t.gols;
      bs[1].textContent = XG.formatarXg(t.xg);
      bs[2].textContent = t.chutes;
      var is = bloco.querySelectorAll("i");
      is[0].textContent = t.gols === 1 ? "gol" : "gols";
      is[1].textContent = t.chutes === 1 ? "chute" : "chutes";
      el.appendChild(bloco);
    });
    var sub = document.createElement("p");
    sub.className = "fase";
    sub.textContent = p.fase + ", " + p.data.split("-").reverse().join("/") +
      (p.placar[0] === p.placar[1] && p.fase !== "Fase de grupos" ? ". Decidido nos pênaltis, que não entram no mapa." : "");
    el.appendChild(sub);
  }

  function desenharChutes(p, chutes) {
    var raio = function (xg) { return Math.max(5, Math.sqrt(xg) * 48); };
    var sel = mapa.select(".chutes").selectAll("circle")
      .data(chutes.slice().sort(function (a, b) { return b.xg - a.xg; }), function (c) { return c.per + "-" + c.min + "-" + c.seg + "-" + c.jogador; });
    sel.exit().remove();
    sel.enter().append("circle")
      .attr("tabindex", 0)
      .on("mouseenter focus click", function (ev, c) { mostrar(atual, c); })
      .merge(sel)
      .attr("class", function (c) { return (c.lado === "m" ? "mandante" : "visitante") + (c.resultado === "gol" ? " gol" : ""); })
      .attr("cx", function (c) { return XG.posicaoNoMapa(c).x * ESCALA; })
      .attr("cy", function (c) { return XG.posicaoNoMapa(c).y * ESCALA; })
      .attr("r", function (c) { return raio(c.xg); })
      .attr("aria-label", function (c) { return textoChute(p, c); });
    mapa.select(".chutes").selectAll("circle").sort(function (a, b) { return b.xg - a.xg; });
  }

  function desenharLinha(p, chutes) {
    linha.selectAll("*").remove();
    var fim = d3.max(p.chutes, function (c) { return c.per; }) >= 3 ? 120 : 90;
    var m = { t: 20, r: 30, b: 40, l: 50 };
    var series = ["m", "v"].map(function (lado) {
      return { lado: lado, pontos: XG.xgAcumulado(chutes.filter(function (c) { return c.lado === lado; }), fim + 5) };
    });
    var maxY = d3.max(series, function (s) { return d3.max(s.pontos, function (pt) { return pt.xg; }); }) || 1;
    var x = d3.scaleLinear().domain([0, fim + 5]).range([m.l, 1200 - m.r]);
    var y = d3.scaleLinear().domain([0, Math.max(1, maxY)]).nice().range([360 - m.b, m.t]);
    linha.append("g").attr("class", "eixo").attr("transform", "translate(0," + (360 - m.b) + ")")
      .call(d3.axisBottom(x).tickValues(fim === 120 ? [0, 15, 30, 45, 60, 75, 90, 105, 120] : [0, 15, 30, 45, 60, 75, 90]).tickFormat(function (d) { return d + "'"; }));
    linha.append("g").attr("class", "eixo").attr("transform", "translate(" + m.l + ",0)")
      .call(d3.axisLeft(y).ticks(5).tickFormat(function (d) { return XG.formatarXg(d).replace(",00", ""); }));
    series.forEach(function (s) {
      var cls = s.lado === "m" ? "mandante" : "visitante";
      linha.append("path").datum(s.pontos).attr("class", "curva " + cls)
        .attr("d", d3.line().x(function (pt) { return x(pt.t); }).y(function (pt) { return y(pt.xg); }));
      linha.selectAll(null).data(s.pontos.filter(function (pt) { return pt.chute && pt.chute.resultado === "gol"; }))
        .enter().append("circle").attr("class", "marca " + cls).attr("r", 7)
        .attr("cx", function (pt) { return x(pt.t); }).attr("cy", function (pt) { return y(pt.xg); })
        .append("title").text(function (pt) { return pt.chute.min + "' gol de " + pt.chute.jogador; });
      var ultimo = s.pontos[s.pontos.length - 1];
      linha.append("text").attr("class", "rotulo " + cls).attr("x", x(ultimo.t) - 4).attr("y", y(ultimo.xg) - 8)
        .attr("text-anchor", "end").text(rotuloTime(p, s.lado) + " " + XG.formatarXg(ultimo.xg));
    });
  }

  function desenharTabela(p, chutes) {
    var corpo = d3.select("#tabela tbody");
    corpo.selectAll("tr").remove();
    var ordem = chutes.slice().sort(function (a, b) { return a.per - b.per || XG.minutoCorrido(a) - XG.minutoCorrido(b); });
    var tr = corpo.selectAll("tr").data(ordem).enter().append("tr").attr("class", function (c) { return c.resultado === "gol" ? "linha-gol" : null; });
    tr.selectAll("td").data(function (c) {
      return [c.min + "'", rotuloTime(p, c.lado), c.jogador, c.tipo, c.parte, Math.round(XG.distancia(c)) + " jd", XG.formatarXg(c.xg), c.resultado];
    }).enter().append("td").text(function (v) { return v; });
  }

  var metas = [], cache = {};
  var status = document.getElementById("status");
  var painel = document.querySelector(".painel");

  function avisar(texto, erro, tentar) {
    status.innerHTML = "";
    status.className = "status" + (erro ? " erro" : "");
    if (!texto) { status.hidden = true; return; }
    status.hidden = false;
    var p = document.createElement("p");
    p.textContent = texto;
    status.appendChild(p);
    if (tentar) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = "Tentar de novo";
      b.addEventListener("click", tentar);
      status.appendChild(b);
    }
  }

  function desenhar() {
    var p = atual;
    if (!p) return;
    var chutes = XG.filtrar(p.chutes, { semPenaltis: semPen.checked });
    desenharPlacar(p, chutes);
    desenharChutes(p, chutes);
    desenharLinha(p, chutes);
    desenharTabela(p, chutes);
    detalhe.innerHTML = "<p>Passe o mouse, toque ou use Tab num círculo para ver o chute.</p>";
  }

  // Sem dados da partida escolhida, nada do jogo anterior fica na tela.
  function limpar() {
    atual = null;
    document.getElementById("placar").innerHTML = "";
    mapa.select(".chutes").selectAll("circle").remove();
    linha.selectAll("*").remove();
    d3.select("#tabela tbody").selectAll("tr").remove();
    detalhe.innerHTML = "";
  }

  function trocarPartida() {
    var meta = metas[+seletor.value];
    var id = meta.match_id;
    if (cache[id]) {
      atual = cache[id];
      avisar("");
      painel.classList.remove("carregando");
      painel.removeAttribute("aria-busy");
      desenhar();
      return;
    }
    painel.setAttribute("aria-busy", "true");
    painel.classList.add("carregando");
    avisar("Baixando os eventos desta partida do StatsBomb Open Data (3 a 4 MB)...");
    SB.carregarPartida(meta, fetch.bind(window))
      .then(function (p) {
        cache[id] = p;
        if (metas[+seletor.value].match_id !== id) return; // o leitor já trocou de jogo
        atual = p;
        painel.classList.remove("carregando");
        painel.removeAttribute("aria-busy");
        avisar("");
        desenhar();
      })
      .catch(function (e) {
        if (metas[+seletor.value].match_id !== id) return;
        painel.classList.remove("carregando");
        painel.removeAttribute("aria-busy");
        limpar();
        avisar("Não foi possível baixar os dados desta partida do GitHub da StatsBomb (" + e.message +
          "). Confira a conexão e tente de novo.", true, trocarPartida);
      });
  }

  function iniciar() {
    avisar("Carregando a lista de partidas do StatsBomb Open Data...");
    SB.carregarLista(fetch.bind(window))
      .then(function (ms) {
        metas = ms;
        seletor.innerHTML = "";
        ms.forEach(function (m, i) {
          var o = document.createElement("option");
          o.value = i;
          o.textContent = SB.TIMES[m.home_team.home_team_name] + " " + m.home_score + " x " + m.away_score + " " +
            SB.TIMES[m.away_team.away_team_name] + " (" + SB.FASES[m.competition_stage.name] + ")";
          seletor.appendChild(o);
        });
        seletor.disabled = false;
        trocarPartida();
      })
      .catch(function (e) {
        avisar("Não foi possível baixar a lista de partidas do GitHub da StatsBomb (" + e.message +
          "). Confira a conexão e tente de novo.", true, iniciar);
      });
  }

  desenharCampo();
  seletor.addEventListener("change", trocarPartida);
  semPen.addEventListener("change", desenhar);
  iniciar();
})();
