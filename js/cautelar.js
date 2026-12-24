// Regras da vistoria cautelar de vizinhança: nível, situação da obra, posição do imóvel, acabamentos, conservação e acesso.
// Base: ABNT NBR 13752:2024 (item 7.3.3.2) e Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025). Textos próprios.
import { lerPos } from './numero.js';
export const NORMA_CAUTELAR = 'IBAPE/SP – Norma de Vistoria Cautelar de Vizinhança (2025)';

// ---------- nível da vistoria ----------
export const NIVEIS = [
  ['1', 'Nível 1: só por fora', 'parte externa do imóvel, com os sinais visíveis de fragilidade ou risco'],
  ['2', 'Nível 2: por fora e por dentro', 'parte externa e interna, com tipologia, padrão construtivo, acabamentos, conservação e anomalias'],
  ['3', 'Nível 3: completa', 'o mesmo do nível 2, mais fachadas, coberturas, captação de água da chuva, pisos externos, vegetação e cursos d\'água'],
];
const NIVEL_VIA = 'parte externa da via (pista, guias, calçadas, drenagem e sinalização), com os sinais visíveis de fragilidade ou risco';
export const ehViario = v => v.cautelar?.objeto === 'viario';
// sem escolha: a rua é sempre nível 1; a edificação segue o que foi vistoriado
export function nivelSugerido(v) {
  if (ehViario(v)) return '1';
  const t = new Set(v.ambientes.filter(a => a.tipo !== 'G').map(a => a.tipo));
  return !t.has('I') ? '1' : t.has('T') && t.has('X') ? '3' : '2';
}
export const nivelDe = v => (ehViario(v) ? '1' : v.cautelar?.nivel || '');
export const textoNivel = v => { const k = nivelDe(v), n = NIVEIS.find(x => x[0] === k); return n ? `Nível ${k}: ${ehViario(v) ? NIVEL_VIA : n[2]}` : ''; };
// itens só do nível 3: aparecem nele ou quando já têm resposta (o nível pode mudar no meio do trabalho)
export const itemDoNivel = (i, a, v) => !i.n3 || nivelDe(v) === '3' || !!a.itens?.[i.id]?.s;

// ---------- situação da obra na data da vistoria ----------
export const SITUACOES_OBRA = ['Não começou', 'Em demolição', 'Em escavação ou fundação', 'Já em andamento'];
const QUANDO = {
  'Em demolição': ['durante a demolição no terreno da obra vizinha', 'em demolição'],
  'Em escavação ou fundação': ['durante a escavação ou a fundação da obra vizinha', 'em fase de escavação ou fundação'],
  'Já em andamento': ['com a obra vizinha já em andamento', 'em andamento'],
};
export const jaComecou = v => !!QUANDO[v.cautelar?.obra?.situacao];
export const naoComecou = v => { const o = v.cautelar?.obra || {}; return o.situacao === SITUACOES_OBRA[0] || (!o.situacao && !!o.inicio && o.inicio > (v.vistoria?.data || '')); };
// momento da vistoria em relação à obra, para as frases do laudo. Se ninguém informou a situação, o laudo não diz que foi antes da obra. ini: o que vem antes, na frase
export const quandoObra = (v, ini = '') => { const t = QUANDO[v.cautelar?.obra?.situacao]?.[0] || (naoComecou(v) ? 'antes do início da obra vizinha' : ''); return t && `${ini}${t}`; };
export const faseObra = v => QUANDO[v.cautelar?.obra?.situacao]?.[1] || '';

// ---------- posição em relação à obra (croqui de situação) ----------
// quem olha é quem está na rua, de frente para a obra
export const POSICOES = {
  edificacao: [
    ['dir', 'À direita, na divisa', 'à direita da obra, fazendo divisa com ela'], ['esq', 'À esquerda, na divisa', 'à esquerda da obra, fazendo divisa com ela'],
    ['fun', 'Nos fundos, na divisa', 'nos fundos da obra, fazendo divisa com ela'], ['fre', 'Em frente, do outro lado da rua', 'em frente à obra, do outro lado da rua'],
    ['qua', 'Na mesma quadra, sem divisa', 'na mesma quadra da obra, sem fazer divisa com ela'], ['out', 'Em outra quadra', 'em outra quadra, próxima à obra'],
    ['pre', 'No mesmo prédio', 'no mesmo prédio onde a obra será feita'],
  ],
  viario: [
    ['vfr', 'Rua da frente da obra', 'em frente à obra'], ['vla', 'Rua lateral da obra', 'na lateral da obra'], ['vfu', 'Rua dos fundos da obra', 'nos fundos da obra'],
    ['vac', 'Rua de acesso, por onde passam os caminhões', 'no caminho de acesso à obra'],
  ],
};
export const posicoes = v => POSICOES[ehViario(v) ? 'viario' : 'edificacao'];
export const posicao = v => posicoes(v).find(p => p[0] === v.cautelar?.situacao?.pos) || null;

