# O que é xG no futebol: mapa de chutes interativo

xG (expected goals, ou gols esperados) é a probabilidade de um chute virar gol, um número entre 0 e 1 que depende de onde e de como a bola foi finalizada. Aqui ele aparece chute a chute, num mapa em D3.js com os 131 chutes de cinco jogos da Copa do Mundo de 2022 e o xG que a StatsBomb atribuiu a cada um.

![O que é xG no futebol: mapa de chutes com o xG de cada finalização](assets/banner.webp)

**Mapa no ar:** [nucleusexecutorwinch.github.io/o-que-e-xg-no-futebol](https://nucleusexecutorwinch.github.io/o-que-e-xg-no-futebol/)

A página é um `index.html` estático, sem build, framework ou servidor próprio. Os dados não ficam neste repositório. Quando você escolhe uma partida, o navegador baixa os eventos dela direto do GitHub da StatsBomb (de 3 a 4 MB por jogo) e separa os chutes ali mesmo, com um aviso de carregamento e uma mensagem de erro com botão "Tentar de novo" se o download falhar.

Atualizado em 10/12/2026.

## Como ler o mapa

Cada círculo é um chute. O tamanho cresce com a raiz quadrada do xG, então um chute de 0,64 aparece com o dobro do raio de um de 0,16. Círculo cheio é gol, só o contorno é chute que não entrou. O mandante, em amarelo, ataca para a direita; o visitante, em branco, ataca para a esquerda.

Ao passar o mouse (ou tocar, ou chegar com Tab) num círculo, o painel junto ao campo mostra minuto, jogador, tipo de chute, parte do corpo, distância até o centro do gol e o resultado. Abaixo do campo há a curva de xG acumulado, que sobe um degrau a cada finalização, e a tabela com todos os chutes da partida.

A caixa "Sem pênaltis" tira as cobranças da soma. Na final, a Argentina cai de 2,76 para 1,97 xG e a França de 2,27 para 0,71, porque três dos seis gols saíram de pênalti.

| Campo de cada chute | O que é |
|---|---|
| `x`, `y` | posição do chute no campo da StatsBomb, de 120 por 80 jardas, com o time sempre atacando para a direita |
| `xg` | `shot.statsbomb_xg` do evento original, arredondado para 4 casas |
| `resultado` | `gol`, `defendido`, `fora`, `bloqueado` ou `trave` |
| `parte`, `tipo` | parte do corpo e tipo de jogada (`jogo corrido`, `pênalti`, `falta`, `escanteio`) |
| `primeira` | chute de primeira, sem dominar |
| `per`, `min`, `seg` | período (1 a 4, prorrogação incluída) e momento do chute |

Disputas de pênaltis ficam de fora. Nos dados elas são o período 5 e não contam no placar.

## Fatores que mudam o xG

O modelo da StatsBomb leva em conta muito mais do que a posição, mas dá para ver o peso de cada fator agrupando os 126 chutes que não foram pênalti:

| Fator | Grupo | Chutes | xG médio | Gols |
|---|---|---:|---:|---:|
| Distância ao centro do gol | até 12 jardas (cerca de 11 m) | 30 | 0,195 | 6 |
| | de 12 a 18 jardas | 35 | 0,124 | 4 |
| | mais de 18 jardas (fora da área, em geral) | 61 | 0,032 | 3 |
| Parte do corpo | cabeça | 15 | 0,091 | 0 |
| | pé | 109 | 0,090 | 13 |
| Tipo de chute | jogo corrido | 120 | 0,099 | 13 |
| | falta ou escanteio direto | 6 | 0,033 | 0 |

A distância separa os grupos com clareza: um chute dentro de 12 jardas vale, em média, seis vezes um chute de fora da área. Já cabeça e pé quase empatam nesta amostra, e isso não quer dizer que cabecear seja tão bom quanto chutar. As 15 cabeçadas saíram todas a menos de 13 jardas do gol, enquanto o chute de pé típico (a mediana) foi dado a 20 jardas. A proximidade compensa a parte do corpo. Com 131 chutes, a tabela serve para ler o mapa, não para medir efeitos.

Os pênaltis são o caso extremo. Os cinco cobrados durante esses jogos têm exatamente o mesmo xG, 0,7835, porque a posição, o tipo e a ausência de marcação são sempre iguais.

## Exemplos de partidas

Chutes, xG e gols são os mesmos que a página mostra no placar junto ao campo, e o script `scripts/resumo.py` imprime a tabela inteira. A última coluna é a chance de o time marcar pelo menos os gols que marcou, tratando cada chute como um evento independente com a probabilidade do seu xG.

| Partida | Time | Chutes | xG | Gols | Chance de marcar ao menos isso |
|---|---|---:|---:|---:|---:|
| Brasil 2 x 0 Sérvia | Brasil | 23 | 2,12 | 2 | 67,3% |
| | Sérvia | 5 | 0,16 | 0 | 100% |
| Brasil 4 x 1 Coreia do Sul | Brasil | 18 | 3,26 | 4 | 41,2% |
| | Coreia do Sul | 8 | 0,34 | 1 | 30,3% |
| Croácia 1 x 1 Brasil | Croácia | 9 | 0,63 | 1 | 49,1% |
| | Brasil | 20 | 1,82 | 1 | 87,5% |
| Argentina 3 x 3 França (final) | Argentina | 20 | 2,76 | 3 | 55,4% |
| | França | 10 | 2,27 | 3 | 38,0% |
| Argentina 1 x 2 Arábia Saudita | Argentina | 15 | 2,49 | 1 | 97,6% |
| | Arábia Saudita | 3 | 0,15 | 2 | 0,7% |

**Arábia Saudita 2 x 1 Argentina.** Três chutes somaram 0,15 de xG e dois entraram: Al Shehri aos 47', com 0,08, e Al Dawsari aos 52', com 0,03. Pelos números dos próprios chutes, a chance de dois gols era de 0,7%. É o jogo da lista em que o placar mais se afastou do xG.

**Croácia 1 x 1 Brasil.** O Brasil chutou 20 vezes e chegou a 1,82 de xG; a Croácia ficou em 0,63. O gol de Neymar aos 105' foi a maior chance do jogo (0,47). O empate veio de Petković aos 116', num chute de 0,10. Na curva acumulada dá para ver que nos 90 minutos o Brasil somou 1,06 contra 0,40 da Croácia, com o jogo em 0 a 0, e que quase metade do xG brasileiro veio na prorrogação.

**Brasil 2 x 0 Sérvia.** O primeiro gol de Richarlison, aos 61', foi uma chance de 0,57. O segundo, o voleio aos 72', foi um voleio de dentro da área e tinha 0,08. Lado a lado no mapa, os dois círculos cheios têm tamanhos bem diferentes.

**Argentina 3 x 3 França.** Final com 5,03 de xG somados e seis gols. Sem os três pênaltis, a Argentina ainda soma 1,97 e a França só 0,71. Os dois gols de Mbappé, aos 79' e aos 80', aparecem na curva francesa como dois degraus quase colados, o primeiro de 0,78 e o segundo de 0,10.

## Rodar localmente

Para ver a página na sua máquina basta um servidor local qualquer (abrir o arquivo com `file://` não funciona em todos os navegadores). É preciso internet, porque os eventos vêm do GitHub da StatsBomb:

```bash
git clone https://github.com/nucleusexecutorwinch/o-que-e-xg-no-futebol.git
cd o-que-e-xg-no-futebol
python3 -m http.server 8000
# abra http://localhost:8000
```

O D3 v7.9.0 vem do jsDelivr com hash de integridade (SRI). Os arquivos da StatsBomb vêm de `raw.githubusercontent.com/hudl/open-data`, o endereço atual do repositório `statsbomb/open-data`, que responde com CORS aberto.

Para ter os chutes num arquivo e conferir as tabelas em Python, gere o JSON localmente. A pasta `data/` está no `.gitignore` e não vai para o repositório:

```bash
python3 scripts/build_data.py     # 5 partidas, 131 chutes -> data/partidas.json
python3 scripts/resumo.py         # imprime as tabelas deste README
```

Os IDs dos jogos ficam na lista `PARTIDAS`, igual em `scripts/build_data.py` e em `assets/statsbomb.js`. Qualquer jogo da Copa de 2022 entra trocando o ID nos dois arquivos; para outra competição, ajuste `COMPETICAO` e `TEMPORADA` conforme o `competitions.json` da StatsBomb. O script usa só a biblioteca padrão do Python.

Testes:

```bash
python3 -m unittest discover -s tests     # 13 testes
node --test tests/xg.test.js              # 6 testes
```

Os testes sem rede usam uma partida inventada, montada no próprio código (`tests/fixture.py`), e não uma cópia dos dados. Os testes com rede baixam as cinco partidas, conferem os números deste README e verificam que o JSON do script Python é idêntico ao que a página monta no navegador. Sem internet, eles são pulados.

| Arquivo | Papel |
|---|---|
| `index.html` | a página do mapa |
| `assets/statsbomb.js` | baixa a partida do GitHub da StatsBomb e separa os chutes |
| `assets/xg.js` | funções puras: espelhar o visitante, somar xG, distribuição de gols, curva acumulada |
| `assets/app.js` | desenho com D3: campo, círculos, curva, tabela, aviso de carregamento e de erro |
| `scripts/build_data.py` | a mesma extração em Python, para gerar `data/partidas.json` localmente |
| `scripts/resumo.py` | imprime os números usados neste README |

Se a ideia é ir além do mapa e entender como um modelo de xG é montado, com fórmula e código, o passo seguinte é [a explicação completa de o que é xG no futebol, com um modelo didático em Python](https://nucleusexecutorwinch.github.io/api-futebol-gratis/o-que-e-xg-no-futebol/?utm_source=github&utm_medium=readme&utm_campaign=nucleusexecutorwinch). Para chutes, gols e escanteios por liga, há a página de [estatísticas de futebol das principais ligas](https://nucleusexecutorwinch.github.io/api-futebol-gratis/estatisticas-futebol/?utm_source=github&utm_medium=readme&utm_campaign=nucleusexecutorwinch).

## Fonte dos dados e licença

<a href="https://github.com/statsbomb/open-data"><img src="assets/statsbomb-logo.png" width="240" alt="StatsBomb"></a>

Dados de eventos: [StatsBomb Open Data](https://github.com/statsbomb/open-data), Copa do Mundo FIFA 2022. O uso segue o [acordo de uso de dados públicos da StatsBomb](https://github.com/statsbomb/open-data/blob/master/LICENSE.pdf), que pede o logo da StatsBomb em toda publicação de análise feita com os dados e não permite uso comercial. Como o acordo também não permite repassar os dados a terceiros, este repositório não guarda nenhum arquivo da StatsBomb. A página e os scripts baixam tudo da fonte a cada uso. A licença MIT vale só para o código (`index.html`, `assets/*.js`, `assets/style.css`, `scripts/`, `tests/`). O logo é marca da StatsBomb e está aqui como atribuição exigida.

D3.js é distribuído sob a licença ISC.

## FAQ

### O que significa xG no futebol?

Significa expected goals, gols esperados. É a probabilidade de um chute terminar em gol, calculada a partir de milhares de chutes parecidos que já aconteceram. Um xG de 0,08 quer dizer que, de cada 100 chutes daquele tipo e daquele lugar, cerca de 8 entram.

### Como funciona o xG no futebol?

Cada chute recebe um valor entre 0 e 1 de um modelo estatístico que olha para distância, ângulo, parte do corpo, tipo de jogada e, nos modelos mais completos, posição do goleiro e dos defensores. O xG de um time num jogo é a soma dos xG de todos os chutes dele. No mapa, o tamanho de cada círculo é esse valor.

### Time com xG maior mereceu ganhar?

Criou chances melhores, o que não é a mesma coisa. Na tabela acima, a Argentina somou 2,49 contra 0,15 da Arábia Saudita e perdeu por 2 a 1. O xG mede a qualidade das chances; o placar depende também da finalização, do goleiro e de alguma sorte.

### Por que todo pênalti tem o mesmo xG?

A cobrança sai sempre do mesmo ponto, a 12 jardas do gol, sem marcador entre a bola e o goleiro, e o modelo dá a ela um valor fixo. Nos dados da StatsBomb destes jogos, cada pênalti vale 0,7835, e o mapa mostra esses cinco círculos do mesmo tamanho, na marca da cal.

### Posso usar esses dados no meu projeto?

Para pesquisa e projetos sem fins comerciais, sim, desde que você publique com o logo e o nome da StatsBomb, como pede o acordo de uso. O mesmo acordo veda repassar os dados a terceiros, por isso eles não estão aqui. Baixe direto da StatsBomb, como fazem `assets/statsbomb.js` e `scripts/build_data.py`. O código deste repositório é MIT e pode ser reaproveitado com outros dados de chutes que tragam posição e xG.
