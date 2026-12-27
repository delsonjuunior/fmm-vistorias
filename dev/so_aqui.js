// As páginas de teste vão ao ar junto com o app e usam os mesmos bancos do navegador. Fora do computador de quem desenvolve, elas não rodam:
// este arquivo é o primeiro que cada uma pede e, com o erro dele, o navegador não executa o resto.
if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { document.documentElement.textContent = 'Página de testes do app. Só funciona no computador de desenvolvimento.'; throw new Error('página de testes'); }
