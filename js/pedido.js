// Pedido colado: lê o e-mail do formulário do site ou uma conversa do WhatsApp e separa nome, telefone, e-mail, cidade, endereço, assunto e relato.
// Tudo acontece no aparelho, por regras simples. O que o app não reconhece fica no relato, e a pessoa confere antes de criar o serviço.
const cheio = s => s !== false && !!String(s ?? '').trim(), simples = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ROTULOS = [
  ['nome', /^(seu |nome do )?(nome( completo)?|contato|cliente|solicitante)$/], ['telefone', /^(whatsapp|whats|telefone|celular|fone|tel)( whatsapp| celular)?$/], ['email', /^(seu )?e ?mail( opcional)?$/],
  ['cidade', /^(cidade( e bairro)?|bairro( e cidade)?|municipio|localidade|local)$/], ['endereco', /^(endereco( completo| do imovel)?|rua|logradouro)$/], ['imovel', /^(tipo de imovel|imovel)$/],
  ['predio', /^((nome do )?(condominio|edificio|empreendimento)|empresa)$/], ['assunto', /^(qual e o problema|assunto|servico( desejado)?|tipo de servico|problema)$/], ['relato', /^(o que esta acontecendo|relato|mensagem|descricao( do problema)?|comentarios?|detalhes)$/],
];
const rotulo = t => ROTULOS.find(([, re]) => re.test(simples(t)))?.[0] || '';
// linhas que não são do pedido: rodapés de e-mail e avisos do formulário
const LIXO = /^(novo (pedido|contato|lead|formulario)( .{0,40})?$|enviado (do|pelo|via)|sent from|selecione$|enviar para avaliacao|retornamos em horario|esta mensagem|este e ?mail|nao responda|assunto do e ?mail|para:|cc:|data:|de:)/;

// assunto → serviço. As primeiras linhas são as opções do formulário do site; depois, palavras de conversa. t: 'texto' também serve de pista no relato
const SERV = [
  ['assist', /assistencia tecnica( judicial)?|assistente tecnico|sou advogad/], ['pericia', /pericia|perito|laudo.{0,20}processo|processo judicial/], ['assess', /assessoria|plano de manutencao|consultoria condominial|acompanhamento mensal/],
  ['auto', /autovistoria/], ['caut', /cautelar|obra vizinha|registrar o entorno|vizinhos? .{0,30}obra|obra .{0,20}(do|no|ao) (lado|vizinho)/], ['areas', /areas comuns/],
  ['loc', /(vistoria|laudo)( \S+){0,3} (locacao|aluguel|inquilin[oa])|vistoria de (entrada|saida)|(devolver|devolucao|entregar).{0,30}(alugad[oa]|inquilin|locador|imobiliaria)|(alugar|alugando|locacao|aluguel).{0,40}(vistoria|laudo)/],
  ['compra', /(vou |quero |antes de |penso em |pretendo |interess\w+ em )comprar|compra de|imovel usado|comprando/], ['receb', /(receber|entrega|pegar|retirar).{0,18}chaves?|imovel novo|vistoria de (entrega|recebimento)|recebimento d[eo]/],
  ['insp', /inspecao predial|laudo do predio|laudo predial/], ['orient', /visita (tecnica )?(de|para) orientacao|orientacao tecnica|\bso (uma )?orientacao/], ['visita', /visita (tecnica )?(de|para) levantamento/], ['invest', /infiltra|umidade|mofo|bolor|trinca|fissura|rachadura|vazamento|descolamento|desplac|soltando|estufad|gotejando|problema construtivo|imovel com defeitos|patologi/], ['const', /constatacao/], ['parecer', /parecer/],
];
export const servicoDe = t => SERV.find(([, re]) => re.test(simples(t)))?.[0] || '';
const IMOVEL = [['edificio', /predio|condominio|edificio/], ['apartamento', /apartamento|apto|\bap\b|cobertura|kitnet|studio/], ['obra', /terreno|obra em andamento/], ['comercial', /comercial|loja|sala|escritorio/], ['galpao', /galpao/], ['casa', /casa|sobrado/]];
export const imovelDe = (t, tipos) => { const s = simples(t), k = IMOVEL.find(([, re]) => re.test(s))?.[0] || ''; return tipos.some(x => x[0] === k) ? k : ''; };

