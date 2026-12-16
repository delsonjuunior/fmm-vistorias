# FMM Vistorias — protótipo 1

Primeira versão do app de vistoria de recebimento de imóvel. Roda no navegador e funciona sem internet. Os dados ficam no aparelho (IndexedDB).

## Como abrir no computador
Dê dois cliques em **Abrir_App_FMM.bat**, na pasta "Aplicativo FMM". O navegador abre em http://localhost:8765. Para desligar, feche a janela preta.

## O que já funciona
1. Cadastro da vistoria: contratante, imóvel, condições (energia, água, gás), documentos e responsável técnico.
2. Ambientes com nome e sigla da planta, tipo, ordem do percurso e foto geral.
3. Checklist do roteiro por tipo de ambiente:
   - quatro status, com o motivo do "Não avaliado";
   - botão "i" com o teste e o critério;
   - contagem "testadas: x de y";
   - atalhos por grupo.
4. Ficha da NC:
   - criada ao marcar "Não conforme", com título, descrição e critério sugeridos;
   - local, medida, destaque USO/SEGURANÇA e várias fotos com legenda;
   - medida pela trena Bosch via Bluetooth, só no Chrome do Android, ainda não testado no aparelho.
5. Numeração NC-01, NC-02… na ordem do percurso.
6. Aviso de pendências antes de emitir.
7. Laudo completo (itens 1 a 11 e Anexo C), montado com os textos padrão v0.3, salvo em PDF pelo "Imprimir".
8. Cópia de segurança (.json, com as fotos) e importação.

## Ainda não tem (próximos protótipos)
- Croqui sobre a planta, marcação nas fotos com a S Pen, editor de blocos de imagens.
- Revistoria R01, edifícios e pacotes A–I, conferência de dimensões e áreas.
- Login, nuvem (Supabase e Google Drive) e sincronização entre aparelhos.

## Endereço publicado
**https://delsonjuunior.github.io/fmm-vistorias/** (GitHub Pages, repositório público delsonjuunior/fmm-vistorias). Só o código fica lá; as vistorias ficam no aparelho.

No Galaxy: abra o endereço no Chrome, toque no menu ⋮ e depois em **Adicionar à tela inicial** (ou **Instalar app**). Depois de aberto uma vez, funciona sem internet. Quando sair uma versão nova, ela é baixada sozinha na próxima abertura com internet.

## Arquivos
- `index.html`, `css/`, `js/`: o app. Os itens do checklist ficam em `js/roteiro.js` e os textos do laudo em `js/laudo.js`.
- `sw.js`: guarda o app para abrir sem internet. Aumente a versão ao mudar arquivos.
- `servidor.ps1`: servidor local de teste.
- `dev/teste_laudo.html`: laudo com dados fictícios, para conferir a diagramação.
