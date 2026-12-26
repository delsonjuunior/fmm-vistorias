// Ensaios e medições: para que servem, como fazer, como ler e o que não mostram. Textos próprios.
// Chaves: t título; ins equipamento da lista do app; on quem faz ('v' na vistoria, 'e' especialista); p para que serve; c passos; r como ler; l limite; n norma;
// cols colunas da tabela [chave, rótulo, tipo, casas]; calc(linha, ensaio) devolve { t: texto, s: 'ok' | 'al' | '' }; soma(linhas, ensaio) devolve a leitura do conjunto.
// colsDe(ensaio) colunas que mudam com a forma de medir; des(ensaio, largura, tela) desenho; so: havendo a leitura do conjunto, ela basta como resultado.
import { lerNum } from './numero.js';
import { desenhoAltura, desenhoGrade, diaTxt, gradeNova, lerAltura, lerCaim, lerCaims, lerGrade, lerTrecho } from './medicoes.js';
const N = x => lerNum(x);
const F = (x, d = 1) => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const G = [['p', 'Ponto'], ['v', 'Resultado'], ['o', 'Observação']];

// temperatura em que o vapor do ar vira água (fórmula de Magnus, válida entre 0 °C e 60 °C)
export function pontoOrvalho(t, ur) {
  const T = N(t), U = N(ur); if (T === null || U === null || U <= 0 || U > 100) return null;
  const g = Math.log(U / 100) + (17.62 * T) / (243.12 + T); return (243.12 * g) / (17.62 - g);
}

// umidade do ar encostado na superfície (%): a mesma quantidade de vapor, na temperatura da superfície
export function umidadeSuperficie(t, ur, ts) {
  const T = N(t), U = N(ur), S = N(ts); if (T === null || U === null || S === null) return null;
  const f = x => Math.exp((17.62 * x) / (243.12 + x)); return Math.min(100, (U * f(T)) / f(S));
}

