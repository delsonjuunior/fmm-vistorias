// Reunião com o cliente: assunto, link da sala, convite e o que falta avisar. Regras e textos, sem tela.
// A reunião é uma tarefa com hora marcada e alguns campos a mais: meio (meet, pres ou tel), link, local, com (o contato) e avisado.
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import { linkNovo } from './gagenda.js';

const { cheio } = R, DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const dia = d => `${DIAS[new Date(`${d}T12:00`).getDay()]}, ${+d.slice(8)} de ${G.MESES[+d.slice(5, 7) - 1]}`;
export const MEET = 'https://meet.google.com/', NA_HORA = 60;   // NA_HORA: minutos que a conta gratuita dá para três pessoas ou mais

// ---------- o link ----------
// o que a pessoa colou: o link da sala, só o código ou o texto inteiro do convite. Vale também a sala de outro serviço, quando é o cliente que convida
export function lerLink(t) {
  const s = String(t ?? '').trim(); if (!s) return { erro: 'Cole aqui o link da reunião.' };
  const m = /meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})(?![a-z-])/i.exec(s) || /^([a-z]{3}-[a-z]{4}-[a-z]{3})$/i.exec(s); if (m) return { url: MEET + m[1].toLowerCase() };
  const u = (/https?:\/\/[^\s<>"'`]+/i.exec(s)?.[0] || '').replace(/[.,;:)\]]+$/, ''), casa = (() => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } })();
  if (/^meet\.google\.com$/.test(casa) ? !/\/lookup\/./.test(u) : /meet\.google\.com/i.test(s) && !casa) return { erro: 'Este é o endereço da página do Meet. O da sala tem um código no fim, como meet.google.com/abc-defg-hij.' };
  if (/(^|\.)calendar\.google\.com$|^calendar\.app\.google$/.test(casa)) return { erro: 'Este é o link do compromisso na agenda. Copie o da videochamada, que começa com meet.google.com.' };
  return casa.includes('.') ? { url: u } : { erro: 'Não achei um link aqui. O da sala começa com https://meet.google.com/.' };
}
// o nome do serviço de vídeo, pelo endereço
export const servicoDe = url => { const h = (() => { try { return new URL(url).hostname; } catch { return ''; } })(); return !h || /(^|\.)google\.com$/.test(h) ? 'Google Meet' : /(^|\.)zoom\.(us|com)$/.test(h) ? 'Zoom' : /(^|\.)teams\.(microsoft|live)\.com$/.test(h) ? 'Teams' : 'Por vídeo'; };
export const como = a => ({ meet: servicoDe(a.link), pres: 'Presencial', tel: 'Por telefone' }[G.meioDe(a)] || '');
export const semSala = a => G.meioDe(a) === 'meet' && !cheio(a.link);

// ---------- assunto ----------
// sugestões conforme a etapa do serviço
export function assuntos(s) {
  const e = s?.etapa, doc = `Apresentar o ${s ? G.nomeDoc(s.tipo) : 'laudo'}`, vis = !!s && G.ehVisita(s.tipo), l = !s ? ['Entender o pedido', 'Apresentar a proposta', doc] : e === 'contato' ? ['Entender o pedido', 'Apresentar a proposta'] : ['proposta', 'perdido'].includes(e) ? ['Apresentar a proposta', 'Acertar a proposta'] : G.tipoServ(s.tipo).mensal ? ['Reunião do mês', 'Apresentar o relatório'] : vis ? ['Combinar a visita', 'Próximos passos'] : ['fechado', 'execucao'].includes(e) ? ['Combinar a vistoria', doc] : [doc, 'Próximos passos'];
  return [...l, 'Tirar dúvidas'];
}
// apresentar o laudo tem tipo próprio: é ele que dá baixa no lembrete de depois da entrega
export const tipoDe = (titulo, antes = '') => (/^apresentar o /i.test(titulo || '') || (antes === 'Apresentar o laudo' && !/^(entender|apresentar a|acertar|combinar|tirar|reuni[ãa]o)/i.test(titulo || '')) ? 'Apresentar o laudo' : 'Reunião');
export const titulo = a => { const t = cheio(a.titulo) ? a.titulo.trim() : a.tipo; return /^reuni[ãa]o/i.test(t) ? t : `Reunião: ${t}`; };

// ---------- com quem ----------
// l: os contatos com telefone ou e-mail, na ordem de quem cuida do assunto. O escolhido vem primeiro
export const ordenar = (l, a) => { const k = l.find(x => x.id === a.com); return k ? [k, ...l.filter(x => x !== k)] : l; };

// ---------- o convite ----------
export const marca = a => [a.data, a.hora, G.meioDe(a), a.link || '', a.local || ''].join('|');
// o que o cliente ainda não sabe: 'novo' nada foi avisado · 'link' só faltava a sala · 'hora' mudou o dia ou a hora · 'mudou' o resto · '' está tudo dito
export function falta(a) {
  if (!a.avisado) return 'novo'; const [d, h, m, l] = String(a.avisado.q).split('|'), agora = marca(a); if (a.avisado.q === agora) return '';
  return d !== a.data || h !== a.hora ? 'hora' : m === 'meet' && G.meioDe(a) === 'meet' && !l && a.link ? 'link' : 'mudou';
}
const ABRE = { novo: 'Marquei a nossa reunião:', hora: 'Precisei mudar a nossa reunião. Fica assim:', link: 'Segue o link da nossa reunião:', mudou: 'A nossa reunião mudou. Fica assim:', '': 'Passando para lembrar da nossa reunião:' };
// oi: a saudação · tel: o número que vai receber a ligação · onde: o endereço, quando é presencial
export function convite(a, { oi, E, tel = '', onde = '' }) {
  const q = falta(a), meio = G.meioDe(a), sv = servicoDe(a.link), min = Ag.duraTar(a);
  const lugar = meio === 'meet' ? (cheio(a.link) ? `${sv === 'Por vídeo' ? 'Link' : `Link do ${sv}`}: ${a.link}` : `Vai ser pelo ${sv}. Mando o link antes da reunião.`) : meio === 'tel' ? (cheio(tel) ? `Vai ser por telefone: eu ligo para ${tel}.` : 'Vai ser por telefone. Qual é o melhor número?') : `Local: ${cheio(onde) ? onde : 'a combinar'}`;
  return [`${oi} Tudo bem?`, ABRE[q], [`Assunto: ${a.titulo || a.tipo}`, `Dia: ${dia(a.data)}`, `Hora: ${Ag.falaHora(a.hora)}, com duração de ${Ag.falaDura(min)}`, lugar].join('\n'),
    meio === 'meet' && cheio(a.link) && sv === 'Google Meet' && q !== '' ? 'No computador, o link abre no navegador. No celular, o mais fácil é usar o aplicativo Google Meet.' : '',
    q === '' ? 'Até lá!' : q === 'link' ? 'Qualquer dificuldade para entrar, me avise por aqui.' : 'Esse horário funciona para você? Se não der, me diga qual é o melhor.', E.nome].filter(Boolean).join('\n\n');
}

// ---------- no Google ----------
// sem agenda ligada: a página do Google abre com o compromisso preenchido, a sala do Meet e o cliente como convidado. A pessoa confere e salva
export const linkGoogle = (a, { c, email = '', E }) => linkNovo({ t: [titulo(a), c && R.nomeCli(c)].filter(Boolean).join(' · '), data: a.data, hora: a.hora, min: Ag.duraTar(a), obs: [E.nome, cheio(E.telefone) && `Contato: ${E.telefone}`].filter(Boolean).join('\n'), email, meet: true });
