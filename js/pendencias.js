// O que falta para emitir o laudo, com o endereço da tela e do campo que resolvem cada ponto.
// g: 'r' = faz falta no laudo; 'a' = vale conferir. O app avisa, mas quem decide emitir é o profissional.
import { progressoAmbiente, numerarNCs, nomeAmb, plantaDoAmb, ambientesOrdenados, prefixo } from './laudo.js';

export const SECOES = [['dados', 'Dados'], ['itens', 'Checklist'], ['fichas', 'Fichas'], ['croqui', 'Croqui'], ['anexos', 'ART e fotos'], ['ass', 'Assinatura']];

// x: { docRuim: o CPF ou CNPJ digitado não confere; rt: nome do responsável técnico sem assinatura salva }
export function pendencias(v, x = {}) {
  const out = [], raiz = `#/v/${v.id}`, por = (sec, g, t, link, det = '') => out.push({ sec, g, t, link: `${raiz}/${link}`, det });
  const caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario', op = v.opcionais || {}, im = v.imovel, vi = v.vistoria, pre = prefixo(v), rev = v.revisao !== 'R00';
  const vazio = s => !String(s || '').trim();
  // dados
  if (vazio(v.numero) || /^0+\//.test(v.numero)) por('dados', 'r', 'Número do laudo', 'dados/numero', 'ainda está com o número provisório');
  if (vazio(v.cliente.nome)) por('dados', 'r', 'Nome do contratante', 'dados/cliente.nome');
  if (vazio(im.endereco)) por('dados', 'r', via ? 'Logradouro e trecho' : 'Endereço do imóvel', 'dados/imovel.endereco');
  if (vazio(vi.data)) por('dados', 'r', 'Data da vistoria', 'dados/vistoria.data');
  if (vazio(im.cidade)) por('dados', 'a', 'Cidade e estado', 'dados/imovel.cidade');
  if (x.docRuim) por('dados', 'a', 'CPF ou CNPJ', 'dados/cliente.cpf', 'os dígitos não conferem');
  if (!caut && v.tipoLaudo === 'recebimento' && vazio(im.unidade)) por('dados', 'a', 'Unidade', 'dados/imovel.unidade');
  if (caut && vazio(v.cautelar?.obra?.desc)) por('dados', 'a', 'Obra vizinha: o que será executado', 'dados/cautelar.obra.desc');
  if (rev && vazio(v.revistoria?.data)) por('dados', 'r', 'Data da revistoria', 'rev');
  // checklist
  if (!v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P')) por('itens', 'r', via ? 'Nenhum trecho cadastrado' : 'Nenhum ambiente cadastrado', '', 'adicione na lista da vistoria');
  for (const a of ambientesOrdenados(v)) {
    const p = progressoAmbiente(a, v), falta = p.total - p.feitos;
    if (falta) por('itens', 'r', nomeAmb(v, a), `a/${a.id}/itens`, `${falta} ${falta > 1 ? 'itens' : 'item'} sem resposta`);
    if (a.tipo !== 'G' && a.tipo !== 'P' && !a.fotoGeral) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/foto`, 'sem foto geral');
    if (op.areas && !caut && 'SMCV'.includes(a.tipo) && !a.med?.ar && !(a.med?.l && a.med?.c)) por('itens', 'a', nomeAmb(v, a), `a/${a.id}/medidas`, 'medição de áreas ligada, sem as medidas');
  }
  // fichas
  const nums = numerarNCs(v), temPlanta = !!v.planta || (v.pavs || []).some(p => p.planta);
  for (const n of [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10))) {
    const a = v.ambientes.find(y => y.id === n.ambId), t = `${nums[n.id]} · ${n.titulo || 'sem título'}`;
    if (vazio(n.titulo)) por('fichas', 'r', t, `nc/${n.id}/titulo`, 'sem título');
    if (!n.fotos.length) por('fichas', 'r', t, `nc/${n.id}/fotos`, 'sem foto');
    if (rev && !n.novaRev && !n.rev?.s) por('fichas', 'r', t, `nc/${n.id}/revistoria`, 'sem o resultado da revistoria');
    if (vazio(n.local)) por('fichas', 'a', t, `nc/${n.id}/local`, 'sem o local exato');
    if (op.croqui && a && plantaDoAmb(v, a) && !n.croqui) por('croqui', 'a', t, `nc/${n.id}/croqui`, 'sem marcação na planta');
  }
  if (op.croqui && !temPlanta) por('croqui', 'r', 'Planta ou croqui', 'planta', 'a opção está ligada, mas não há planta');
  // ART e fotos do imóvel
  if (op.art && vazio(v.responsavel.art)) por('anexos', 'r', 'Número da ART', 'art');
  if (op.art && !v.artFotos.length) por('anexos', 'r', 'PDF da ART', 'art', 'não foi enviado');
  if (op.fotosImovel && !v.fotosImovel.length) por('anexos', 'a', via ? 'Fotos gerais da via' : 'Fotos gerais do imóvel', 'fotos', 'a opção está ligada, mas não há foto');
  // assinatura: não tem tela própria, é resolvida na tela de emissão
  if (!v.assinatura) out.push({ sec: 'ass', g: 'r', t: 'Assinatura do laudo', det: 'você assina ao gerar o PDF', acao: 'assinar' });
  if (x.rt) out.push({ sec: 'ass', g: 'a', t: `Assinatura de ${x.rt}`, det: 'responsável técnico, sem assinatura salva', acao: 'rt' });
  return out;
}

// Situação de um trabalho para a lista do início: etapa atual, o que fazer em seguida e se está parado
export function situacao(v, agora = Date.now()) {
  if (v.tipoLaudo === 'croqui') return { grupo: 'croqui', etapas: null };
  const tot = v.ambientes.reduce((s, a) => { const p = progressoAmbiente(a, v); return [s[0] + p.feitos, s[1] + p.total]; }, [0, 0]);
  const temAmb = v.ambientes.some(a => a.tipo !== 'G' && a.tipo !== 'P'), rev = v.revisao !== 'R00';
  const dados = !!(String(v.cliente.nome || '').trim() && String(v.imovel.endereco || v.imovel.empreendimento || '').trim());
  const aVer = rev ? v.ncs.filter(n => !n.novaRev && !n.rev?.s).length : 0;
  const itens = temAmb && tot[0] === tot[1] && !aVer, emit = !!v.emitidoEm;
  const dias = Math.floor((agora - new Date(v.atualizadoEm || v.criadoEm || agora).getTime()) / 864e5);
  const prox = emit ? '' : !dados ? 'completar os dados' : !temAmb ? 'cadastrar os ambientes' : aVer ? `verificar ${aVer} ${prefixo(v)} na revistoria` : !itens ? `responder ${tot[1] - tot[0]} itens` : 'conferir e emitir';
  return { grupo: emit ? 'emitido' : 'andamento', etapas: [dados ? 2 : 1, itens ? 2 : tot[0] ? 1 : 0, emit ? 2 : 0], abertos: tot[1] - tot[0], pct: tot[1] ? Math.round(100 * tot[0] / tot[1]) : 0, prox, dias: emit ? 0 : dias, tela: !dados ? '/dados' : prox === 'conferir e emitir' ? '/pend' : aVer ? '/rev' : '' };
}