const DDD = /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])/;
export function telefoneDe(t) {
  for (const m of String(t || '').matchAll(/(?:\+?55[\s.-]*)?\(?\d{2}\)?[\s.-]*9?[\s.-]?\d{4}[\s.-]?\d{4}(?!\d)/g)) { let d = m[0].replace(/\D/g, ''); if (d.length > 11) d = d.replace(/^55/, ''); if ((d.length === 11 && d[2] === '9' || d.length === 10) && DDD.test(d)) return { v: d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`, bruto: m[0] }; } return null;
}
const NOME = "((?:[A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+)(?: (?:d[aeo]s? )?[A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+){0,4})";
const EU = [new RegExp(`(?:[Mm]eu nome é|[Mm]e chamo|[Aa]qui (?:é|quem fala é) (?:a |o )?|[Ss]ou (?:a |o )?)\\s*${NOME}`), new RegExp(`(?:[Aa]tt\\.?|[Aa]tenciosamente|[Oo]brigad[oa]|[Aa]braços?)[,.!\\s-]*\\n?\\s*${NOME}\\s*$`, 'm')];
const CARGO = /^(S[ií]ndic|Advogad|Morador|Propriet|Zelador|Engenheir|Arquitet|Corretor|Locat|Dono|Dona)/;
const VIA = /\b(?:R(?:ua|\.)|Av(?:enida|\.)|Al(?:ameda|\.)|Travessa|Tv\.|Pra[cç]a|P[cç]a\.|Rodovia|Estrada|Largo)\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ý0-9][^\n,;.]{1,60}(?:,?\s*(?:n[ºo°.]*\s*)?\d{1,5}\b(?:\s*[-,]\s*(?:ap(?:to|artamento)?\.?|bloco|bl\.?|casa|sala|conj\.?)\s*[\w-]+)?)?/;
const UF = 'AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO';
const CIDADES = ['Santos', 'São Vicente', 'Guarujá', 'Praia Grande', 'Cubatão', 'Bertioga', 'Mongaguá', 'Itanhaém', 'Peruíbe', 'São Paulo', 'São Bernardo do Campo', 'Santo André', 'São Caetano do Sul', 'Campinas', 'Guarulhos', 'Osasco'];
export function cidadeDe(t) {
  const m = String(t || '').match(new RegExp(`([A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+(?: (?:d[aeo]s? )?[A-ZÀ-Ý][A-Za-zÀ-ÿ'’]+){0,3})\\s*[/-]\\s*(${UF})\\b`)); if (m) return `${m[1]}/${m[2]}`;
  const s = ` ${simples(t)} `, c = CIDADES.filter(x => s.includes(` ${simples(x)} `)).sort((a, b) => b.length - a.length)[0]; return c ? `${c}/SP` : '';
}
// linhas de conversa exportada: "[25/12/2026 09:41] Fulano: texto" ou "25/12/2026 09:41 - Fulano: texto"
const CONVERSA = /^\u200e?\[?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?,?\s+\d{1,2}:\d{2}(?::\d{2})?\]?\s*(?:-\s*)?([^:]{1,60}):\s*(.*)$/;

// texto colado → { nome, telefone, email, cidade, bairro, endereco, predio, papel, imovel (texto), servico (código), relato, rotulos (quantos campos com nome), falantes, falante }.
// nossos: nomes da equipe, para não virar o cliente da conversa. quem: a pessoa escolhida, quando a conversa tem mais de uma de fora
export function lerPedido(txt, nossos = [], quem = '') {
  let linhas = String(txt || '').replace(/\r/g, '').replace(/[\u00A0\u200b]/g, ' ').split('\n').map(l => l.trim()); const o = { nome: '', telefone: '', email: '', cidade: '', endereco: '', predio: '', imovel: '', assunto: '', relato: '' }, nos = nossos.map(simples).filter(x => x.length > 2);
  // conversa: fica só com as falas de quem não é da empresa
  if (linhas.filter(l => CONVERSA.test(l)).length) {
    const falas = []; for (const l of linhas) { const m = l.match(CONVERSA); if (m) falas.push({ q: m[1].trim(), t: [m[2]] }); else if (falas.length) falas.at(-1).t.push(l); }
    const nosso = q => nos.some(n => simples(q).includes(n) || n.includes(simples(q))); o.falantes = [...new Set(falas.map(f => f.q))].filter(q => !nosso(q)); o.falante = o.falantes.includes(quem) ? quem : o.falantes[0] || '';
    if (o.falante) { const t = telefoneDe(o.falante); if (t) o.telefone = t.v; else o.nome = o.falante.replace(/^~\s*/, ''); linhas = falas.filter(f => f.q === o.falante).flatMap(f => f.t).filter(l => !/^<.*(oculta|omitted).*>$|^(imagem|foto|v[ií]deo|[áa]udio) ocult/i.test(l)); }
  }
  // "Rótulo: valor", ou o rótulo em uma linha e o valor na de baixo
  const solto = [], vistos = new Set(); let k = '';
  for (const l of linhas) {
    const m = l.replace(/^[*•\-\s]+/, '').match(/^\*?([^:?*]{2,45})\*?\s*[:?]\*?\s*(.*)$/), r = m && rotulo(m[1]), r2 = !r && l.length < 40 ? rotulo(l) : '';
    if (r || r2) vistos.add(r || r2); if (r) { k = r; if (cheio(m[2])) { o[k] = o[k] ? `${o[k]}\n${m[2].trim()}` : m[2].trim(); if (k !== 'relato') k = ''; } continue; }
    if (r2) { k = r2; continue; } if (!cheio(l)) { if (k !== 'relato') k = ''; else if (o.relato) o.relato += '\n'; continue; } if (LIXO.test(simples(l)) || /^[-_=*]{2,}$/.test(l)) { continue; }
    if (k) { o[k] = o[k] ? `${o[k]}${o[k].endsWith('\n') ? '' : '\n'}${l}` : l; if (k !== 'relato') k = ''; } else solto.push(l);
  }
  const resto = solto.join('\n'), tudo = [o.relato, resto].filter(cheio).join('\n');
  const em = (o.email || tudo).match(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/i); o.email = em ? em[0].toLowerCase() : ''; const tel = telefoneDe(o.telefone) || telefoneDe(resto); o.telefone = tel?.v || (o.telefone.replace(/\D/g, '').length > 7 ? o.telefone : '');
  if (!cheio(o.nome)) for (const re of EU) { const m = tudo.match(re); if (m && !CARGO.test(m[1])) { o.nome = m[1]; break; } } const eu = tudo.match(/\bsou (?:a |o )?(s[ií]ndic[oa]|zelador[a]?|propriet[áa]ri[oa]|advogad[oa]|corretor[a]?|morador[a]?|inquilin[oa])/i); o.papel = eu ? eu[1].toLowerCase() : '';
  if (!cheio(o.endereco)) o.endereco = (tudo.match(VIA) || [''])[0].trim().replace(/[\s,-]+$/, ''); if (cheio(o.cidade)) { const c = cidadeDe(o.cidade); o.bairro = c ? o.cidade.replace(new RegExp(c.split('/')[0], 'i'), '').replace(new RegExp(`\\b(${UF})\\b`), '').replace(/^[\s,/-]+|[\s,/-]+$/g, '').replace(/^bairro\s+/i, '') : ''; if (c) o.cidade = c; } else { o.cidade = cidadeDe(tudo); o.bairro = ''; }
  if (!cheio(o.predio)) o.predio = (tudo.match(/\b(?:Condom[ií]nio|Edif[ií]cio|Residencial|Ed\.|Cond\.)\s+(?:Edif[ií]cio |Residencial |Ed\. )?[A-ZÀ-Ý][A-Za-zÀ-ÿ'’0-9]*(?: (?:d[aeo]s? )?[A-ZÀ-Ý0-9][A-Za-zÀ-ÿ'’0-9]*){0,4}/) || [''])[0];
  o.servico = servicoDe(o.assunto) || servicoDe(tudo); if (!cheio(o.imovel)) o.imovel = tudo;
  // no relato fica tudo o que o cliente escreveu; o assunto do formulário entra na frente, porque mostra o que ele escolheu
  const semDados = resto.split('\n').filter(l => l !== o.email && l !== (tel?.bruto || '').trim() && l !== o.nome).join('\n').trim(); o.relato = [cheio(o.assunto) && `Assunto: ${o.assunto}`, o.relato.trim(), semDados].filter(cheio).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  o.rotulos = vistos.size; return o;
}
