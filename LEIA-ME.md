# FMM Vistorias — protótipo 1.1

Primeira versão do app de vistoria de recebimento de imóvel. Roda no navegador e funciona sem internet. Os dados ficam no aparelho (IndexedDB).

## Como abrir no computador
Dê dois cliques em **Abrir_App_FMM.bat**, na pasta "Aplicativo FMM". O navegador abre em http://localhost:8765. Para desligar, feche a janela preta.

## O que já funciona
1. Primeira tela: escolha do tipo de laudo. Só o de recebimento está ativo; os demais aparecem como "em breve".
2. Cadastro da vistoria:
   - tipo de imóvel (apartamento, casa, sala comercial, edifício completo, galpão);
   - chaves liga/desliga dos opcionais: ART, croqui sobre a planta, fotos gerais do imóvel e CPF no laudo;
   - contratante, imóvel, condições (energia, água, gás), documentos, equipamentos usados e responsável técnico.
3. Croqui: a planta é enviada no começo, e cada NC é marcada com um toque sobre ela.
4. Ambientes com nome e sigla da planta, tipo, ordem do percurso e foto geral.
5. Checklist do roteiro por tipo de ambiente:
   - quatro status, com o motivo do "Não avaliado";
   - botão "i" com o teste e o critério;
   - contagem "testadas: x de y";
   - atalhos por grupo.
6. Ficha da NC:
   - um só campo de local; a descrição é montada sozinha com o título, o ambiente e o local;
   - botão "i" em todos os campos;
   - campo de medida com o instrumento certo (fissurômetro em mm, inclinômetro em %, trena em m);
   - leitura da trena Bosch por Bluetooth só nas medidas em metros (Chrome do Android).
7. Numeração NC-01, NC-02… na ordem do percurso, e aviso de pendências antes de emitir.
8. PDF gerado no próprio aparelho, no layout do Modelo v0.8:
   - capa, apresentação, sumário com páginas, folha de controle, itens 1 a 11;
   - anexos A (ART), B (croqui) e C (fotos gerais);
   - botão para compartilhar com o Samsung Notes, Drive ou WhatsApp, ou salvar em Downloads.
9. Cópia de segurança (.json, com as fotos) e importação.

## Ainda não tem (próximos protótipos)
- Marcação nas fotos com a S Pen, editor de blocos de imagens.
- Revistoria R01, edifícios e pacotes A–I, conferência de dimensões e áreas.
- Login, nuvem (Supabase e Google Drive) e sincronização entre aparelhos.

## Endereço publicado
**https://delsonjuunior.github.io/fmm-vistorias/** (GitHub Pages, repositório público delsonjuunior/fmm-vistorias). Só o código fica lá; as vistorias ficam no aparelho.

No Galaxy: abra o endereço no Chrome, toque no menu ⋮ e depois em **Adicionar à tela inicial** (ou **Instalar app**). Depois de aberto uma vez, funciona sem internet. Quando sair uma versão nova, ela é baixada sozinha na próxima abertura com internet.

## Arquivos
- `index.html`, `css/`, `js/`: o app. Os itens do checklist ficam em `js/roteiro.js` e o laudo em PDF em `js/pdf.js`.
- `vendor/pdfmake.min.js`: gerador de PDF (pdfmake 0.2.12, licença MIT).
- `assets/Carlito-*.ttf`: fonte Carlito (licença OFL), com as mesmas medidas da Calibri.
- `sw.js`: guarda o app para abrir sem internet. Aumente a versão ao mudar arquivos.
- `servidor.ps1`: servidor local de teste.
- `dev/teste_pdf.html`: gera um PDF com dados fictícios, para conferir a diagramação.
