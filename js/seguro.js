// Proteção contra perda de trabalho: pergunta antes de sair de uma tela com mudanças e segura o "voltar" do aparelho.

// botoes = [[chave, texto, classe]]; devolve a chave tocada
export function perguntar(titulo, texto, botoes, classe = '') {
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = `modal pergunta ${classe}`; d.style.zIndex = 95;
    d.innerHTML = `<div class="caixa" role="alertdialog"><h2>${titulo}</h2><p>${texto}</p><div class="opcoes">${botoes.map(([k, t, c]) => `<button type="button" class="btn ${c}" data-pg="${k}">${t}</button>`).join('')}</div></div>`;
    document.body.appendChild(d);
    d.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { d.remove(); ok(b.dataset.pg); });
  });
}
// 'fica', 'salva' ou 'sai'
export const perguntarSaida = (texto, salvar = 'Salvar e sair') => perguntar('Sair sem salvar?', texto, [['fica', 'Continuar aqui', 'prim'], ['salva', salvar, 'sec'], ['sai', 'Descartar as mudanças', 'perigo']], 'ao-sair');
// janela pequena com um campo: só pergunta se a pessoa já tinha escrito algo novo
export const podeFechar = async (valor, inicial) => { const v = String(valor).trim(); return !v || v === String(inicial).trim() || await perguntar('Descartar o que foi informado?', 'O valor digitado ou medido nesta janela ainda não foi usado.', [['fica', 'Continuar aqui', 'prim'], ['sai', 'Descartar', 'perigo']]) === 'sai'; };

// O botão ou gesto "voltar" do aparelho passa a chamar aoVoltar em vez de fechar a tela. Devolve a função que desfaz (chamar ao sair).
// A tela aberta ganha uma marca no histórico. Depois de fechada, o próximo "voltar" pula essa marca sozinho.
// Quem toca em "voltar" enquanto a tela ainda está gravando recebe a pergunta de saída: ela some junto com a tela.
// Uma tela pode abrir por cima de outra (o tutorial, por cima do croqui): vale a última, e a de baixo volta a valer quando ela sai.
let pilha = [], marca = '';
addEventListener('popstate', () => {
  const ativa = pilha.at(-1); if (ativa) { history.pushState({ tela: 1 }, ''); if (!document.querySelector('.modal')) ativa(); return; }
  if (marca && marca === location.href && !history.state?.tela) { marca = ''; history.back(); } else marca = history.state?.tela ? location.href : '';
});
export function guardarVoltar(aoVoltar) {
  if (!history.state?.tela) history.pushState({ tela: 1 }, '');
  marca = location.href; pilha.push(aoVoltar);
  return () => { pilha = pilha.filter(f => f !== aoVoltar); document.querySelectorAll('.modal.ao-sair').forEach(d => d.remove()); };
}
// botão Cancelar de uma tela cheia. mudou() diz se há algo a perder
export function saidaSegura({ mudou, texto, salvar, rotulo, sair }) {
  let aberta = false;
  return async () => {
    if (aberta) return; if (!mudou()) return sair(null);
    aberta = true; const r = await perguntarSaida(texto, rotulo); aberta = false;
    if (r === 'salva') salvar(); else if (r === 'sai') sair(null);
  };
}
