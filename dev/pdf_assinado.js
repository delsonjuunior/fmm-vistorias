// PDF com assinatura digital de mentira, para testar a tela "Assinatura digital": tem a estrutura de um arquivo assinado, sem certificado nenhum.
// O validador do governo recusa este arquivo, como deve ser. Uso: (await import('/dev/pdf_assinado.js')).assinarDeMentira(blob)
const n10 = n => String(n).padStart(10, '0');

// em: data da assinatura · y: altura do carimbo na folha · dicAntes: a marca do trecho coberto vem antes ou depois da assinatura · tempo: carimbo do tempo, que não é assinatura de pessoa
export async function assinarDeMentira(blob, { em = "20261224103200-03'00'", t = 'Assinado para teste', y = 60, dicAntes = true, tempo = false } = {}) {
  const txt = new TextDecoder('latin1').decode(await blob.arrayBuffer()), ant = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(txt)[1]), fim = txt.slice(txt.lastIndexOf('trailer'));
  const num = k => Number(new RegExp(`/${k} (\\d+)`).exec(fim)[1]), obj = n => { const i = txt.lastIndexOf(`\n${n} 0 obj`), s = txt.slice(i + 1, txt.indexOf('endobj', i)); return s.slice(s.indexOf('<<') + 2, s.lastIndexOf('>>')); };
  const raiz = num('Root'), N = num('Size'), cat = obj(raiz), folha = Number(/\/Kids \[\s*(\d+)/.exec(obj(Number(/\/Pages (\d+)/.exec(cat)[1])))[1]), pag = obj(folha);
  const junta = (d, k, novo) => (new RegExp(`/${k} \\[`).test(d) ? d.replace(new RegExp(`/${k} \\[([^\\]]*)\\]`), (_, x) => `/${k} [${x} ${novo}]`) : `${d}\n/${k} [${novo}]`);
  const vao = `<${'0'.repeat(4000)}>`, faixa = `/ByteRange [0 ${'A'.repeat(10)} ${'B'.repeat(10)} ${'C'.repeat(10)}]`, tinta = `q 1 1 1 rg 0 0 190 34 re f 0.2 0.5 0.35 RG 0.5 0.5 189 33 re S 0 0 0 rg BT /F1 10 Tf 8 13 Td (${t}) Tj ET Q`;
  const cab = tempo ? '/Type /DocTimeStamp /Filter /Adobe.PPKLite /SubFilter /ETSI.RFC3161' : `/Type /Sig /Filter /Adobe.PPKLite /SubFilter /ETSI.CAdES.detached /M (D:${em})`;
  const novos = [
    [N, `<< ${dicAntes ? `${cab} ${faixa} /Contents ${vao}` : `/Contents ${vao} ${faixa} ${cab}`} >>`],
    [N + 1, `<< /Type /Annot /Subtype /Widget /FT /Sig /T (Assinatura${N}) /V ${N} 0 R /P ${folha} 0 R /F 132 /Rect [60 ${y} 250 ${y + 34}] /AP << /N ${N + 2} 0 R >> >>`],
    [N + 2, `<< /Type /XObject /Subtype /Form /BBox [0 0 190 34] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Length ${tinta.length} >>\nstream\n${tinta}\nendstream`],
    [folha, `<<${junta(pag, 'Annots', `${N + 1} 0 R`)}\n>>`],
    [raiz, `<<${/\/AcroForm/.test(cat) ? junta(cat, 'Fields', `${N + 1} 0 R`) : `${cat}\n/AcroForm << /SigFlags 3 /Fields [${N + 1} 0 R] >>`}\n>>`],
  ];
  let s = '\n'; const onde = novos.map(([n, corpo]) => { const p = blob.size + s.length; s += `${n} 0 obj\n${corpo}\nendobj\n`; return [n, p]; }), x = blob.size + s.length;
  s += `xref\n${onde.map(([n, p]) => `${n} 1\n${n10(p)} 00000 n \n`).join('')}trailer\n<< /Size ${N + 3} /Root ${raiz} 0 R /Prev ${ant} >>\nstartxref\n${x}\n%%EOF\n`;
  const a = blob.size + s.indexOf(vao), r = a + vao.length, c = blob.size + s.length - r;
  s = s.replace('A'.repeat(10), String(a).padEnd(10)).replace('B'.repeat(10), String(r).padEnd(10)).replace('C'.repeat(10), String(c).padEnd(10));
  return new Blob([blob, s], { type: 'application/pdf' });
}
// como o arquivo que o navegador entrega quando a pessoa escolhe um PDF
export const arquivo = (b, nome = 'laudo_assinado.pdf') => new File([b], nome, { type: 'application/pdf' });