export const ENSAIOS = {
  umid: { t: 'Medição de umidade', ins: 'umid', on: 'v', p: 'Mostra onde a parede ou o teto estão mais úmidos e o desenho da mancha.',
    c: ['Medir primeiro um ponto seco do mesmo material, para comparar.', 'Medir em malha, do centro da mancha para fora.', 'Na base da parede, medir a 10, 30, 60 e 100 cm do piso.', 'Anotar cada ponto e marcar no croqui.'],
    r: 'O que vale é a diferença entre a área suspeita e a de referência. Valor que cai com a altura indica água vinda do solo; valor que aumenta com a altura indica água vinda de cima.',
    l: 'A leitura muda com o material, com sais e com metal atrás da parede. Serve para comparar pontos, e não para medir o teor exato de água.', n: '',
    cols: [['p', 'Ponto'], ['h', 'Altura (cm)', 'n'], ['v', 'Leitura', 'n'], ['o', 'Observação']],
    soma: L => {
      const q = L.map(r => [N(r.h), N(r.v)]).filter(x => x[0] !== null && x[1] !== null).sort((a, b) => a[0] - b[0]); if (q.length < 3) return null;
      const cai = q.every((x, i) => !i || x[1] <= q[i - 1][1]) && q[0][1] > q[q.length - 1][1], sobe = q.every((x, i) => !i || x[1] >= q[i - 1][1]) && q[0][1] < q[q.length - 1][1];
      return cai ? { t: 'As leituras diminuem com a altura, perfil compatível com umidade que sobe do solo.', s: 'al' } : sobe ? { t: 'As leituras aumentam com a altura, perfil compatível com água vinda de cima.', s: 'al' } : { t: 'As leituras não seguem um padrão com a altura.', s: '' };
    } },
  higro: { t: 'Temperatura, umidade do ar e ponto de orvalho', ins: 'higro', on: 'v', p: 'Confirma ou descarta a condensação: compara a temperatura da superfície com a temperatura em que o vapor do ar vira água.',
    c: ['Medir a temperatura e a umidade do ar no meio do ambiente.', 'Medir a temperatura da superfície no ponto com mofo ou gotas.', 'Repetir de manhã cedo, quando a parede está mais fria.'],
    r: 'Superfície na temperatura do ponto de orvalho, ou abaixo dela, forma água. Acima dela, conta a umidade do ar junto à superfície: a partir de 80%, o mofo já encontra condição para crescer.',
    l: 'Vale para o momento da medição. Em outra hora ou estação, o resultado pode mudar.', n: 'ISO 13788',
    cols: [['p', 'Ponto'], ['ta', 'Ar (°C)', 'n'], ['ur', 'Umidade do ar (%)', 'n'], ['ts', 'Superfície (°C)', 'n']],
    calc: r => { const d = pontoOrvalho(r.ta, r.ur), s = N(r.ts); if (d === null) return null; const b = `ponto de orvalho (${F(d)} °C)`; if (s === null) return { t: `Ponto de orvalho de ${F(d)} °C`, s: '' };
      const us = umidadeSuperficie(r.ta, r.ur, s), a = `A superfície está ${F(s - d)} °C acima do ${b}, com umidade de ${F(us, 0)}% junto a ela`;
      return s <= d ? { t: `A superfície chegou ao ${b} e forma água`, s: 'al' } : us >= 80 ? { t: `${a}: condição que favorece o mofo`, s: 'al' } : { t: `${a}: sem condensação no momento da medição`, s: 'ok' }; } },
  termo: { t: 'Termografia da superfície', ins: 'termo', on: 'v', p: 'Mostra diferenças de temperatura que ajudam a localizar umidade, vazamento de água quente ou revestimento solto.',
    c: ['Fazer com diferença de temperatura entre dentro e fora, ou depois de o sol aquecer a fachada.', 'Fotografar a área suspeita e uma área igual em bom estado.', 'Anotar hora, temperatura do ar e se há sol.', 'Confirmar no ponto com medidor de umidade ou percussão.'],
    r: 'Área mais fria costuma indicar umidade em evaporação; área que esquenta mais rápido pode indicar revestimento solto.',
    l: 'A câmera mede temperatura, e não umidade. Reflexo, sombra e vento enganam: sozinha, ela só indica onde olhar.', n: 'ABNT NBR 16969',
    cols: [['p', 'Ponto'], ['a', 'Área suspeita (°C)', 'n'], ['b', 'Área de referência (°C)', 'n'], ['o', 'Observação']],
    calc: r => { const a = N(r.a), b = N(r.b); return a === null || b === null ? null : { t: `Diferença de ${F(Math.abs(a - b))} °C (${a < b ? 'mais fria' : a > b ? 'mais quente' : 'igual'})`, s: Math.abs(a - b) >= 1 ? 'al' : '' }; } },
  perc: { t: 'Percussão', ins: 'martelo', on: 'v', p: 'Encontra revestimento, reboco ou concreto solto pelo som.',
    c: ['Bater de leve com martelo de borracha ou de madeira, em linhas próximas.', 'Marcar com giz o contorno do som cavo.', 'Medir a área batida e a área oca.', 'Desenhar no croqui.'],
    r: 'Som cavo indica falta de contato com a base. O desenho da área ajuda a achar a causa.', l: 'Não informa a profundidade nem quando a peça vai cair. Depende da experiência de quem ouve.', n: 'ABNT NBR 13749; ABNT NBR 13755',
    cols: [['p', 'Trecho'], ['a', 'Área verificada (m²)', 'n'], ['b', 'Área com som cavo (m²)', 'n'], ['o', 'Observação']],
    calc: r => { const a = N(r.a), b = N(r.b); return !a || b === null ? null : { t: `${F((b / a) * 100)}% da área com som cavo`, s: b > 0 ? 'al' : 'ok' }; } },
  fiss: { t: 'Medição da abertura das fissuras', ins: 'fiss', on: 'v', p: 'Registra a abertura e a extensão para comparar com limites e acompanhar a evolução.',
    c: ['Limpar a borda da fissura.', 'Comparar com a régua ou o cartão no ponto mais aberto.', 'Medir a extensão com a trena.', 'Fotografar com a régua encostada e numerar no croqui.'],
    r: 'Em concreto armado, a NBR 6118 (Tabela 13.4) usa limites de projeto de 0,2 a 0,4 mm, conforme a agressividade do ambiente. A abertura sozinha não define a gravidade: pesam o desenho, o local e a evolução.', l: 'É a abertura do dia. Só a repetição da medida mostra se há movimento.', n: 'ABNT NBR 6118',
    cols: [['p', 'Fissura'], ['v', 'Abertura (mm)', 'n', 2], ['l', 'Extensão (m)', 'n', 2], ['o', 'Observação']] },
  selo: { t: 'Acompanhamento da abertura', ins: 'fiss', on: 'v', p: 'Mostra se a fissura está parada, se abre e fecha ou se só cresce.',
    c: ['Colocar selo de gesso fino ou fissurômetro, com data e número.', 'Medir sempre no mesmo ponto e em horário parecido.', 'Anotar a temperatura do dia.', 'Fotografar cada leitura.'],
    r: 'Selo rompido em até 48 horas indica movimento ativo. Abertura que vai e volta indica temperatura; a que só cresce indica movimento em andamento.', l: 'Poucos dias não mostram o efeito da chuva nem da estação do ano.', n: '',
    cols: [['p', 'Fissura'], ['d', 'Data', 'd'], ['v', 'Abertura (mm)', 'n', 2], ['o', 'Observação']],
    soma: L => {
      const g = {}; for (const r of L) { const v = N(r.v); if (v !== null && r.d) (g[r.p || 'Fissura'] ??= []).push([diaTxt(r.d) || r.d, v]); }
      const t = Object.entries(g).filter(([, a]) => a.length > 1).map(([k, a]) => { a.sort((x, y) => (x[0] < y[0] ? -1 : 1)); const d = a[a.length - 1][1] - a[0][1]; return [k, d, a.length]; });
      return t.length ? { t: t.map(([k, d, n]) => `${k}: ${Math.abs(d) < 0.05 ? 'sem variação' : `${d > 0 ? 'abriu' : 'fechou'} ${F(Math.abs(d), 2)} mm`} em ${n} leituras`).join('; ') + '.', s: t.some(x => x[1] >= 0.05) ? 'al' : 'ok' } : null;
    } },
  nivel: { t: 'Medição de nível', ins: 'incl', on: 've', p: 'Mostra se o piso, a viga ou a edificação cedeu de um lado.',
    c: ['Escolher uma referência fixa.', 'Medir pontos alinhados com nível a laser ou mangueira de nível.', 'Anotar a diferença e a distância entre os pontos.', 'Repetir depois de semanas, nos mesmos pontos.'],
    r: 'A literatura de fundações (Bjerrum, 1963) associa desníveis perto de 1/300 do vão a fissuras em paredes e perto de 1/150 a danos na estrutura.', l: 'Uma medida isolada pode mostrar imperfeição da obra. O recalque se confirma com repetição.', n: '',
    cols: [['p', 'Trecho'], ['v', 'Desnível (mm)', 'n'], ['d', 'Distância (m)', 'n', 2], ['o', 'Observação']],
    calc: r => { const v = N(r.v), d = N(r.d); return !v || !d ? null : { t: `Relação de 1/${Math.round((d * 1000) / Math.abs(v))}`, s: (d * 1000) / Math.abs(v) <= 300 ? 'al' : '' }; } },
  lados: { t: 'Nível por lados e pontos', ins: '', on: 've', so: true, p: 'Mostra qual canto ou trecho está mais baixo, com todos os pontos no mesmo desenho.',
    c: ['Pôr o nível a laser em um lugar firme e não mexer nele até o fim.', 'Dividir cada lado em pontos com a mesma distância entre si.', 'Apoiar a régua em cada ponto e ler a altura do laser, em milímetros.', 'Digitar as leituras na ordem, no sentido horário.', 'No fim, repetir o primeiro ponto: se o valor mudou, o aparelho saiu do lugar.'],
    r: 'Com laser e régua, a leitura maior é a do ponto mais baixo. O desenho mostra se o desnível é de um canto, de um lado inteiro ou de um trecho só.', l: 'Mostra a diferença entre os pontos no dia da medida. Não separa o que é da obra do que cedeu depois: para isso, repetir a medida nos mesmos pontos.', n: '',
    cols: [], soma: (L, e) => (r => (r.t ? r : null))(lerGrade(e?.grade)), des: (e, W) => desenhoGrade(e.grade, W) },
  prumo: { t: 'Medição do prumo', ins: 'incl', on: 'v', p: 'Mostra a inclinação de muro, parede ou pilar.',
    c: ['Encostar o prumo ou o nível a laser no ponto mais alto.', 'Medir o afastamento no topo e na base.', 'Anotar a altura medida.', 'Repetir no mesmo ponto depois de semanas.'],
    r: 'Inclinação para fora, crescente, em muro que segura terra é sinal de alerta.', l: 'Reboco irregular altera a medida: medir em mais de um ponto.', n: '',
    cols: [['p', 'Ponto'], ['v', 'Desaprumo (mm)', 'n'], ['h', 'Altura (m)', 'n', 2], ['o', 'Observação']],
    calc: r => { const v = N(r.v), h = N(r.h); return !v || !h ? null : { t: `${F(v / h)} mm por metro de altura`, s: '' }; } },
  caim: { t: 'Verificação do caimento', ins: 'incl', on: 'v', p: 'Mostra se a água corre para o ralo.',
    c: ['Medir o desnível entre o ponto afastado e o ralo.', 'Medir a distância.', 'Com inclinômetro, apoiar o aparelho no sentido da queda e ler o ângulo ou a porcentagem.', 'Jogar água e marcar as poças.'],
    r: 'A NBR 9575 pede pelo menos 1% em direção aos coletores nas áreas descobertas e 0,5% em calhas e áreas internas.', l: 'Média boa pode esconder poça no meio: confirmar com água.', n: 'ABNT NBR 9575',
    cols: [['p', 'Trecho'], ['v', 'Desnível (mm)', 'n'], ['d', 'Distância (m)', 'n', 2], ['o', 'Observação']], so: true,
    colsDe: e => (e.modo ? [['p', 'Trecho'], e.modo === 'g' ? ['g', 'Ângulo (°)', 'n', 2] : ['c', 'Caimento (%)', 'n', 2], ['o', 'Observação']] : null), calc: lerCaim, soma: lerCaims },
  lamina: { t: 'Teste com lâmina de água', ins: '', on: 've', p: 'Mostra se a impermeabilização do piso deixa passar água.',
    c: ['Tampar o ralo e as saídas.', 'Encher com alguns centímetros de água e marcar o nível.', 'Observar o ambiente de baixo e os vizinhos.', 'Para aceitar uma impermeabilização nova, manter por no mínimo 72 horas (NBR 9574).', 'Testar depois a parede, separada do piso.'],
    r: 'Umidade do outro lado durante o teste confirma a passagem pelo piso.', l: 'Não separa falha do piso e do ralo, a não ser com testes em etapas. Conferir antes se a laje suporta o peso da água.', n: 'ABNT NBR 9574; ABNT NBR 9575',
    cols: [['p', 'Local'], ['i', 'Nível inicial (mm)', 'n'], ['f', 'Nível final (mm)', 'n'], ['hr', 'Horas', 'n'], ['o', 'O que apareceu']],
    calc: r => { const i = N(r.i), f = N(r.f), h = N(r.hr); return i === null || f === null ? null : { t: `Baixou ${F(i - f)} mm${h ? ` em ${F(h)} h` : ''}${h && h < 72 ? ' (menos de 72 h)' : ''}`, s: i - f > 0 ? 'al' : 'ok' }; } },
  corante: { t: 'Teste com corante ou traçador', ins: '', on: 've', p: 'Prova o caminho da água: o que é aplicado de um lado aparece do outro.',
    c: ['Escolher uma cor para cada sistema suspeito.', 'Aplicar em um ponto por vez.', 'Anotar a hora e observar a saída.', 'Usar luz ultravioleta com traçador fluorescente.'],
    r: 'A cor na saída confirma a ligação entre os dois pontos.', l: 'Se a cor não aparece, a hipótese fica enfraquecida, mas não descartada: a passagem pode levar dias.', n: '',
    cols: [['p', 'Onde foi aplicado'], ['c', 'Cor ou traçador'], ['m', 'Tempo até aparecer'], ['o', 'Onde apareceu']] },
  asper: { t: 'Teste de água na fachada ou na janela', ins: '', on: 've', p: 'Mostra por onde a chuva entra.',
    c: ['Molhar por trechos, de baixo para cima: peitoril, laterais e parte de cima.', 'Manter cada trecho molhado por alguns minutos antes de subir.', 'Observar por dentro e anotar o trecho em que a água entra.'],
    r: 'O trecho molhado no momento da entrada é o ponto da falha.', l: 'Não reproduz a pressão do vento forte. O ensaio completo da esquadria segue a NBR 10821.', n: 'ABNT NBR 10821',
    cols: [['p', 'Trecho molhado'], ['m', 'Minutos', 'n'], ['o', 'Entrou água?']] },
  endo: { t: 'Inspeção com câmera endoscópica', ins: 'endo', on: 'v', p: 'Mostra o interior de shaft, forro, parede ou tubo.',
    c: ['Escolher um acesso existente ou fazer um furo pequeno autorizado.', 'Iluminar e gravar.', 'Anotar a posição do que foi visto.'],
    r: 'A imagem direta confirma o defeito.', l: 'Mostra só o trecho alcançado pela câmera.', n: '',
    cols: [['p', 'Ponto de acesso'], ['o', 'O que foi visto']] },
  paco: { t: 'Detecção de armadura e do cobrimento', ins: 'dtect', on: 'v', p: 'Localiza barras, vergas e tubos e mede a espessura do concreto sobre o aço.',
    c: ['Passar o aparelho nos dois sentidos.', 'Marcar a posição das barras.', 'Anotar o cobrimento em vários pontos da mesma peça.'],
    r: 'Comparar com a Tabela 7.2 da NBR 6118, conforme a agressividade do ambiente e a peça.', l: 'Barras muito próximas ou profundas atrapalham. A bitola indicada é aproximada.', n: 'ABNT NBR 6118',
    cols: [['p', 'Ponto'], ['v', 'Cobrimento (mm)', 'n'], ['o', 'Observação']],
    soma: L => { const q = L.map(r => N(r.v)).filter(x => x !== null); return q.length > 1 ? { t: `Cobrimento entre ${F(Math.min(...q))} e ${F(Math.max(...q))} mm, média de ${F(q.reduce((a, b) => a + b, 0) / q.length)} mm em ${q.length} pontos.`, s: '' } : null; } },
  carb: { t: 'Profundidade de carbonatação', ins: '', on: 'e', p: 'Mostra até onde o concreto perdeu a proteção química do aço.',
    c: ['Abrir um ponto novo no concreto, sem pó.', 'Borrifar a solução indicadora (fenolftaleína).', 'Medir a faixa que não ficou rosa.', 'Comparar com o cobrimento.'],
    r: 'Quando a faixa sem cor alcança a armadura, o aço está sem proteção.', l: 'Não mede cloretos: no litoral, fazer também a análise de cloretos.', n: 'EN 14630',
    cols: [['p', 'Ponto'], ['v', 'Carbonatação (mm)', 'n'], ['c', 'Cobrimento (mm)', 'n'], ['o', 'Observação']],
    calc: r => { const v = N(r.v), c = N(r.c); return v === null || c === null ? null : v >= c ? { t: 'A carbonatação atingiu a armadura', s: 'al' } : { t: `Faltam ${F(c - v)} mm até a armadura`, s: 'ok' }; } },
  clor: { t: 'Teor de cloretos no concreto', ins: '', on: 'e', p: 'Mostra se o sal alcançou a armadura.', c: ['Coletar pó de concreto em profundidades diferentes.', 'Enviar a laboratório, identificado por ponto e profundidade.'], r: 'Teor alto na profundidade da armadura indica risco de corrosão, mesmo sem carbonatação.', l: 'Resultado vale para os pontos coletados.', n: 'ASTM C1152', cols: G },
  pot: { t: 'Potencial de corrosão', ins: '', on: 'e', p: 'Indica a chance de a armadura estar corroendo, antes de o dano aparecer.', c: ['Ligar o aparelho a uma barra exposta.', 'Medir em malha na superfície úmida.', 'Montar o mapa.'], r: 'Valores mais negativos indicam maior chance de corrosão ativa.', l: 'Indica probabilidade, e não a perda de seção.', n: 'ASTM C876', cols: G },
  escl: { t: 'Dureza do concreto (esclerometria)', ins: '', on: 'e', p: 'Compara a uniformidade do concreto entre peças.', c: ['Lixar a superfície.', 'Fazer os impactos previstos na norma por área.', 'Comparar as médias.'], r: 'Serve para achar trechos diferentes da média.', l: 'Não substitui o rompimento de testemunhos para definir a resistência.', n: 'ABNT NBR 7584', cols: G },
  ultra: { t: 'Ultrassom', ins: '', on: 'e', p: 'Avalia vazios no concreto ou a espessura que sobrou em peça metálica.', c: ['Preparar a superfície e aplicar gel.', 'Medir em malha.', 'Comparar com trechos íntegros.'], r: 'Velocidade menor no concreto indica vazios; espessura menor no aço indica perda por corrosão.', l: 'Armadura e umidade alteram a leitura no concreto.', n: 'ABNT NBR 8802', cols: G },
  test: { t: 'Extração e rompimento de testemunhos', ins: '', on: 'e', p: 'Mede a resistência real do concreto e permite análise em laboratório.', c: ['Definir os pontos com o engenheiro estrutural, longe da armadura.', 'Extrair, identificar e ensaiar.', 'Fechar os furos com graute.'], r: 'Comparar com a resistência do projeto.', l: 'Ensaio que fura a peça: só com orientação do engenheiro estrutural.', n: 'ABNT NBR 7680-1', cols: G },
  ader: { t: 'Aderência por arrancamento', ins: '', on: 'e', p: 'Mede a força que prende a massa ou a cerâmica à base.', c: ['Colar as pastilhas em pontos distribuídos.', 'Cortar em volta e arrancar com o aparelho.', 'Anotar o valor e onde rompeu.'], r: 'Comparar com o valor da norma do revestimento e observar em que camada rompeu.', l: 'Os resultados variam bastante: usar o número de pontos da norma.', n: 'ABNT NBR 13528; ABNT NBR 13755', cols: [['p', 'Ponto'], ['v', 'Aderência (MPa)', 'n', 2], ['o', 'Onde rompeu']] },
  plast: { t: 'Teste do plástico na parede', ins: '', on: 'v', p: 'Separa água que vem da parede de água que vem do ar.',
    c: ['Secar a superfície e colar um plástico transparente, vedado nas quatro bordas.', 'Esperar de 24 a 48 horas.', 'Ver de que lado surgiram as gotas.'],
    r: 'Gotas entre o plástico e a parede indicam umidade vinda de dentro. Gotas do lado do ambiente indicam condensação.', l: 'Pode haver os dois casos ao mesmo tempo.', n: '',
    cols: [['p', 'Ponto'], ['hr', 'Horas', 'n'], ['o', 'De que lado surgiram as gotas']] },
  hidrom: { t: 'Teste do hidrômetro', ins: '', on: 'v', p: 'Mostra se há vazamento na rede com tudo fechado.',
    c: ['Fechar todos os pontos de uso.', 'Anotar a leitura do hidrômetro.', 'Esperar pelo menos 1 hora, ou fazer de madrugada no prédio.', 'Anotar a leitura final.'],
    r: 'Hidrômetro que gira com tudo fechado confirma perda na rede sob pressão.', l: 'Não mostra perda no esgoto nem depois da caixa-d\'água, se a boia estiver fechada.', n: 'ABNT NBR 5626',
    cols: [['p', 'Situação'], ['i', 'Leitura inicial (m³)', 'n', 4], ['f', 'Leitura final (m³)', 'n', 4], ['m', 'Tempo (min)', 'n']],
    calc: r => { const i = N(r.i), f = N(r.f), m = N(r.m); return i === null || f === null || !m ? null : { t: f > i ? `Perda de ${F(((f - i) * 1000) / (m / 60))} litros por hora` : 'Sem consumo no período', s: f > i ? 'al' : 'ok' }; } },
  press: { t: 'Teste de pressão da tubulação', ins: '', on: 'e', p: 'Confirma vazamento em um trecho isolado.',
    c: ['Isolar o trecho com tampões ou registros.', 'Aplicar a pressão prevista na norma do sistema.', 'Observar o manômetro.'],
    r: 'Queda de pressão com o trecho fechado confirma o vazamento.', l: 'Registro que não veda por completo dá resultado falso.', n: 'ABNT NBR 5626',
    cols: [['p', 'Trecho'], ['i', 'Início (kPa)', 'n'], ['f', 'Fim (kPa)', 'n'], ['m', 'Tempo (min)', 'n']],
    calc: r => { const i = N(r.i), f = N(r.f); return i === null || f === null ? null : { t: i - f > 0 ? `Queda de ${F(i - f)} kPa` : 'Pressão mantida', s: i - f > 0 ? 'al' : 'ok' }; } },
  mano: { t: 'Medição da pressão da água', ins: '', on: 'v', p: 'Mostra se a pressão está dentro da faixa e onde ela se perde.',
    c: ['Medir com tudo fechado (pressão parada).', 'Medir com um ponto aberto (pressão em uso).', 'Repetir em andar alto, médio e baixo.'],
    r: 'A NBR 5626 limita a pressão parada a 400 kPa (6.9.5) e pede pelo menos 10 kPa com a água em uso (6.9.2). Pressão boa parada e baixa em uso indica passagem estreita.', l: 'Muda conforme a hora e o nível do reservatório.', n: 'ABNT NBR 5626',
    cols: [['p', 'Ponto ou andar'], ['e', 'Parada (kPa)', 'n'], ['u', 'Em uso (kPa)', 'n'], ['o', 'Observação']],
    calc: r => { const e = N(r.e), u = N(r.u); if (e === null && u === null) return null; const t = [e > 400 ? 'Acima do limite de 400 kPa' : '', u !== null && u < 10 ? 'Abaixo do mínimo de 10 kPa em uso' : ''].filter(Boolean); return { t: t.join('; ') || `Dentro do limite${e !== null && u !== null ? `; perde ${F(e - u)} kPa em uso` : ''}`, s: t.length ? 'al' : 'ok' }; } },
  balde: { t: 'Teste do balde na piscina', ins: '', on: 'v', p: 'Separa vazamento de evaporação.',
    c: ['Desligar a bomba e o enchimento.', 'Pôr um balde com água no degrau, com o nível igual ao da piscina.', 'Marcar os dois níveis e esperar de 24 a 48 horas, sem uso e sem chuva.', 'Medir quanto cada um baixou.', 'Repetir com a bomba ligada.'],
    r: 'Se a piscina baixa mais que o balde, há vazamento (até 1 mm por dia fica dentro do erro da medida). Perda maior com a bomba ligada aponta para o retorno; desligada, para a sucção.', l: 'Chuva, vento forte e uso anulam o teste.', n: '',
    cols: [['p', 'Situação da bomba'], ['hr', 'Horas', 'n'], ['a', 'Piscina baixou (mm)', 'n'], ['b', 'Balde baixou (mm)', 'n'], ['m2', 'Área da piscina (m²)', 'n']],
    calc: r => { const h = N(r.hr), a = N(r.a), b = N(r.b), m = N(r.m2); if (!h || a === null || b === null) return null; const d = ((a - b) * 24) / h; return d > 1 ? { t: `Perde ${F(d)} mm por dia além da evaporação${m ? ` (${F(d * m, 0)} litros por dia)` : ''}`, s: 'al' } : { t: 'Perda compatível com a evaporação', s: 'ok' }; } },
  altura: { t: 'Perda de água pela altura', ins: '', on: 'v', so: true, p: 'Mostra em que altura a água para de baixar, e por isso onde procurar a falha.',
    c: ['Desligar a bomba e fechar o enchimento.', 'Escolher um ponto da borda e medir dele até a água.', 'Repetir uma ou duas vezes por dia, no mesmo ponto, com a hora.', 'Deixar ao lado um balde com água: o que ele baixar é a evaporação.', 'Continuar até o nível parar ou passar da peça mais baixa.'],
    r: 'A perda quase para quando a água chega à altura da falha. Comparar essa altura com a dos refletores, retornos, skimmer e dreno. Se ela não para, a falha está no fundo ou na tubulação.',
    l: 'Chuva, uso e enchimento mudam o nível. Com menos água em cima da falha, a perda também diminui: confirmar o ponto com corante. Não esvaziar piscina de vinil ou de fibra sem consultar o fabricante.', n: '',
    cols: [['d', 'Data', 'd'], ['h', 'Hora', 'h'], ['v', 'Da borda até a água (cm)', 'n', 1], ['e', 'Evaporação desde a última leitura (mm)', 'n'], ['o', 'Observação']],
    calc: (r, e) => lerTrecho(r, e?.pts), soma: (L, e) => (r => (r.t ? r : null))(lerAltura(L, e?.area)), des: (e, W, tela) => desenhoAltura(e.pts, W, tela) },
  reserv: { t: 'Teste de nível do reservatório', ins: '', on: 've', p: 'Mostra se o reservatório perde água.',
    c: ['Encher e fechar a entrada e a saída.', 'Marcar o nível e esperar pelo menos 12 horas.', 'Medir quanto baixou.', 'Observar se o nível para em alguma altura.'],
    r: 'Nível que baixa com tudo fechado confirma a perda. A altura em que ele para indica a posição da falha.', l: 'Registro com passagem dá resultado falso: conferir antes.', n: '',
    cols: [['p', 'Reservatório'], ['v', 'Baixou (mm)', 'n'], ['hr', 'Horas', 'n'], ['a', 'Área da base (m²)', 'n']],
    calc: r => { const v = N(r.v), h = N(r.hr), a = N(r.a); return v === null || !h ? null : { t: v > 0 ? `Perda de ${F(v / h)} mm por hora${a ? ` (${F((v * a) / h)} litros por hora)` : ''}` : 'Nível mantido', s: v > 0 ? 'al' : 'ok' }; } },
  potab: { t: 'Análise da água', ins: '', on: 'e', p: 'Confirma se a água está própria para consumo.', c: ['Coletar com frasco do laboratório.', 'Identificar o ponto, a data e a hora.', 'Enviar no prazo e na temperatura indicados.'], r: 'Comparar com o padrão de potabilidade.', l: 'Vale para o ponto e a data da coleta.', n: 'Portaria GM/MS 888/2021', cols: G },
  gas: { t: 'Estanqueidade da rede de gás', ins: '', on: 'e', p: 'Confirma se a rede de gás tem vazamento.', c: ['Contratar empresa habilitada.', 'Isolar a rede e aplicar a pressão da norma.', 'Acompanhar o manômetro pelo tempo previsto.'], r: 'Pressão estável aprova a rede.', l: 'Nunca procurar vazamento com chama.', n: 'ABNT NBR 15526', cols: [['p', 'Trecho'], ['v', 'Resultado'], ['o', 'Validade ou observação']] },
  termoel: { t: 'Termografia de quadros elétricos', ins: 'termo', on: 've', p: 'Localiza mau contato, sobrecarga e peça gasta sem desligar o quadro.',
    c: ['Fazer com carga de uso.', 'Abrir o quadro somente com profissional autorizado.', 'Comparar fases e peças iguais.', 'Anotar a corrente no momento.'],
    r: 'Quanto maior a diferença entre peças iguais, mais urgente a intervenção.', l: 'Com pouca carga o defeito não aparece. Metal polido reflete e engana a câmera.', n: 'ABNT NBR 15572; NR 10',
    cols: [['p', 'Componente'], ['a', 'Temperatura (°C)', 'n'], ['b', 'Peça igual (°C)', 'n'], ['o', 'Carga ou observação']],
    calc: r => { const a = N(r.a), b = N(r.b); return a === null || b === null ? null : { t: `Diferença de ${F(a - b)} °C`, s: a - b >= 5 ? 'al' : '' }; } },
  dr: { t: 'Teste do DR e das tomadas', ins: 'tomada', on: 'v', p: 'Mostra se a proteção contra choque atua e se a tomada tem terra.',
    c: ['Apertar o botão de teste do DR.', 'Usar o testador em cada tomada.', 'Com instrumento próprio, medir a corrente e o tempo de desarme.'], r: 'O DR de proteção de pessoas deve desarmar com até 30 mA.', l: 'O botão testa o dispositivo, e não o fio terra da instalação.', n: 'ABNT NBR 5410',
    cols: [['p', 'Circuito ou tomada'], ['v', 'Desarmou com (mA)', 'n'], ['o', 'Resultado']],
    calc: r => { const v = N(r.v); return v === null ? null : { t: v <= 30 ? 'Atua dentro do limite de 30 mA' : 'Acima de 30 mA', s: v <= 30 ? 'ok' : 'al' }; } },
  ohm: { t: 'Medição de aterramento e continuidade', ins: '', on: 'e', p: 'Confirma se o para-raios e o fio terra estão ligados à terra.', c: ['Contratar profissional habilitado, com instrumento calibrado.', 'Medir a continuidade entre os pontos, incluindo trechos embutidos.', 'Se houver medição da resistência, registrar as condições do solo.'], r: 'A continuidade é o que mostra se o sistema está inteiro. O laudo compara as medidas com a norma e com a inspeção anterior.', l: 'A resistência muda com a umidade do solo e, sozinha, não aprova nem reprova o para-raios.', n: 'ABNT NBR 5419; ABNT NBR 15749', cols: G },
  drone: { t: 'Inspeção com drone', ins: '', on: 've', p: 'Mostra telhado e fachada sem andaime.', c: ['Conferir a autorização de voo e isolar a área.', 'Voar em faixas, sempre à mesma distância.', 'Fotografar em alta resolução e com câmera térmica, se houver.', 'Numerar as fotos por face e andar.'], r: 'Localiza peças faltando, fissuras e áreas suspeitas.', l: 'Não detecta som cavo nem mede abertura de fissura com precisão.', n: 'Regras da ANAC e do DECEA', cols: [['p', 'Face ou trecho'], ['o', 'O que foi visto']] },
  sond: { t: 'Sondagem do solo', ins: '', on: 'e', p: 'Mostra as camadas do solo e o nível da água.', c: ['Definir os furos com engenheiro de fundações.', 'Executar e registrar a resistência a cada metro.', 'Guardar o relatório com ART.'], r: 'Camada mole, aterro ou vazio ajudam a explicar o recalque.', l: 'Cada furo mostra só aquele ponto.', n: 'ABNT NBR 6484', cols: G },
  lab: { t: 'Análise em laboratório', ins: '', on: 'e', p: 'Identifica a composição do material.', c: ['Coletar amostra pequena, com proteção.', 'Identificar o local e a data.', 'Enviar a laboratório que faça o ensaio.'], r: 'O laudo informa o que há no material.', l: 'Vale para a amostra enviada.', n: '', cols: G },
  prova: { t: 'Verificação de carga ou prova de carga', ins: '', on: 'e', p: 'Mostra se a peça suporta a carga de uso.', c: ['Levantar as cargas reais.', 'Fazer o cálculo com o projeto ou com a armadura medida.', 'Quando o cálculo não bastar, fazer prova de carga acompanhada.'], r: 'O parecer informa a carga permitida.', l: 'Prova de carga exige projeto e responsável técnico.', n: 'ABNT NBR 6118; ABNT NBR 9607', cols: G },
};
export const ensaio = id => (ENSAIOS[id] ? { id, ...ENSAIOS[id] } : null);
export const colsEnsaio = e => ENSAIOS[e.tp]?.colsDe?.(e) || ENSAIOS[e.tp]?.cols || [['p', 'Ponto'], ['v', 'Resultado']];
export const desenhoEnsaio = (e, W, tela = false) => { try { return ENSAIOS[e.tp]?.des?.(e, W, tela) || ''; } catch { return ''; } };
export const nLeituras = e => (e.tp === 'lados' ? lerGrade(e.grade).n : (e.pts || []).length);
// linha com alguma leitura: no ensaio com hora, a data e a hora entram sozinhas e não contam
export const temLeitura = (e, r) => { const c = colsEnsaio(e); return c.some(([k, , tp]) => !(tp === 'h' || (tp === 'd' && c.some(x => x[2] === 'h'))) && String(r[k] ?? '').trim() !== ''); };
const dd = n => String(n).padStart(2, '0');
export const pontoNovo = (tp, h = new Date()) => (tp === 'altura' ? { d: `${h.getFullYear()}-${dd(h.getMonth() + 1)}-${dd(h.getDate())}`, h: `${dd(h.getHours())}:${dd(h.getMinutes())}` } : {});
export const registroNovo = tp => (tp === 'lados' ? { pts: [], grade: gradeNova() } : { pts: tp && ENSAIOS[tp]?.cols ? [pontoNovo(tp)] : [] });
// ensaios que ajudam no tema do relato, além dos que cada causa pede
export const DO_TEMA = { agu: ['altura', 'balde', 'lados'], mov: ['lados', 'prumo'] };
// resultado de cada linha e do conjunto, já em texto; usado na tela e no laudo
// e: o registro do ensaio, para o que não está nas linhas (valor de referência, pontos por lado)
export const lerLinha = (id, r, e = null) => { try { return ENSAIOS[id]?.calc?.(r, e) || null; } catch { return null; } };
export const lerConjunto = (id, L, e = null) => { try { return ENSAIOS[id]?.soma?.(L || [], e) || null; } catch { return null; } };
// o resultado do ensaio, na mesma ordem do laudo: o que a pessoa escreveu, a leitura do conjunto ou a única leitura feita
export function resultadoEnsaio(e) {
  if (String(e.res || '').trim()) return String(e.res).trim();
  const c = lerConjunto(e.tp, e.pts, e); if (c?.t) return c.t;
  const l = (e.pts || []).map(r => lerLinha(e.tp, r, e)).filter(Boolean); return l.length === 1 ? l[0].t : '';
}