const num = s => lerPos(s);
const xml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const COR = { terra: '#a64a35', graf: '#1d1a19', cinza: '#6b625c', bege: '#eee5da', linha: '#b9aa9a', rua: '#dcd5cc', branco: '#ffffff' };
// Desenho esquemático, visto de cima, sem escala: a obra hachurada, o imóvel (ou a via) em destaque e as ruas.
// O mesmo desenho serve para a tela e para o PDF. fonte: nome da letra (no PDF, a letra do laudo).
export function croquiSituacao(v, fonte = 'sans-serif') {
  const p = posicao(v); if (!p) return '';
  const k = p[0], d = num(v.cautelar?.obra?.distancia), W = 520, H = ['fre', 'out'].includes(k) ? 312 : 258, o = [];   // só há desenho do outro lado da rua quando o imóvel está lá
  const ret = (x, y, w, h, f, c = COR.linha, e = 1, extra = '') => o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${c}" stroke-width="${e}" ${extra}/>`);
  const txt = (x, y, t, c = COR.graf, s = 12, b = false, a = 'middle') => o.push(`<text x="${x}" y="${y}" font-family="${fonte}" font-size="${s}" font-weight="${b ? 700 : 400}" fill="${c}" text-anchor="${a}">${xml(t)}</text>`);
  const lin = (x1, y1, x2, y2, c = COR.linha, e = 1, tr = '') => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${e}" ${tr ? `stroke-dasharray="${tr}"` : ''}/>`);
  const hach = (x, y, w, h) => { for (let i = 10; i < w + h; i += 11) lin(x + Math.max(0, i - h), y + Math.min(i, h), x + Math.min(i, w), y + Math.max(0, i - w), '#cdbfae', 1); };
  const via = ehViario(v), alvoRua = { vfr: 'frente', vla: 'lado', vfu: 'fundos', vac: 'acesso' }[k];
  ret(0.5, 0.5, W - 1, H - 1, COR.branco, COR.linha, 1);
  // quadra central: 3 lotes na frente e 3 nos fundos; ruas em volta
  const X0 = 80, Y0 = 62, LW = 104, LH = 74, QW = LW * 3, QH = LH * 2;
  const rua = (x, y, w, h, sel) => ret(x, y, w, h, sel ? '#f1d9d0' : COR.rua, sel ? COR.terra : COR.rua, sel ? 2 : 0.5);
  rua(1, 26, W - 2, 28, alvoRua === 'fundos'); rua(X0 + QW + 8, 58, 30, QH + 8, alvoRua === 'lado'); rua(1, Y0 + QH + 8, W - 2, 34, alvoRua === 'frente');
  if (alvoRua === 'acesso') { rua(1, Y0 + QH + 8, W - 2, 34, false); ret(1, Y0 + QH + 8, X0 + LW - 6, 34, '#f1d9d0', COR.terra, 2); }
  for (let l = 0; l < 2; l++) for (let c = 0; c < 3; c++) ret(X0 + c * LW, Y0 + l * LH, LW, LH, '#faf7f3');
  const lote = { dir: [2, 1], esq: [0, 1], fun: [1, 0], qua: [0, 0] }[k], ob = [X0 + LW, Y0 + LH];
  ret(ob[0], ob[1], LW, LH, COR.bege, COR.graf, 1.4); hach(ob[0], ob[1], LW, LH); ret(ob[0], ob[1], LW, LH, 'none', COR.graf, 1.4);
  ret(ob[0] + 22, ob[1] + 26, LW - 44, 22, COR.branco, 'none', 0); txt(ob[0] + LW / 2, ob[1] + 41, 'OBRA', COR.graf, 13, true);
  // rótulos das ruas
  txt(['fre', 'out'].includes(k) ? X0 + LW / 2 : X0 + QW / 2, Y0 + QH + 30, 'rua da frente da obra', alvoRua === 'frente' ? COR.terra : COR.cinza, 12.5, alvoRua === 'frente');
  txt(X0 + QW / 2, 44, 'rua dos fundos', alvoRua === 'fundos' ? COR.terra : COR.cinza, 12.5, alvoRua === 'fundos');
  o.push(`<g transform="translate(${X0 + QW + 27} ${Y0 + QH / 2}) rotate(-90)"><text x="0" y="0" font-family="${fonte}" font-size="12.5" font-weight="${alvoRua === 'lado' ? 700 : 400}" fill="${alvoRua === 'lado' ? COR.terra : COR.cinza}" text-anchor="middle">rua lateral</text></g>`);
  const imovel = (x, y, w, h) => { ret(x, y, w, h, '#f1d9d0', COR.terra, 2); txt(x + w / 2, y + h / 2 - 2, 'IMÓVEL', COR.terra, 12, true); txt(x + w / 2, y + h / 2 + 13, 'VISTORIADO', COR.terra, 10, true); };
  const cota = (x1, y1, x2, y2, tx, ty) => { if (!d) return; lin(x1, y1, x2, y2, COR.terra, 1.2, '4 3'); o.push(`<circle cx="${x1}" cy="${y1}" r="2.6" fill="${COR.terra}"/><circle cx="${x2}" cy="${y2}" r="2.6" fill="${COR.terra}"/>`); txt(tx, ty, `${String(d).replace('.', ',')} m`, COR.terra, 11, true, 'start'); };
  if (lote) { imovel(X0 + lote[0] * LW, Y0 + lote[1] * LH, LW, LH); if (k === 'qua') cota(X0 + LW, Y0 + LH - 22, ob[0] + 14, ob[1] + 8, ob[0] + 20, ob[1] - 8); }
  const yb = Y0 + QH + 50;   // outro lado da rua da frente
  if (k === 'fre') { imovel(ob[0], yb, LW, 46); cota(ob[0] + LW / 2, ob[1] + LH, ob[0] + LW / 2, yb, ob[0] + LW / 2 + 8, Y0 + QH + 30); }
  if (k === 'out') { imovel(W - 96, yb, 88, 46); cota(ob[0] + LW, ob[1] + LH, W - 96, yb + 8, ob[0] + LW + 44, yb + 6); }
  if (k === 'pre') { ret(ob[0] + 6, ob[1] + 52, LW - 12, 18, '#f1d9d0', COR.terra, 1.6); txt(ob[0] + LW / 2, ob[1] + 65, 'IMÓVEL VISTORIADO', COR.terra, 8, true); }
  if (k === 'vfr') txt(W - 10, Y0 + QH + 30, 'VIA VISTORIADA', COR.terra, 12, true, 'end');
  if (k === 'vfu') txt(W - 10, 44, 'VIA VISTORIADA', COR.terra, 12, true, 'end');
  if (k === 'vac') txt(10, Y0 + QH + 30, 'VIA VISTORIADA', COR.terra, 12, true, 'start');
  if (k === 'vla') { txt(W - 6, Y0 + 20, 'VIA', COR.terra, 12, true, 'end'); txt(W - 6, Y0 + 34, 'VISTORIADA', COR.terra, 10, true, 'end'); }
  // legenda do topo
  txt(8, 18, 'Vista de cima, sem escala', COR.cinza, 12, false, 'start'); if (!via) txt(W - 8, 18, 'direita e esquerda de quem olha a obra da rua', COR.cinza, 12, false, 'end');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${o.join('')}</svg>`;
}
export const fraseSituacao = v => {
  const p = posicao(v), d = num(v.cautelar?.obra?.distancia); if (!p) return '';
  return `${ehViario(v) ? 'A via vistoriada' : 'O imóvel vistoriado'} fica ${p[2]}${d ? `, a cerca de ${String(d).replace('.', ',')} m` : ''}.${['dir', 'esq'].includes(p[0]) ? ' Direita e esquerda são as de quem olha a obra da rua.' : ''}`;
};

// ---------- características do imóvel ----------
export const VEDACOES = ['Bloco cerâmico', 'Bloco de concreto', 'Tijolo maciço', 'Madeira', 'Gesso acartonado', 'Não identificada'];
export const TERRENOS = ['Plano', 'Em aclive', 'Em declive', 'Irregular'], NIVEIS_OBRA = ['No mesmo nível', 'Mais alto', 'Mais baixo'];   // desnível entre os lotes importa quando a obra escava
export const CONTENCOES = ['Não há', 'Muro de arrimo', 'Cortina de concreto', 'Gabião', 'Talude', 'Não identificada'];
export const OCUPACOES = ['Ocupado', 'Desocupado', 'Em reforma'];
export const ACABAMENTOS = [
  ['piso', 'Piso', ['Cerâmica', 'Porcelanato', 'Laminado ou vinílico', 'Madeira', 'Pedra', 'Granilite', 'Cimentado']],
  ['parede', 'Parede', ['Pintura', 'Azulejo ou cerâmica', 'Textura', 'Papel de parede', 'Madeira', 'Sem revestimento']],
  ['forro', 'Teto e forro', ['Laje com pintura', 'Gesso', 'PVC', 'Madeira', 'Telha aparente']],
  ['esq', 'Portas e janelas', ['Alumínio', 'Aço', 'Madeira', 'PVC', 'Vidro temperado']],
  ['fach', 'Fachada', ['Pintura', 'Textura', 'Cerâmica ou pastilha', 'Pedra', 'Tijolo aparente', 'Concreto aparente', 'Vidro']],
];
// Conservação: as nove classes usadas pelo IBAPE/SP (escala de Heidecke). A explicação é nossa, para escolher no local.
export const CLASSES_CONSERVACAO = [
  ['a', 'Nova', 'até 2 anos ou reforma geral recente, sem nada a fazer'],
  ['b', 'Entre nova e regular', 'até 2 anos ou reforma geral recente, pede só uma demão de pintura'],
  ['c', 'Regular', 'pintura e alguma fissura superficial'],
  ['d', 'Entre regular e reparos simples', 'pintura e fissuras ou trincas em poucos pontos'],
  ['e', 'Reparos simples', 'pintura geral e fissuras em vários pontos, sem mexer na estrutura'],
  ['f', 'De reparos simples a importantes', 'algum reparo na estrutura, no telhado ou nas instalações'],
  ['g', 'Reparos importantes', 'grande parte da estrutura, do telhado, das instalações ou dos acabamentos'],
  ['h', 'De reparos importantes a sem valor', 'recuperar a estrutura e trocar quase todo o resto'],
  ['i', 'Sem valor', 'em ruína'],
];
export const classeCons = t => CLASSES_CONSERVACAO.find(c => c[1] === t) || null;
export const PADROES = ['Econômico', 'Simples', 'Médio', 'Superior', 'Fino', 'Luxo'];
// lista de chips com o valor antigo, se o trabalho foi feito com a lista anterior do app
export const comAntigo = (lista, atual) => (atual && !lista.includes(atual) ? [...lista, atual] : lista);

// ---------- acesso ao imóvel ----------
export const ACESSOS = [
  ['ok', 'Autorizado', ''],
  ['fora', 'Só na parte de fora', 'O responsável pelo imóvel autorizou só a vistoria da parte externa.'],
  ['nao', 'Recusado', 'O responsável pelo imóvel não autorizou a entrada.'],
  ['aus', 'Ninguém no local', 'Não foi encontrado no local quem autorizasse a entrada.'],
];
export const acessoDe = v => (ehViario(v) ? 'ok' : v.cautelar?.acesso || '');
export const semAcesso = v => ['fora', 'nao', 'aus'].includes(acessoDe(v));
export const textoAcesso = v => {
  const a = ACESSOS.find(x => x[0] === acessoDe(v)), t = String(v.cautelar?.tentativas || '').trim().replace(/\.$/, ''); if (!a || !a[2]) return '';
  return `${a[2]} Por isso, as constatações se limitam ao que pôde ser visto por fora.${t ? ` Tentativas de contato: ${t}.` : ''}`;
};
// quem definiu os imóveis a vistoriar na área de influência da obra
export const AREA_POR = [['cont', 'Pelo contratante', 'pelo contratante'], ['est', 'Por estudo técnico', 'com base em estudo técnico fornecido pelo contratante'], ['nos', 'Por nós, com o contratante', 'em conjunto com o contratante']];
export const cautelarNova = () => ({ nivel: '', acesso: '', tentativas: '', ocupacao: '', vedacoes: '', contencao: '', aderidos: '', acab: { piso: [], parede: [], forro: [], esq: [], fach: [] }, situacao: { pos: '', img: null } });
