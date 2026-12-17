# FMM Vistorias — protótipo 1.2

App de vistoria e laudo da FMM Engenharia. Roda no navegador e funciona sem internet. Os dados ficam no aparelho (IndexedDB).

## Como abrir no computador
Dê dois cliques em **Abrir_App_FMM.bat**, na pasta "Aplicativo FMM". O navegador abre em http://localhost:8765. Para desligar, feche a janela preta.

## O que já funciona
1. Tipos de laudo ativos:
   - recebimento de imóvel;
   - recebimento de obra (construção ou reforma);
   - recebimento de áreas comuns.

   Os demais tipos aparecem como "em breve".
2. Tela **Empresa** (na tela inicial), com:
   - os dados da empresa e o texto da apresentação;
   - o responsável técnico padrão;
   - o logo e as cores;
   - a assinatura padrão;
   - os equipamentos, com foto, modelo, uso e calibração.
3. Cadastro da vistoria:
   - tratamento (Sr., Sra., Empresa, Condomínio). O laudo concorda o gênero ("proprietária", "inscrita"…);
   - CPF/CNPJ e telefone com máscara automática e conferência do CPF/CNPJ;
   - condição do contratante: proprietário(a), síndico(a), responsável pelo imóvel, representante legal ou promitente comprador(a);
   - opcionais (ART, croqui, fotos gerais, CPF no laudo), condições (energia, água, gás) e documentos de cada tipo de laudo.
4. Planta e croqui: envie a planta (imagem ou PDF) ou desenhe o croqui no app. As ferramentas são:
   - parede, cômodo, porta, traço livre e nome;
   - apagar, desfazer e limpar.

   Também é possível desenhar por cima da planta. Cada NC é marcada com um toque.
5. Ambientes com nome e sigla da planta, ordem do percurso e foto geral. A lixeira 🗑 remove um ambiente lançado por engano.
6. Checklist com quatro status. O botão "i" traz o instrumento, o passo a passo do teste, quando é não conforme e o critério.
7. Ficha da NC com medida pelo instrumento certo e trena Bosch por Bluetooth.
8. Assinatura no próprio app, com a S Pen ou o dedo:
   - o traço é mais grosso com mais pressão;
   - o toque da mão é ignorado enquanto se usa a caneta.

   A assinatura pode ficar salva como padrão.
9. PDF gerado no aparelho:
   - capa, apresentação, sumário com pontilhado e folha de controle;
   - itens 1 a 11, com fotos e legendas centralizadas;
   - anexos A, B e C. Na ART, cada página do PDF ocupa uma folha inteira.

   O PDF pode ser compartilhado com o Samsung Notes, o Drive ou o WhatsApp, ou salvo em Downloads.
10. Cópia de segurança (.json, com as fotos) e importação.

## Ainda não tem (próximos protótipos)
- Marcação nas fotos com a S Pen, editor de blocos de imagens.
- Revistoria R01, edifícios e pacotes A–I, conferência de dimensões e áreas.
- Login, nuvem (Supabase e Google Drive) e sincronização entre aparelhos.

## Endereço publicado
**https://delsonjuunior.github.io/fmm-vistorias/** (GitHub Pages, repositório público delsonjuunior/fmm-vistorias). Só o código fica lá; as vistorias ficam no aparelho.

No Galaxy: abra o endereço no Chrome, toque no menu ⋮ e depois em **Adicionar à tela inicial** (ou **Instalar app**). Depois de aberto uma vez, funciona sem internet. Quando sair uma versão nova, ela é baixada sozinha na próxima abertura com internet.

## Arquivos
- `index.html`, `css/`, `js/`: o app.
  - `js/roteiro.js`: itens do checklist;
  - `js/comotestar.js`: passo a passo do "i";
  - `js/pdf.js`: laudo em PDF;
  - `js/config.js`: dados da empresa;
  - `js/desenho.js`: croqui e assinatura;
  - `js/artpdf.js`: leitura de PDF.
- `vendor/pdfmake.min.js`: gerador de PDF (pdfmake 0.2.12, licença MIT).
- `vendor/pdf.min.js` e `pdf.worker.min.js`: leitor de PDF (PDF.js 3.11, licença Apache 2.0), usado na ART e na planta.
- `assets/Carlito-*.ttf` e Montserrat: fontes (licença OFL).
- `sw.js`: guarda o app para abrir sem internet. Aumente a versão ao mudar arquivos.
- `servidor.ps1`: servidor local de teste.
- `dev/teste_pdf.html`: gera um PDF com dados fictícios (`?tipo=obra` ou `?tipo=areas` para os outros modelos).
