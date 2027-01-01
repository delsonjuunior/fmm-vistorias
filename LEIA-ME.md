# FMM Engenharia — versão 5.0.2

App de vistoria, laudo e gestão da FMM Engenharia. Roda no navegador e funciona sem internet. Os dados ficam no aparelho (IndexedDB). Se a empresa quiser, cada pessoa entra com a própria senha, e os cadastros, a agenda e a gestão também ficam em uma conta online dela, sem custo (item 41).

## Como abrir no computador
Dê dois cliques em **Abrir_App_FMM.bat**, na pasta "Aplicativo FMM". O navegador abre em http://localhost:8765. Para desligar, feche a janela preta.

## O que já funciona
1. Tipos de laudo ativos:
   - recebimento de imóvel;
   - recebimento de obra (construção ou reforma);
   - recebimento de áreas comuns;
   - inspeção predial;
   - vistoria cautelar de vizinhança;
   - investigação de manifestações patológicas;
   - vistoria para compra de imóvel usado (item 34);
   - parecer técnico, com seis tipos de documento (item 34);
   - só o croqui, sem laudo.
2. Tela **Empresa** (no menu), com:
   - os dados da empresa e o texto da apresentação;
   - o responsável técnico padrão;
   - o logo e as cores;
   - a assinatura padrão;
   - os equipamentos, com foto, modelo, uso e calibração.
3. Cadastro da vistoria:
   - tratamento (Sr., Sra., Empresa, Condomínio). O laudo concorda o gênero ("proprietária", "inscrita"…);
   - CPF/CNPJ e telefone com máscara automática e conferência do CPF/CNPJ;
   - condição do contratante: proprietário(a), síndico(a), responsável pelo imóvel, representante legal ou promitente comprador(a);
   - opcionais (ART, croqui, fotos gerais, medição de áreas, CPF no laudo), condições (energia, água, gás) e documentos de cada tipo de laudo.
4. Planta e croqui: envie a planta (imagem ou PDF) ou desenhe o croqui no app, também por cima da planta. As ferramentas são:
   - parede, cômodo, porta, traço livre, nome do ambiente e cota;
   - escala por dois pontos: marque um trecho de medida conhecida e informe a medida real;
   - elementos (bacia, lavatório, chuveiro, ralo, pia, tanque, fogão, geladeira, quadro, ar-condicionado, ponto de gás, registro, janela). Eles encaixam na face da parede mais próxima;
   - selecionar para mover, girar (bolinha azul ou 90°), espelhar, duplicar ou excluir;
   - desfazer, refazer, apagar e limpar.

   A aba **Ambientes** recebe largura, comprimento e pé-direito de cada ambiente, com a área calculada e comparada com o memorial. Cada NC é marcada na planta pela própria ficha.
5. Ambientes com nome e sigla da planta, ordem do percurso e foto geral. **Organizar** mostra as setas que mudam a ordem e a lixeira 🗑, que remove um ambiente lançado por engano.
6. Checklist com quatro status. O botão "i" traz o instrumento, o passo a passo do teste, quando é não conforme e o critério.
7. Ficha da NC com medida pelo instrumento certo e trena Bosch por Bluetooth. Em cada foto, **✎ Anotar** abre a marcação com seta, círculo, retângulo, linha, texto e caneta (S Pen), com cor, espessura, borda contínua ou tracejada e preenchimento sem, sólido ou transparente. Toque longo numa forma reabre a edição. A foto sem as marcas fica guardada; o laudo usa a cópia anotada. O mesmo vale para as fotos gerais do imóvel.
8. Assinatura no próprio app, com a S Pen ou o dedo:
   - o traço é mais grosso com mais pressão;
   - o toque da mão é ignorado enquanto se usa a caneta.

   A assinatura pode ficar salva como padrão.
9. PDF gerado no aparelho:
   - capa, apresentação, sumário com pontilhado e folha de controle;
   - itens 1 a 11, com fotos e legendas centralizadas e, se ligado, o quadro de medição de áreas (item 4.1);
   - anexos com letras em sequência: ART, croqui de medidas, termo de acesso (cautelar) e os que você juntar. Na ART, cada página do PDF ocupa uma folha inteira.

   O PDF pode ser aberto ou compartilhado em qualquer aplicativo instalado (leitor de PDF, notas, mensagens, e-mail, nuvem) ou salvo no aparelho.
10. Cópia de segurança (.json, com as fotos) e importação.
11. Novidades da 1.4 (e ajustes da 1.5 em teste):
   - vistoria cautelar de vizinhança, com um laudo por edificação (casa ou prédio) e um por via pública (rua, dividida em trechos). As anomalias têm tipo, abertura medida (classe automática: fissura, trinca, rachadura…) e extensão, e o laudo traz o termo de acompanhamento;
   - edifícios: pacotes A–I, pavimentos e faixas, unidades por amostragem com sorteio, planta por pavimento;
   - conferência das dimensões com o projeto (tolerância) e o pé-direito mínimo;
   - mais de uma NC no mesmo item;
   - revistoria R01 a partir do laudo emitido (corrigida, em parte, não corrigida, nova);
   - arranjos de fotos (par, três, grade, destaque, par termográfico, faixa D-Tect), enquadrar a foto e prévia da ficha;
   - Empresa: lista de engenheiros signatários e chaves da identidade visual (onda, marca d'água, rodapé).

12. Ajustes pedidos após o uso (1.5):
   - S Pen: o botão da caneta (ou a ponta de borracha) apaga no croqui e nas anotações das fotos; também há a ferramenta Borracha;
   - croqui: selecionar só seleciona (move ao arrastar), seleção múltipla (circular ou tocar), porta de correr, toque em toda a área da porta, medida editável de paredes, cômodos e elementos, quadros de luz, planta humanizada opcional, escala pela própria cota, elemento novo já selecionado e fora de cima dos outros;
   - ambiente em L: partes extras somam a área (no croqui, na ficha do ambiente e no laudo);
   - checklist: tomadas de uso específico em todos os cômodos, chuveiro elétrico separado nos banheiros, nome e sigla do ambiente sempre visíveis;
   - laudo: o responsável técnico da empresa é fixo; quem elaborou aparece na capa, na folha de controle e na assinatura; cargos sugeridos (engenheiro, arquiteto, técnico); fotos gerais no item 1.1, centralizadas conforme a quantidade.

13. Segundo ajuste após o uso (1.6):
   - borracha da caneta mais robusta (guarda o estado do botão mesmo antes do toque) e uma linha pequena "Caneta: botões …" no croqui para diagnóstico;
   - croqui: apagar só meio quadrado da parede por vez; papel quadriculado ampliável nos 4 lados; zoom (botões, pinça e ferramenta Mover tela);
   - elementos: janela só muda de largura; bacia, gás, ar-condicionado, registro, ralo, fogão e geladeira mudam só proporcionalmente; pia, lavatório e tanque mantêm a cuba no centro e só a bancada cresce; texto pode girar;
   - cota: a primeira define a escala; as seguintes perguntam se corrigem a parede, só anotam ou reajustam a escala; esticar uma parede move as ligadas nela; portas ficam embaixo, na aba Elementos;
   - assinatura sai na altura da linha onde foi feita; colher a assinatura do responsável técnico uma vez (tela do laudo ou ao assinar); opção "pode assinar sozinho(a)" por profissional;
   - laudo: sumário clicável no texto; ícones de status centralizados nas tabelas; foto geral do ambiente ao lado da tabela dele (o Anexo C deixou de existir); equipamentos em ordem de função e com a imagem centralizada.

14. Terceiro ajuste após o uso (1.7):
   - borracha da caneta: agora entende o botão da S Pen pelo modo que o Samsung envia (botões 1 → 0); a linha de diagnóstico mostra o que a caneta manda;
   - paredes: selecionar pega só o vão entre junções; a cota "Corrigir a parede" arrasta as paredes ligadas (podem ficar fora de esquadro);
   - cotas de todas as paredes como no desenho técnico: editáveis (corrigem a parede), móveis, ocultáveis e excluíveis;
   - portas: giro com 1 ou 2 folhas, correr com 1 ou 2 folhas e porta camarão;
   - ferramenta Área: pinta o cômodo, calcula a área (fora de esquadro) e preenche a aba Ambientes;
   - dois croquis no laudo (não conformidades, com ou sem cotas; e medidas/áreas);
   - laudo: foto geral grande e centralizada antes da tabela; tabelas com status centralizados; assinatura opcional na ART.

15. Correção das cotas e da caneta (1.8):
   - cota: a medida corrige a parede mesmo com divisória, porta aberta ou parede torta no meio, e mede também entre cantos desencontrados. A cota fica presa à parede, mostra sempre o tamanho real dela e mantém as medidas já confirmadas; se não fecharem, o app avisa;
   - editar a medida de uma cota existente também corrige a parede; pontas novas grudam nos cantos existentes; portas e elementos acompanham a parede;
   - botão da S Pen: no Android o navegador trata o traço com o botão como seleção de texto e não entrega o toque ao app. Uma camada transparente (js/caneta.js) lê essa seleção e apaga por onde a caneta passa (croqui e fotos);
   - testes automáticos das cotas em dev/croqui_cotas.html (chamar testar()).
16. Croqui avulso, sem laudo (1.9):
   - em "Novo trabalho", opção "Só o croqui (sem laudo)": um ou mais desenhos (pavimentos, cobertura, detalhes), com planta de fundo opcional;
   - folha em PDF com a identidade da empresa (A4 ou A3, deitada ou em pé, em escala técnica ou ocupando a folha), arquivo DXF para CAD (metros, com camadas) e imagem PNG;
   - o DWG é um formato fechado: abra o DXF no AutoCAD e use "Salvar como". Conferência visual do DXF em dev/ver_dxf.html.
17. Ajustes após o uso (2.0):
   - revisões: salvar o croqui com mudanças cria R01, R02… e guarda as anteriores (abrir, voltar a usar ou excluir); a revisão sai no nome do arquivo e no carimbo da folha;
   - cota: valor digitado ou da trena; segundo toque na cota edita o valor e as bolinhas mudam início e fim; corrige movendo a parede inteira (js/ajuste.js, `esticar`) ou puxando só o ponto;
   - trena: botão de conectar no croqui, nas medidas do ambiente e na ficha; o app agora liga o envio automático das medidas;
   - pilar, viga, shafts (esgoto, pluvial, água), móveis e eletrodomésticos novos, mesa com 0 a 8 cadeiras; giro do desenho inteiro de 90 em 90°;
   - desenho com o dedo em todos os editores; borracha na assinatura; formas da foto giram e espelham, 15 cores; "Voltar" na prévia da ficha;
   - croqui das não conformidades no item 7.1 do laudo (o Anexo B fica só com o croqui de medidas);
   - itens que juntavam várias coisas foram separados. Laudos já respondidos na lista antiga continuam com ela (`v.lista` = 1).
18. Ajustes após o uso (2.1):
   - croqui: cotas e áreas de face a face, com a espessura das paredes (aba Elementos). A espessura pode ser geral ou de uma parede só; o desenho com a espessura real é opcional. Em `opcoes.esp` = 0 (croquis antigos) a medida continua pelo eixo, e o app pergunta se quer converter;
   - cotas geradas só onde delimitam os ambientes (largura, comprimento e totais externos), sem trechos parciais;
   - **Dividir área**: linha tracejada que separa ambientes sem parede entre eles (sala, cozinha, área de serviço);
   - tamanho das letras do desenho e das cotas, geral ou por texto; mesa redonda; shafts retangulares ou triangulares, também de ar-condicionado e de outro uso, com identificação livre;
   - fotos: seta cheia e cores separadas para contorno e preenchimento;
   - trena: tela de conexão do app (procurando, dispositivo identificado, conectada, tentar de novo). A lista de aparelhos é do navegador e não pode ser alterada;
   - todos os botões "i" funcionam (um só ouvinte em js/app.js) e os textos foram reescritos para quem usa pela primeira vez; os pacotes e a cautelar ganharam passo a passo (js/comotestar2.js);
   - compartilhamento com texto geral, sem marca de aparelho.
19. Ajustes após o uso (2.2):
   - **sair sem perder o trabalho**: croqui, anotação e enquadramento de fotos e assinatura perguntam antes de descartar mudanças, também no "voltar" do aparelho (js/seguro.js). O croqui guarda um rascunho sozinho e oferece recuperar se o app fechar no meio;
   - **trena em todas as medidas em m ou cm**: vão de porta, janela, móveis, cômodo, espessura de parede, fichas e dados da via ou da obra. A largura e a profundidade entram em sequência;
   - **medidas tiradas no local são mantidas**: o valor medido fica guardado (`vm` na cota) e nunca é trocado pelo do desenho. Diferença de até 2 cm (ou 0,3%) é aceita como normal de medição;
   - **medidas que não fecham**: o app mostra a soma dos trechos, a diferença e o que conferir (paredes contadas, geometria, trena). A medida pode ser guardada com ⚠ para conferir depois; o aviso aparece só na tela, não no laudo;
   - a última alteração digitada é gravada mesmo ao trocar de tela ou de aplicativo em seguida.
20. Croqui (2.3):
   - **box, pia e móveis encostam em paredes, cantos e itens vizinhos** ao arrastar; os lados encostados aparecem em verde. O box e a pia em L ou U não giram sozinhos;
   - **tamanho pelas bordas**: arraste uma borda do item selecionado; o lado oposto fica parado e a borda gruda na parede ou no item próximo;
   - **pia reta, em L ou em U**, com medida dos braços e da bancada, 1 ou 2 cubas e posição da cuba;
   - **papel quadriculado**: cada lado pode ser aumentado ou reduzido, e "Ajustar o papel ao desenho" tira toda a sobra, sem cortar o desenho nem as marcações;
   - **laudo em PDF**: o croqui sai recortado no desenho e nas marcações, maior na folha. Vale também para croquis já salvos.
21. Emissão e organização (2.4):
   - **Para emitir**: o que falta em cada parte do laudo, em vermelho ou amarelo. Tocar leva ao campo; o botão "‹ Pendências" traz de volta. O app avisa, mas não impede;
   - **início**: etapas de cada trabalho, próximo passo, dias sem mudança, filtros e busca;
   - **planilha de acompanhamento (.xlsx)** e **fotos numeradas (.zip)**, geradas no aparelho;
   - **repetir em outro lugar** e **meus modelos** na ficha;
   - **ocultar** rosto, placa ou documento na foto;
   - **prévia do laudo inteiro**, com a palavra PRÉVIA e sem assinatura;
   - **aproveitar os dados de outro trabalho** ao começar um novo;
   - correção: os botões Anotar e Enquadrar apareciam um por cima do outro.
22. Inspeção predial e investigação de manifestações patológicas (2.5):
   - **inspeção predial** (ABNT NBR 16747, NBR 5674 e norma do IBAPE de 2025): dados da edificação, documentos com situação e validade, roteiro por local, avaliação da manutenção e do uso, plano de ação por prioridade e próxima inspeção. A causa sai como "provável, a confirmar";
   - **investigação** (ABNT NBR 13752:2024): relato com perguntas que orientam a busca, ensaios com leitura automática, causas (confirmada, provável, em aberto ou descartada) com as evidências, recuperação e o que evitar;
   - **catálogo próprio**: 160 manifestações em 22 sistemas, 109 tratamentos, 101 materiais (tipo técnico, sem marca), 36 ensaios e 51 causas. São sugestões: quem vistoria escolhe, ajusta e confere;
   - **título e descrição montados com o que foi visto**: toque nas opções da ficha;
   - busca do catálogo por palavras do dia a dia (mofo, goteira, ferrugem);
   - correção: o laudo com áreas comuns citava a NBR 5674 de 2012; agora cita a de 2024.

23. Normas, revistoria e vistoria cautelar (2.6):
   - **Normas citadas** (tela Empresa): todas as referências que o app usa, com a edição e a situação conferidas em 23/12/2026;
   - **prazos do plano de ação** seguem a nota de urgência, e a próxima inspeção segue a lei da cidade (Santos, São Vicente, Guarujá e Praia Grande), a idade e as anomalias;
   - **revisão em todos os laudos** (R01, R02…). O laudo anterior fica guardado. Há três motivos: conferir os serviços, fazer nova medição para comparar (investigação e cautelar) ou só corrigir o texto;
   - **resultado de cada ficha**, com foto e medida de agora ao lado da anterior. O app calcula a diferença e avisa quando a medida aumentou;
   - **o laudo mostra** o que foi resolvido, o que falta, o que é novo, os prazos vencidos e o histórico das revisões. Na planilha sai a coluna "agora".
   - **vistoria cautelar conforme a norma do IBAPE/SP de 2025**: nível da vistoria, situação da obra, croqui de situação desenhado pelo app (ou uma imagem sua), fotos da obra vizinha, acabamentos, padrão construtivo e nove classes de conservação;
   - **acesso ao imóvel**: autorizado, só por fora, recusado ou ninguém no local. O laudo registra as tentativas de contato, e o termo assinado cita a proteção de dados (LGPD);
   - o laudo da via pública pede documentos próprios da rua e mostra só os códigos usados.
24. Layout do laudo (2.7), em **Empresa › Layout do laudo**:
   - **quatro modelos prontos** (Padrão FMM, Compacto, Fotos em destaque e Clássico). Copie um deles e ajuste do seu jeito; dá para ter quantos modelos quiser;
   - **o que se ajusta**: modelo da capa (cinco opções, com ou sem foto), logo, cabeçalho, número da página, rodapé, marca d'água, margens, letra, tabelas, partes que aparecem e arrumação das fichas e das fotos;
   - **textos próprios** antes ou depois dos itens do laudo, com campos que se preenchem sozinhos (cliente, endereço, número, data…), para todos os laudos ou só para alguns tipos;
   - **grades de fotos** suas: quantas fotos por linha, a largura e a altura, com desenho da folha;
   - **prévia ao lado dos ajustes**, com um laudo de exemplo ou com um dos seus. As folhas mudam enquanto você ajusta;
   - em "Para emitir", cada laudo pode usar outro modelo e outra foto da capa;
   - a prévia do laudo desenha as folhas conforme você rola, e o logo em imagem não deixa mais o PDF lento.
25. Menu, clientes, gestão e cópia de segurança (3.0). O menu abre no logo, no canto superior esquerdo; no computador, fica sempre à mostra:
   - **Clientes**: ficha com dados gerais, imóveis (blocos, pavimentos e vagas), documentos com validade, laudos, serviços, contatos e quem recebe o laudo. O laudo novo nasce com os dados da ficha, e o app cria a ficha dos clientes dos laudos antigos;
   - **Gestão › Painel**: o que fazer agora, recebido e a receber, propostas abertas e aceitas, gráfico dos últimos 6 meses;
   - **Gestão › Serviços**: cada pedido passa por contato, proposta, fechado, em execução, entregue e concluído. O serviço guarda proposta, laudos, valores, custos, tarefas e horas;
   - ao fechar o serviço, o app lança os recebimentos e lembra de registrar a ART, que precisa sair antes de o trabalho começar;
   - contrato mensal: as mensalidades ficam ligadas, e a mudança de valor ou de vencimento pode ir para todas as próximas;
   - **Gestão › Preços e propostas**: calculadora com a sua tabela (digitada ou trazida da planilha de precificação), textos padrão e proposta em PDF com aceite;
   - **Gestão › Financeiro**: recebimentos e despesas por mês, parcelas, lançamentos que se repetem, recibo em PDF, exportação para o Excel e leitura de planilha;
   - **Gestão › Agenda**: vistorias, entregas e tarefas, com arquivo para o calendário do celular;
   - **Cópia de segurança**: um arquivo com tudo (laudos, fotos, clientes, gestão e dados da empresa), aviso quando está velha e conferência antes de restaurar;
   - prazos em dias úteis, sem os feriados nacionais. Os da cidade e do estado não entram na conta;
   - preços, textos e valores ficam só no aparelho e na cópia de segurança.
26. Apoio de IA (3.1). O app monta o pedido, você leva para a ferramenta que já usa (ChatGPT, Claude, Gemini, Copilot ou outra), cola a resposta e aprova texto por texto:
   - **na ficha**: rascunho da descrição, da causa provável, da consequência e da recomendação, ou só a correção do que já existe. Uma anotação sua, ditada ou digitada, entra no pedido e não sai no laudo;
   - **em "Para emitir"**: conferência das fichas e da conclusão, com cada ponto ao lado do texto atual;
   - **mensagem para o cliente**: o app escreve um resumo simples, para copiar ou enviar por WhatsApp e e-mail. A IA é opcional;
   - **na proposta**: ajuste dos textos ao que o cliente pediu;
   - **dados pessoais não vão**: nome, endereço, documento, telefone e e-mail viram marcas como [CONTRATANTE] e voltam na resposta. Dá para ver e mudar o pedido antes de copiar;
   - **conferência**: o app avisa quando a resposta traz norma, item, lei ou valor que não estava nos dados, ou deixa trecho para completar;
   - **registro**: cada laudo guarda o que veio da IA, com o texto anterior e o botão de voltar. Uma frase no item 3 informa o uso (dá para desligar em **Empresa › Inteligência artificial**);
   - o app não fala com nenhuma ferramenta de IA. A ligação direta exige uma chave que não pode ficar no aparelho; ela vem com o servidor.
27. Uso em campo e segurança dos dados (3.2):
   - **barra de partes** no checklist, nos dados e no relato: mostra o que falta em cada parte e leva até ela. **Faltam** vai para o próximo item sem resposta, e no fim de cada ambiente há o botão do próximo;
   - **duas colunas** no tablet e no computador, no painel do laudo e no checklist;
   - **Desfazer** ao marcar vários itens de uma vez e ao excluir um trabalho. O trabalho excluído fica 30 dias em **Excluídos**, no fim da lista, e pode voltar;
   - **Outros anexos**: certificados, projetos e documentos, em PDF ou foto, com título, ordem e giro das páginas. Os documentos da ficha do cliente também servem;
   - **número do laudo**: o app sugere o próximo e avisa quando o número já está em outro laudo;
   - **Empresa** dividida em páginas: dados, equipe, equipamentos, layout, normas e IA;
   - **cautelar**: terreno e nível do imóvel em relação ao da obra;
   - **números** lidos do mesmo jeito em todas as telas ("1.250,50" e "750,5"). Antes, a área digitada com ponto de milhar era comparada errado com o memorial;
   - **gravação segura**: a foto que demora vai para o laudo certo, mesmo com a tela trocada, e o app avisa quando falta espaço. Ele também pede ao navegador para não apagar os dados;
   - letras, botões e contraste maiores, para ler ao sol e para o leitor de tela.
28. Celular, tablet, iPhone e uso sem internet (3.3):
   - **o app abre da cópia guardada no aparelho**, na hora, mesmo com sinal fraco. A versão nova é baixada por trás, e o aviso **Atualizar** aparece no início quando ela está pronta;
   - **Este aparelho** (no menu): o app testa sozinho gravação, uso sem internet, fotos, PDF, compartilhamento, cópia em pasta e trena. Depois, você confere caneta, câmera e envio do arquivo. O resultado vira um texto para enviar, sem dado de cliente;
   - **iPhone e iPad**: aviso para instalar antes de usar, com o passo a passo. Aberto só no Safari, o sistema pode apagar os trabalhos depois de 7 dias sem uso;
   - **arquivos no iPhone**: PDF, planilha, fotos e cópia de segurança saem pela janela de compartilhar, que tem "Salvar em Arquivos";
   - **gravação que se recupera**: se o aparelho derruba a ligação com o banco de dados, o app liga de novo. A última mudança que não gravou volta na próxima abertura;
   - **celular deitado**: no croqui e nas anotações, o painel vai para o lado e o desenho usa a altura toda. As telas respeitam o recorte da câmera e a barra de baixo;
   - correções: brilho e contraste das fotos não funcionavam no iPhone; a cópia de segurança contava como feita mesmo com o envio cancelado; respostas do checklist passavam da borda em telas estreitas e com o celular deitado; plantas e certificados deitados apareciam esticados ao abrir;
   - **PDF**: o número não se separa mais da unidade nem de "item" e "NBR" no fim da linha, e a vírgula não se afasta do texto em negrito;
   - **ART**: a conferência avisa em todos os tipos de laudo quando ela não está incluída (Lei 6.496/1977).
29. Laudo que só afirma o que foi verificado (3.4):
   - **conclusão conforme a vistoria**: item não avaliado ou sem resposta não conta como verificado. Se faltou uma parte, a conclusão se limita ao que foi visto. Sem nada verificado, o app gera só a prévia. Vale também para a revistoria sem nenhum resultado marcado;
   - **nada de resposta pronta**: energia, água, gás, documentos e tratamento do contratante começam sem escolha. Em "Não avaliado", o app pede o motivo na hora. Os equipamentos sugeridos são confirmados antes do primeiro PDF;
   - **laudos começados antes da 3.4**: o app mostra as respostas que já tinham vindo marcadas, para conferir antes de emitir;
   - **PDFs guardados**: cada PDF enviado ou salvo fica com o laudo e entra na cópia de segurança;
   - **laudo emitido que muda**: o app avisa e pergunta se é para corrigir ou criar a revisão. O laudo que o cliente recebeu continua como foi;
   - **número do laudo**: o PDF final não sai com 000. O app sugere o próximo número na hora de gerar;
   - **duas janelas**: o app avisa quando o mesmo laudo está aberto em outra janela e não grava uma versão por cima da outra;
   - **compra de imóvel usado**: o app avisava antes de abrir o modelo de recebimento. Desde a 4.1 há modelo próprio (item 34);
   - **textos do laudo** revistos para nenhum, um ou vários itens e para campo vazio, em todos os tipos e nas revistorias. Com menos unidades vistoriadas do que a amostra mínima, o laudo de áreas comuns diz isso;
   - correções: datas que mudavam de dia depois das 21 h, título "Vistoria ·" sem o nome, nome repetido em "Qual laudo?" e o texto sobre a cópia da foto (até 2.000 pixels).
30. Uso em campo (3.5):
   - **Dados** mais curta: começa por cliente, imóvel e data. As outras partes ficam recolhidas, com um resumo na própria linha;
   - **Copiar de outra unidade**: traz de outro laudo o empreendimento, os ambientes, a planta e as opções. Respostas, fichas, fotos e medidas não vêm. Na cautelar, copia do outro vizinho da mesma obra;
   - **Adicionar ambientes** marca vários de uma vez, com modelos de 1, 2 e 3 dormitórios. O **lavabo** tem lista própria, sem chuveiro nem box;
   - **Não existe aqui**, no título do grupo: agora também no recebimento e na cautelar, para o que não há no local;
   - **Desfazer** ao tirar ambiente, ficha, pavimento ou pacote. O que está vazio sai sem pergunta; com conteúdo, o app pergunta uma vez;
   - **fotos no topo da ficha**. A foto geral do ambiente também pode vir da galeria;
   - **dia, hora e local**: o app guarda o dia e a hora no momento da foto, e eles saem na legenda se o laudo pedir. O local só é guardado com a opção ligada e com a sua permissão;
   - **Antes de sair do local**: lista só o que depende de estar lá, com link para cada ponto;
   - **anotação nas fotos**: a cor padrão é vermelha, e as formas têm contorno branco;
   - **mais espaço no celular**: no croqui e na marcação da foto, o painel fica recolhido em uma barra e abre com um toque. No tablet em pé, o app lembra a sua escolha;
   - **croqui legível sem ampliar**: medidas e nomes têm um tamanho mínimo na tela. O croqui do laudo não muda;
   - **instrumento da medida**: o laudo só cita o que está marcado em "Equipamentos usados", com o modelo cadastrado pela empresa. Se há medida e o instrumento não foi marcado, o app avisa em "Para emitir".
31. Inspeção, cautelar e assinatura (3.6):
   - **documentos da inspeção**: o que já tem resposta ocupa uma linha, e há atalhos para cada grupo e para o que falta. **Pedir os que faltam por mensagem** monta o texto para o WhatsApp ou o e-mail e guarda a data do pedido. As respostas passam do cadastro do cliente para o laudo, e do laudo para o cadastro;
   - **painel do laudo**: quando passa de duas telas, ganha atalhos no topo (dados, locais, fichas, análise e finalizar);
   - **várias fotos gerais por ambiente**, com legenda, marcação e enquadramento. Na cautelar, o app diz o que fotografar (piso, paredes, teto, portas e janelas), e a legenda já sai escrita;
   - **assinatura digital**: passo a passo para assinar o PDF com a conta gov.br ou com certificado, e lugar para guardar o PDF assinado, que passa a ser o enviado ao cliente. O app confere se o arquivo tem assinatura e se é aquele laudo. Se a assinatura vale, quem diz é o validador oficial (validar.iti.gov.br).
32. Escritório e cópia de segurança (3.7):
   - **Hoje**, no topo da tela inicial: vistorias, entregas e tarefas do dia, com hora, endereço, **Rota** e **Ligar**. A lista de trabalhos ganhou filtro por tipo e separação por mês, e o laudo só entra nela depois do primeiro dado;
   - **trocar o tipo do laudo** enquanto o checklist está vazio: o que serve para o outro tipo continua;
   - **arrumar as fotos**: mudar a ordem, passar para outra ficha ou outro local e excluir com **Desfazer**;
   - **cômodo por medidas**, no croqui: digite ou meça a largura e o comprimento por dentro, e o app desenha as paredes encostadas no que já existe. Se a área do desenho não der largura × comprimento (parede do vizinho fora da linha, medida que não fecha), o croqui avisa e o laudo explica;
   - **resumo do cliente**, no topo da ficha: serviços em aberto, a receber, laudos e próxima inspeção. A lista de clientes pode ficar em ordem de A a Z;
   - **Cobrar**: mensagem pronta com valor, vencimento e chave PIX, para WhatsApp ou e-mail, e o código "copia e cola" com o valor. A chave é digitada em **Empresa › Dados** e fica só no aparelho. O app não movimenta dinheiro;
   - **nota fiscal**: marca a emitir e emitida, com número e data, e lista as que faltam. A planilha leva essas colunas;
   - **agenda no calendário** com dois lembretes, um dia e uma hora antes;
   - **Empresa › Modelos de ficha**: ver, corrigir e apagar os textos guardados;
   - **copiar só o que mudou**: depois de uma cópia completa, leva só as fotos novas. A cópia grande sai em partes, em vez de ser recusada, e vários arquivos podem ser abertos de uma vez;
   - **arquivar laudos antigos**: guarda laudos emitidos em um arquivo, compara cada foto com a do aparelho e só então libera o espaço. Os dados, os croquis e o PDF continuam no app, e as fotos podem voltar;
   - **cópia automática em uma pasta**, onde o navegador permite (Chrome e Edge no computador; Chrome 132 ou mais novo no Android). No iPhone e no iPad, não;
   - campos do celular que cortavam o texto agora crescem;
   - **3.7.1**: a tela de cópia mostra o tamanho só dos seus dados, sem contar o próprio app, e abrir **Este aparelho** não conta mais como mudança para a cópia automática.

33. Assessoria condominial (4.0), em **Gestão › Assessoria condominial**. Cada prédio com contrato mensal ganha um painel. Base: ABNT NBR 5674 (gestão da manutenção), com textos próprios:
   - **painel do prédio**: demandas abertas, o que espera o condomínio, documentos que vencem, próxima visita e o que fazer agora. As datas entram também na agenda e no bloco **Hoje**;
   - **demandas**: cada pedido, item de laudo, documento ou problema visto na visita ganha número, prioridade (agir primeiro, orçar neste ano ou planejar), etapa, com quem está e até quando. Tem fotos, andamento com anotações só da equipe e mensagem pronta para cobrar resposta;
   - **itens do laudo de inspeção**: escolha os que viram demanda. Vão o título, o local, a prioridade, o prazo e as fotos, sem repetir o que já veio, mesmo quando sai uma revisão do laudo;
   - **visita do mês**: roteiro de cima para baixo, só com os sistemas que o prédio tem. O que precisa de atenção vira demanda, com a foto. O que não deu para ver volta marcado na visita seguinte;
   - **relatório em PDF para o condomínio**, em linguagem simples, só com o que você liberar: o que depende de decisão, como está o prédio, próximas datas, demandas, concluídas, adiadas com o motivo, visita, vencimentos e laudos. Há uma versão para o síndico e o conselho, com a previsão de gasto, e outra para os moradores, sem valores;
   - **relatórios enviados**: o app guarda o PDF de cada um. A partir do segundo para o mesmo leitor, o relatório aponta o que é novo e o que mudou, e põe numa tabela curta o que continua igual. O que tem risco (agir primeiro) sai sempre por extenso. Quem preferir tudo por extenso desliga **Resumir o que não mudou**. Excluir um relatório registrado por engano faz o seguinte voltar a comparar com o anterior;
   - anotações internas, nota fiscal, preços da empresa e dados de outros clientes nunca saem no relatório. Antes de enviar, o app avisa quando encontra algo parecido com telefone, CPF, e-mail ou número de unidade;
   - as demandas ficam só neste aparelho. Para outra pessoa da equipe ver, ela precisa abrir a cópia de segurança;
   - a 4.0 cria as gavetas das demandas e das visitas no aparelho, sem mexer no resto. Depois disso, a versão 3.7.1 não abre mais neste aparelho: faça uma cópia completa antes de atualizar;
   - correção de um defeito das versões anteriores: o que era digitado logo antes de fechar ou recarregar o app, ou enquanto a gravação falhava, podia se perder. Agora volta na próxima abertura;
   - ao tocar em **Atualizar**, as outras janelas abertas do app também passam para a versão nova.

34. Compra de imóvel usado, parecer técnico e busca única (4.1). O botão do início passa a se chamar **Novo trabalho**:
   - **vistoria para compra de imóvel usado**: lista própria por cômodo, sem construtora nem termo de recebimento. Cada ocorrência recebe quando resolver (antes de ocupar, no primeiro ano ou pode ser programado) e o tamanho do serviço (reparo pontual, reforma de uma parte, troca do sistema, investigar antes ou regularizar). A faixa de custo é opcional e digitada por vocês;
   - o laudo da compra também compara o imóvel com os documentos e as áreas, mostra a situação de cada sistema, diz o que não foi possível verificar e como completar, responde às mudanças que o comprador pretende fazer e termina com a lista **Antes de assinar**. Não avalia o preço nem a parte jurídica, e não recomenda comprar nem desistir;
   - o documento da compra pode se chamar laudo técnico ou parecer técnico. Aberto por um serviço da Gestão, segue o nome que está na proposta;
   - **parecer técnico**, com seis documentos: parecer técnico, parecer do assistente técnico, laudo pericial, laudo de constatação, relatório técnico e quesitos. Cada um começa com os capítulos mais comuns, e vocês escrevem, mudam a ordem, tiram e acrescentam;
   - **texto dos capítulos**: subtítulo, lista e negrito. As fotos e as fichas são citadas pelo número, e o app corrige o número no texto quando a ordem muda;
   - **quesitos**: um por um ou colados de uma lista, separados por quem perguntou. No parecer do assistente técnico, cada resposta do perito recebe concorda, concorda em parte ou discorda. A anotação "Por que perguntar" é interna e só sai no documento se vocês ligarem;
   - **peças de processo** (quesitos, parecer do assistente técnico e laudo pericial) não entram na lista de documentos que o condomínio recebe na assessoria;
   - **busca única**: em **Procurar em tudo**, no menu, na lupa do topo ou no link que aparece ao procurar em uma lista. Acha trabalhos, fichas, clientes, serviços, demandas, tarefas, lançamentos, modelos, excluídos e telas do app por nome, endereço, telefone, número, mês ou palavra do texto. Olha só o que está neste aparelho e não guarda o que foi digitado;
   - **Gestão**: serviços novos "Parecer técnico" e "Vistoria de constatação". Os serviços de perícia, assistência técnica e assessoria agora abrem o documento certo;
   - a troca do tipo do trabalho e a cópia de dados entre trabalhos também valem para os documentos novos;
   - correções: na tela cheia, a folha seguinte do PDF já aparece pronta; um contrato mensal com documento emitido não pede mais o registro da entrega; a seta de voltar leva à tela de onde o trabalho foi aberto por último; os links de **Antes de sair do local** e de **Para emitir** chegam ao campo certo também em aparelho lento.

35. Meu dia, propostas no padrão da empresa, cobrança com cartão e tutorial (4.2):
   - **tutorial em cada tela**: na primeira vez, o app escurece a página e destaca um botão por vez, com uma explicação curta. Para rever, toque no **?** do topo ou em **Tutoriais**, no menu, onde também se liga e desliga a abertura automática;
   - **Meu dia**: compromissos, pedidos, cobranças, propostas, notas fiscais e prazos em uma lista só, por assunto e do mais urgente para o menos urgente. **Um por um** abre os itens em sequência. Um pedido novo entra na hora, no topo;
   - **colar o pedido**: o e-mail do formulário do site ou a conversa do WhatsApp vira pedido, com nome, contato, endereço, serviço e relato separados para conferir. O endereço e o relato chegam ao laudo;
   - **proposta completa**: capa, apresentação, objeto, escopo, base normativa, metodologia com os recursos técnicos e fotos, prazo, investimento, condições gerais e aceite. A **resumida** continua, e a visita técnica já começa nela. A visita paga pode ser abatida na proposta seguinte;
   - **textos e recursos da empresa**, em **Gestão › Preços**: um texto geral para todas as propostas e, se preciso, um só de cada serviço. **Recursos** guarda a explicação e as fotos de cada equipamento. O modelo inteiro passa para outro aparelho em um arquivo, sem preços, clientes ou dados bancários;
   - **cartão com a taxa certa**: a empresa digita ou cola as taxas da maquininha e do link e escolhe até quantas vezes paga a taxa, embutida ou não no preço. Acima disso, o cliente paga. O parcelamento maior só entra na proposta pela janela **Negociar o pagamento**, que mostra parcela, total e quanto sobra para a empresa;
   - **aceite**: valor combinado, forma de pagamento escolhida, mensagem do cliente guardada, recebimentos lançados, custo e lembrete da ART;
   - **receber**: QR Code do PIX já com o valor e link de pagamento da InfinitePay criado pelo app, sem servidor. O link não vence, não pode ser cancelado e aceita mais de um pagamento: a pessoa confere no banco e registra aqui. **Recebi** aceita parte do valor e, no cartão, anota as parcelas, a taxa, o valor líquido e o dia em que cai na conta;
   - **menos erro no dia a dia**: aviso de dois compromissos no mesmo horário; o que falta ao concluir um serviço, com o motivo quando se conclui assim mesmo; atrasados de outros meses em linha separada no Financeiro; origem "Cliente antigo" para quem volta; equipamentos e normas sugeridos conforme o tipo de laudo e o tema; a planilha de preços trazida de novo não apaga o que ela não tem, como as taxas do cartão;
   - boleto sai das opções novas. Os registros antigos ficam como estavam;
   - **toque e digitação**: depois de digitar, o primeiro toque em um botão ou em outro campo já vale, mesmo quando a tela se atualiza ao sair do campo. No computador, a data pode ser digitada no ritmo de cada um, e o ano aceita dois números. Quem troca de tela rápido não vê mais a anterior voltar por cima. Em **Equipamentos**, adicionar e remover funcionam na primeira vez.
36. Situação da empresa, agenda da semana e fechamento do mês (4.3):
   - **contas fixas**, em **Gestão › Financeiro**: o que a empresa paga todo mês, ou a cada tantos meses, é cadastrado uma vez, sem data para acabar. A despesa de cada mês aparece sozinha. Dá para reajustar a partir de um mês, pular um só, encerrar e marcar débito automático. O app também mostra as despesas que já se repetem e oferece torná-las fixas;
   - **caixa e decisões**: com o saldo do banco informado uma vez, a tela mostra a previsão do caixa em 30, 60 e 90 dias, só com o que já foi contratado; o mínimo que precisa entrar por mês; a meta; o que sobrou em cada mês; e quanto separar para o imposto. O app não consulta o banco: soma o que foi marcado como recebido e desconta o que foi pago;
   - **Fator R**, só para empresa do Simples: quanto a folha e o pró-labore pesam na receita dos doze meses anteriores ao atual (LC 123/2006, art. 18). É uma conta aproximada, para conversar com o contador;
   - **decisões**: quanto rende a hora de cada tipo de serviço, de onde vêm os clientes, por que não fecham e quanto tempo leva cada etapa. Com menos de três casos, o app diz que ainda não dá para concluir;
   - **fechar o mês**: uma página em PDF com entradas, saídas, resultado, meta, notas e atrasos, com a lista de lançamentos para o contador, se quiser. Se um lançamento do mês mudar depois do fechamento, o app avisa o que mudou;
   - **agenda da semana**: cada dia em uma linha, com a duração dos compromissos, os horários livres e o aviso de dois ao mesmo tempo, com a sugestão de outro horário e a mensagem para o cliente. A visão em lista continua;
   - **horas sem esquecer**: depois da vistoria e ao emitir o laudo, o app pergunta as horas e já sugere as previstas ou as que as fotos indicam;
   - **quando dá para entregar**: soma as horas que faltam nos laudos em andamento e sugere o prazo da proposta;
   - **depois da entrega**: lembretes para apresentar o laudo, dar baixa na ART, pedir uma avaliação e voltar a falar com o cliente, cada um com a mensagem pronta. O pedido de avaliação é igual para todos, sem brinde nem desconto;
   - **filtros e carga** em **Serviços**: por tipo, pessoa e período, com as horas de laudo de cada um;
   - **comprovante** (foto ou PDF) na despesa e no recebimento, também na cópia de segurança e na planilha do Excel.
37. Painel da empresa, vistoria de locação e laudos mais completos (4.4):
   - **painel da empresa**: a primeira tela da Gestão resume o caixa, o mês, as propostas, o trabalho em andamento e as pendências, com o que pede atenção no topo. O início ganha uma linha, sem valores, que leva a ele. Em cada aparelho dá para escolher onde o app abre: nos laudos, em Meu dia ou no painel;
   - **vistoria de locação**: entrada, saída ou durante o contrato, com as partes, as chaves, os medidores, os acabamentos e os móveis. A saída nasce da entrada, já com as fotos e as respostas dela, e cada mudança é separada em desgaste do uso, dano, alteração (autorizada ou não), falta ou o que já existia. O laudo compara as fotos lado a lado e não diz quem paga;
   - **autovistoria**: finalidade da inspeção predial, com a lei da cidade, a notificação da Prefeitura, o prazo de garantia (decisão de quem assina), os serviços a fazer e a ciência do responsável pelo prédio;
   - **prazos do processo e da Prefeitura**: o app conta os dias úteis, para no recesso de 20/12 a 20/01, mostra como chegou à data e avisa antes. Feriado da cidade ou do tribunal é somado à mão, e a contagem deve ser confirmada com o advogado;
   - **visitas técnicas**: o levantamento e a orientação ganham o registro interno do que foi visto, com fotos, urgência e o serviço indicado, que já vira um pedido novo;
   - **investigação**: medições da água pela altura, do nível dos quatro lados, do caimento e da abertura da fissura, com o desenho das leituras; os objetivos do laudo, com a resposta de cada um na conclusão; e o plano de ação com prioridade;
   - **fotos**: dia e local da foto, de quem ela é (cliente, autos ou outra origem) e o par de foto normal e térmica do mesmo ponto;
   - **mais de uma ida ao local**, com o tempo do dia e do dia anterior e o que foi feito em cada uma;
   - **guia da visita para o cliente**: um PDF com o que vai acontecer no dia, quanto tempo leva e o que pedimos, com a mensagem pronta;
   - **roteiro de campo para imprimir**: os locais, os itens, as perguntas e o que levar, com espaço para escrever à mão;
   - **lista de materiais**: junta o que os tratamentos do laudo pedem, para o cliente comprar. As marcas são só as que a empresa digitar;
   - **tutorial**: quem já conhecia uma tela vê só o que é novo nela.
38. Agenda do mês, Google Agenda, reunião pelo Meet e conta da empresa (4.5):
   - **agenda do mês**: além da semana e da lista, o mês inteiro em uma tela, com vistorias, prazos, reuniões e tarefas. Tocar em um dia abre os compromissos dele;
   - **Google Agenda**, em **Gestão › Agenda**: o que está marcado no app vai para uma agenda própria no Google da pessoa, e as agendas que ela escolher aparecem no app, só para leitura. Se a data ou a hora mudar em um lado, muda no outro. Laudos, fotos e valores não vão. São dois caminhos, os dois sem custo: um toque, para quem entra com o login, ou um texto pronto, colado uma vez no Google;
   - **reunião com o cliente**: pelo Google Meet, presencial ou por telefone, a partir de Meu dia, da ficha do cliente ou do serviço. O convite sai pronto para o WhatsApp ou o e-mail, com a data, a hora e o link. Com a agenda ligada, o app cria a sala; sem ela, abre a tela do Google já preenchida, e a pessoa cola o link;
   - **conta da empresa**, opcional: as pessoas veem os mesmos clientes, serviços, tarefas, agenda e financeiro em todos os aparelhos. Sem internet, o app funciona igual e envia depois. Desde a 5.0, cada pessoa entra com a própria senha e só recebe o que pode ver (item 41);
   - **duas pessoas no mesmo registro**: o app junta o que cada uma mudou. Se foi o mesmo campo, fica o mais novo, e **Para conferir** mostra o outro, com a opção de trocar;
   - **o que continua no aparelho**: laudos, fotos, comprovantes e assinaturas. O laudo de outra pessoa aparece na lista, com o nome de quem está com ele. A conta não substitui a cópia de segurança;

   - correções: a ficha **Acompanhamento da abertura** compara as leituras pela data, também quando são de meses diferentes; a foto salva sai com a terminação .jpg; **Adicionar locais** funciona na compra que ainda não tem nenhum; a proposta resumida cabe em duas folhas, sem título sozinho no fim da folha; e a ficha só cita o ponto do croqui quando ele está marcado em uma planta do laudo.
39. Acertos de tela (4.5.1):
   - valores acima de R$ 100 mil encostavam um no outro no quadro **Caixa** do painel, e na seta da lista **Decisões**, em celulares estreitos;
   - na leitura automática dos ensaios, o número não se separa mais da unidade no fim da linha, como já era no PDF;
   - na primeira abertura de uma versão nova, o botão **Atualizar** aparece assim que o tutorial da tela é fechado. Antes, era preciso abrir outra tela e voltar ao início;
   - no croqui, na anotação e no enquadramento da foto, os botões do topo cabem inteiros em celulares estreitos;
   - em **Arrumar as fotos**, o aviso com "Desfazer" não cobre mais a lista de **Passar para…**;
   - o painel e o tutorial do Financeiro passam a chamar a aba pelo nome certo, **Caixa**.
40. Primeira entrada na conta da empresa (4.5.2). A entrada com o Google, dessa versão, deu lugar ao login com senha (item 41).
41. Login, usuários e empresas clientes (5.0):
   - **entrada com senha**: com a conta ligada, o app abre na tela de entrada. A pessoa usa o e-mail, o CPF ou o CNPJ e a senha dela. No primeiro acesso, ela abre o link do convite, confirma quem é e cria a senha. O código do convite vale uma vez, por 7 dias;
   - **Usuários**, no menu de quem é da gestão: incluir uma pessoa, escolher o prazo do acesso (sem prazo, 1 semana, 1, 3 ou 6 meses, 1 ano ou outra data) e ligar, uma a uma, as partes do app que ela vai usar. Antes de liberar, o app mostra o que a pessoa vai poder usar e o que não vai ver. Depois, dá para renovar, mudar, bloquear, mandar um código para senha nova e ver o histórico;
   - **três tipos de acesso**: usuário, com as funções escolhidas; gestão da conta, que vê tudo da empresa e cuida dos usuários; e gestão geral do aplicativo, que também cuida das empresas clientes. A gestão geral não tem prazo, e o app não deixa a última pessoa sair dela;
   - **só chega ao aparelho o que a pessoa pode ver**: quem não tem uma função não recebe os dados dela. Com "Vê o trabalho de todos" desligado, a pessoa recebe só o que criou e o que está no nome dela;
   - **cada pessoa tem o seu espaço no aparelho**: quem entra no mesmo tablet não encontra os laudos de quem saiu;
   - **prazo**: o app avisa a partir de 7 dias antes. Vencido, a tela diz com quem falar, e nada é apagado;
   - **sem internet**: quem já entrou continua usando o app por até 30 dias desde a última conversa com a conta;
   - **Empresas clientes**, para a gestão geral: liberar outra empresa, com o gestor dela, as funções do plano, o número de pessoas e o prazo; renovar, suspender e anotar os pagamentos. A gestão geral vê as quantidades de uso, e não os dados do cliente. Nos PDFs da empresa cliente, sai a marca dela;
   - **agenda do Google**, opcional: cada pessoa liga a própria depois de entrar, e pode ser de outro e-mail;
   - **como preparar**: em **Empresa › Login e conta online**, em quatro passos, uma vez só, com uma conta gratuita do Supabase no nome da empresa. Os documentos das pessoas são digitados ali e vão direto para o banco da empresa: nada disso fica no código do app;
   - quem tinha guardado a conta na 4.5.2 continua com o app aberto, e o endereço já vem preenchido nos passos novos.
42. Painel completo, endereço em partes e várias visitas (5.0.0.1):
   - **Painel da empresa**: aparece inteiro também no aparelho em que ainda não há serviço nem lançamento, com a explicação do começo em cima;
   - **endereço**: rua, número, complemento, bairro e cidade em campos separados, no cliente, no imóvel e no serviço novo. Depois da busca pelo CEP, o cursor vai para o número. No laudo e na proposta, o endereço continua saindo em uma linha;
   - **Visitas ao imóvel**, na ficha do serviço: quantas forem precisas, uma por uma ou em série. Todas aparecem na agenda e no Meu dia.
43. O app passa a se chamar **FMM Engenharia** (5.0.1). A pasta da cópia automática criada antes, com o nome FMM Vistorias, continua valendo.
44. Mudança para o endereço próprio (5.0.1). Os dados ficam no aparelho e pertencem ao endereço, então cada aparelho leva os seus por uma cópia de segurança:
   - quando **app.fmmengenharia.com.br** entra no ar, o app no endereço antigo percebe sozinho e mostra o aviso no início;
   - **Mudança de endereço**: quatro passos, com o texto certo para Android, iPhone e computador. Guardar a cópia, abrir e instalar o app novo, trazer a cópia e conferir;
   - se algo mudar depois da cópia, o primeiro passo volta a ficar pendente;
   - no endereço novo, o início oferece **Trazer a cópia** enquanto o app está vazio;
   - **Já está tudo no novo** encerra o app antigo naquele aparelho, sem apagar nada. Dá para abrir o antigo mesmo assim;
   - as páginas de teste da pasta `dev` só funcionam no computador, no endereço local.
45. Entrada com senha em todos os aparelhos (5.0.2). O app já vem com o endereço da conta da empresa, e toda abertura começa pela tela de entrada:
   - quem já entrou continua dentro;
   - num aparelho com dados feitos sem login, a primeira entrada pergunta de quem eles são. Nada é apagado;
   - no computador de testes, o app continua sem login.

46. Ajustes pedidos depois do uso em campo (5.1):
    - Abertura do app só com o logo; vários contatos por cliente; endereço do cliente no novo serviço; número da próxima proposta já preenchido.
    - Contorno da caneta nas fotos pode ser tirado. Ambiente "Garagem / vaga", com itens próprios. Ambientes reordenados arrastando. Equipe na vistoria; horas com observações e edição.
    - Croqui: começa em "Selecionar", portas giram certo, área arrasta sem erro e o nome do ambiente é o mesmo no laudo; Aparar (TR), Estender (EX), Unir (J), linha de comando em português e escadas com detalhe em planta e corte.
    - Gestão: investimentos; equipamento com compra, valor, condição e certificado de calibração (aviso com 60 dias, anexo no laudo).
    - Propostas: revistoria inclusa ou por fora, proposta assinada digitalmente e proposta feita fora do app.
    - Cores do app e do laudo, lembretes no aparelho e arquivos em Word (liberados por função de usuário).

47. Revisão dos ajustes da 5.1 (5.2):
    - Abertura com o logo completo, sem moldura. Calendário, relógio e mês próprios do app, iguais em todos os aparelhos (`js/calendario.js`).
    - Propostas: escolha entre "Completa, com fotos" e "Resumida"; foto do imóvel na capa (opcional); recursos técnicos com fotos padrão por atividade (`js/fotosproposta.js`); a assinatura vale só para a revisão e o valor assinados; condições gerais por tipo de serviço, com a autorização de uso de imagens.
    - Croqui: barra e comandos no estilo CAD, em português (`js/barracad.js`); 12 tipos de escada, com folha de planta e corte (`js/escada.js`).
    - Word refeito (`js/word.js`): logo, cores das tabelas, fotos, sumário com pontilhado, rodapé da empresa e títulos que não ficam sozinhos no pé da folha.
    - Ambientes: a ordem muda arrastando, e só ao soltar. Horas com começo e fim, que calculam o total. Outro contato direto na ficha do serviço.
    - Investimentos por categoria, sem misturar com contas fixas. Certificado de calibração anexado ao laudo com um toque, por equipamento.
    - Cores dos PDFs e das telas no mesmo lugar. Lembretes com o app fechado no Android instalado, sem hora certa; para hora certa e para o iPhone, a Google Agenda.

## Ainda não tem (próximas versões)
- Laudos e fotos na conta da empresa. Hoje cada laudo fica no aparelho em que foi feito.
- Recuperação da senha por e-mail. Hoje, quem cuida dos usuários manda um código para a pessoa criar outra.
- Cobrança automática das empresas clientes do app. Os pagamentos são anotados à mão.
- Confirmação automática do pagamento pelo cartão ou pelo link.
- Página para o condomínio acompanhar a assessoria pela internet.
- Ligação direta com a IA, sem copiar e colar.

## Endereço publicado
**https://delsonjuunior.github.io/fmm-vistorias/** (GitHub Pages, repositório público delsonjuunior/fmm-vistorias). Só o código fica lá; as vistorias ficam no aparelho.

O endereço próprio será **https://app.fmmengenharia.com.br/**, no mesmo GitHub Pages. A ordem da troca:
1. Todos os aparelhos com a 5.0.1 ou mais nova e com uma cópia completa guardada fora deles. Depois da troca, o endereço antigo não entrega mais versão nova.
2. Publicar na raiz o arquivo `CNAME`, com uma linha: `app.fmmengenharia.com.br`.
3. Criar o registro CNAME `app` no DNS do domínio, com o valor `delsonjuunior.github.io`.
4. Com o certificado pronto, marcar **Enforce HTTPS** nas configurações do GitHub Pages.
5. Em cada aparelho, seguir o aviso do app.

**No Galaxy (celular e tablet)**: abra o endereço no Chrome, toque no menu ⋮ e depois em **Adicionar à tela inicial** (ou **Instalar app**).

**No iPhone e no iPad** (iOS 16.4 ou mais novo): abra o endereço no Safari, toque em **Compartilhar** e em **Adicionar à Tela de Início**. Deixe "Abrir como App da Web" ligado e toque em **Adicionar**. Instale antes de começar a usar: o que for feito no Safari não passa para o app instalado, a não ser por uma cópia de segurança.

Depois de aberto uma vez com internet, o app funciona sem ela. Quando sai uma versão nova, o início mostra o aviso **Atualizar**.

### Teste em cada aparelho (5 minutos)
1. Abra o app pelo ícone, com internet, e toque no logo › **Este aparelho**. Espere os testes terminarem.
2. Em "Caneta e dedo", risque com a caneta, com o botão da caneta apertado e com o dedo.
3. Em "Câmera", tire uma foto com o aparelho em pé e responda se ela apareceu certa.
4. Em "Arquivo do laudo", toque em **Ver**, **Enviar** e **Salvar**, e responda se o arquivo chegou.
5. Ligue o modo avião, feche o app, abra de novo pelo ícone e volte a esta tela.
6. Toque em **Enviar o resultado**.

## Arquivos
- `index.html`, `css/`, `js/`: o app.
  - `js/roteiro.js`: itens do checklist;
  - `js/comotestar.js` e `js/comotestar2.js`: passo a passo do "i";
  - `js/pdf.js`: laudo em PDF;
  - `js/layout.js`, `js/pdfcapa.js` e `js/telalayout.js`: modelos de layout, capas e a tela de ajuste;
  - `js/config.js` e `js/telaempresa.js`: dados da empresa, equipe e equipamentos;
  - `js/telaanexos.js`: outros anexos do laudo;
  - `js/indice.js`: barra de partes das telas longas;
  - `js/guarda.js` e `js/lixeira.js`: gravação segura, avisos de erro e trabalhos excluídos;
  - `js/desfazer.js`: volta o que saiu do laudo (ambiente, ficha, pavimento, pacote);
  - `js/aproveitar.js`: cópia de outra unidade ou de outro laudo;
  - `js/telaambientes.js`: janela que adiciona vários ambientes;
  - `js/fotodados.js`: dia, hora e local da foto;
  - `js/fotosgerais.js`: fotos gerais de cada ambiente e o que falta fotografar na cautelar;
  - `js/origemfoto.js`, `js/parfoto.js` e `js/teladadosfoto.js`: de quem é a foto, o par de foto normal e térmica e a janela com os dados;
  - `js/idas.js` e `js/telaidas.js`: idas ao local e o tempo em cada uma;
  - `js/roteirocampo.js`, `js/telaroteiro.js` e `js/pdfroteiro.js`: roteiro de campo para imprimir;
  - `js/emissao.js`: confirmações antes de emitir, PDFs guardados e aviso de laudo emitido que mudou;
  - `js/pdfassinado.js`: passo a passo da assinatura digital e leitura do PDF assinado;
  - `js/aparelho.js` e `js/telaaparelho.js`: instalação, atualização, entrega de arquivos e a tela de teste do aparelho;
  - `js/numero.js`: leitura dos números digitados;
  - `js/menu.js`: menu lateral;
  - `js/clientes.js` e `js/telaclientes.js`: regras e telas do cadastro de clientes;
  - `js/pedirdocs.js`: lista de documentos recolhida e pedido por mensagem;
  - `js/copia.js`, `js/telacopia.js` e `js/zip.js`: cópia de segurança, em partes ou só do que mudou;
  - `js/arquivar.js`: laudos antigos guardados em arquivo, com as fotos fora do aparelho;
  - `js/pasta.js` e `js/local.js`: cópia automática em uma pasta e o que o app já copiou;
  - `js/inicio.js`: bloco "Hoje" e lista de trabalhos por mês;
  - `js/trocartipo.js`: troca do tipo do laudo;
  - `js/arrumarfotos.js`: ordem e lugar das fotos;
  - `js/comodo.js`: cômodo por medidas no croqui;
  - `js/cobrar.js` e `js/pix.js`: mensagem de cobrança e código PIX;
  - `js/telamodelos.js`: modelos de ficha guardados;
  - `js/gestao.js`: regras da gestão (etapas, prazos, parcelas, avisos, cálculo do preço, leitura de planilhas);
  - `js/telagestao.js`, `js/telaservico.js` e `js/telaprecos.js`: telas da gestão;
  - `js/tour.js`, `js/tutoriais.js` e `js/telatutoriais.js`: tutorial que destaca cada item, os textos por tela e a lista completa;
  - `js/painel.js` e `js/telapainel.js`: regras e tela do painel da empresa;
  - `js/dia.js`, `js/teladia.js`, `js/agenda.js` e `js/icones.js`: Meu dia, choque de horário e ícones das listas;
  - `js/pedido.js` e `js/telapedido.js`: leitura do pedido colado e a tela do novo serviço;
  - `js/cartao.js`, `js/telataxas.js` e `js/negociar.js`: conta do cartão, taxas da empresa e negociação do pagamento;
  - `js/aceite.js`, `js/receber.js`, `js/qr.js` e `js/link.js`: aceite, recebimento, QR Code e link de pagamento;
  - `js/caso.js`: equipamentos, normas e relato conforme o tipo de laudo e o tema;
  - `js/fixas.js`, `js/telafixas.js` e `js/comprovante.js`: contas fixas, saldo do banco e comprovantes;
  - `js/caixa.js`, `js/decisoes.js`, `js/telasituacao.js` e `js/pdfmes.js`: previsão do caixa, mínimo do mês, Fator R, decisões e fechamento do mês;
  - `js/telasemana.js`, `js/horas.js` e `js/prazo.js`: agenda da semana, horas de cada serviço e prazo possível;
  - `js/depois.js` e `js/teladepois.js`: lembretes e mensagens de depois da entrega;
  - `js/telames.js`: agenda do mês;
  - `js/gagenda.js`, `js/ligagoogle.js` e `js/telagagenda.js`: o que vai para o Google Agenda e o que vem de lá, a conversa com ele e a tela da ligação;
  - `js/gcalrest.js` e `js/roteirogoogle.js`: os dois caminhos da ligação, pelo login ou pelo texto colado no Google (Apps Script);
  - `js/reuniao.js` e `js/telareuniao.js`: reunião com o cliente, sala do Meet e convite;
  - `js/acesso.js` e `js/funcoes.js`: o que cada pessoa vê e pode mudar, e a lista das funções do app;
  - `js/porteiro.js` e `js/telaentrar.js`: quem pode abrir o app neste aparelho e as telas de entrada;
  - `js/espaco.js`: o espaço de cada pessoa no mesmo aparelho;
  - `js/casa.js`: o endereço da conta da empresa dona do app. Vazio, o app abre sem login;
  - `js/telausuarios.js`, `js/telaempresas.js` e `js/telapreparar.js`: usuários, empresas clientes e os passos para pôr a conta no ar;
  - `js/nuvem.js` e `js/sqlonline.js`: entrada com senha, conversa com o servidor e o texto que prepara o banco, com as regras de acesso;
  - `js/juncao.js` e `js/sinc.js`: junção do que cada aparelho mudou e a hora de enviar e receber;
  - `js/telaonline.js` e `js/laudofora.js`: Minha conta e o laudo que está em outro aparelho;
  - `js/intimacao.js` e `js/telaintimacao.js`: prazos do processo e da Prefeitura;
  - `js/visitatecnica.js`, `js/telavisitatec.js` e `js/pdfvisita.js`: registro da visita de levantamento ou de orientação;
  - `js/guiacliente.js`, `js/telaguia.js` e `js/pdfguia.js`: guia da visita para o cliente;
  - `js/assessoria.js`: regras da assessoria condominial (demandas, visitas e o que o condomínio pode ver);
  - `js/telaassessoria.js` e `js/telavisita.js`: telas do painel do prédio, das demandas, do envio e da visita do mês;
  - `js/pdfassessoria.js`: relatório para o condomínio em PDF;
  - `js/propostas.js`, `js/telaproposta.js`, `js/pdfcomercial.js` e `js/pdfproposta.js`: textos padrão, aba Proposta, proposta completa, proposta resumida e recibo em PDF;
  - `js/recursos.js` e `js/telarecursos.js`: recursos técnicos da proposta, com fotos, e o modelo em arquivo;
  - `js/xlsx.js`: leitura e escrita de planilhas do Excel;
  - `js/graficos.js` e `js/campos.js`: gráficos e campos de formulário;
  - `js/croqui.js`: editor do croqui;
  - `js/anotacao.js`: anotação nas fotos;
  - `js/recolher.js`: painel que recolhe no croqui e nas anotações;
  - `js/desenho.js`: assinatura;
  - `js/pendencias.js`: o que falta para emitir e a etapa de cada trabalho;
  - `js/planilha.js` e `js/zip.js`: planilha e pacote de fotos;
  - `js/tecnico.js` e `js/analise.js`: telas e regras da inspeção predial e da investigação;
  - `js/catalogo.js`, `js/catalogo2.js` e `js/variacoes.js`: manifestações, causas prováveis e títulos;
  - `js/terapias.js` e `js/terapias2.js`: tratamentos e materiais;
  - `js/listamateriais.js`, `js/telamateriais.js` e `js/pdfmateriais.js`: lista de materiais para o cliente;
  - `js/ensaios.js` e `js/hipoteses.js`: ensaios, medições e causas da investigação;
  - `js/medicoes.js`, `js/telamedicoes.js` e `js/objetivos.js`: contas e desenhos das medições e os objetivos do laudo;
  - `js/autovistoria.js` e `js/telaauto.js`: autovistoria pedida pela lei da cidade;
  - `js/roteiro-inspecao.js` e `js/roteiro-investigacao.js`: itens por local, documentos, prioridades, prazos e leis;
  - `js/normas.js`: título e ano das normas citadas;
  - `js/pdftec.js`, `js/pdfinspecao.js` e `js/pdfinvestigacao.js`: os dois laudos em PDF;
  - `js/roteiro-compra.js`, `js/compra.js`, `js/telacompra.js` e `js/pdfcompra.js`: itens, regras, telas e laudo da compra de imóvel usado;
  - `js/roteiro-locacao.js`, `js/locacao.js`, `js/telalocacao.js` e `js/pdflocacao.js`: itens, regras, telas e laudo da vistoria de locação;
  - `js/parecer.js`, `js/telaparecer.js` e `js/pdfparecer.js`: regras, telas e PDF do parecer técnico e dos documentos de perícia;
  - `js/busca.js` e `js/telabusca.js`: regras e tela da busca única;
  - `js/revisao.js`, `js/telarevisao.js` e `js/pdfrevisao.js`: regras, telas e páginas da revistoria;
  - `js/telanormas.js`: tela Normas citadas;
  - `js/ia.js` e `js/telaia.js`: apoio de IA (pedido sem dados pessoais, leitura e conferência da resposta) e as telas;
  - `js/cautelar.js` e `js/telacautelar.js`: regras, croqui de situação e telas da vistoria cautelar;
  - `js/artpdf.js`: leitura de PDF.
- `vendor/pdfmake.min.js`: gerador de PDF (pdfmake 0.2.12, licença MIT).
- `vendor/pdf.min.js` e `pdf.worker.min.js`: leitor de PDF (PDF.js 3.11, licença Apache 2.0), usado na ART e na planta.
- `assets/Carlito-*.ttf` e Montserrat: fontes (licença OFL).
- `assets/icone-*.png`: ícones do app instalado (Android, iPhone e iPad).
- `sw.js`: guarda o app para abrir sem internet. Aumente a versão ao mudar arquivos.
- `servidor.ps1`: servidor local de teste. Ele entrega `js/casa.js` sempre vazio, para as provas nunca falarem com a conta de verdade; com `-CasaProva`, entrega a conta de mentira. No endereço local, o modo sem internet só liga com `?sw` no endereço.
- `dev/teste_pdf.html`: gera um PDF com dados fictícios (`?tipo=obra` ou `?tipo=areas` para os outros modelos).
- `dev/teste_v25.html`: cria uma inspeção e uma investigação com dados fictícios e confere o catálogo (`semear()`, `catalogo()`, `limpar()`).
- `dev/teste_v26.html`: cria revisões a partir de laudos fictícios e confere os PDFs (`revisar()`, `ver()`, `limpar()`).
- `dev/teste_v27.html`: gera laudos fictícios com os modelos de layout.
- `dev/teste_v31.html`: confere as regras do apoio de IA com respostas simuladas e a leitura de números (`regras()`, `tipos()`, `numeros()`, `limpar()`).
- `dev/teste_guarda.html`: simula falta de espaço, foto demorada e tela trocada no meio da gravação (`guarda()`) e as falhas conhecidas do iPhone (`iphone()`).
- `dev/teste_v34.html`: gera cada tipo de laudo com nada, um item, parte e tudo verificado e procura conclusão sem base e frase quebrada (`regras()`, `falhas(tipo)`, `rev(tipo, resultados)`).
- `dev/teste_v35.js`: cria laudos fictícios de todos os tipos e confere se cada ponto de "Antes de sair do local" e do que falta chega ao campo certo (`semear()`, `percorrer(tipo)`, `limpar()`).
- `dev/teste_v36.html`: confere as fotos gerais, os documentos da inspeção e a leitura do PDF assinado (`regras()`) e gera laudos com 1 a 7 fotos por ambiente (`pdfs()`).
- `dev/teste_v37.js`: tela inicial, troca de tipo, fotos, cobrança e PIX (`contas()`), cópia em partes (`copias()`), laudos arquivados (`arquivo()`), cópia em pasta (`pastas()`) e a área do croqui no laudo (`areaNoLaudo()`). Esvazia e restaura os dados: só roda no endereço local.
- `dev/teste_v40.js`: cria um prédio fictício com assessoria (`semear()`, `limpar()`) e confere as regras (`regras()`), o relatório, em que nenhum texto interno pode aparecer (`sigilo()`, `casos()`), a cópia e o banco (`copia()`, `banco()`), as telas (`telaDemandas()`, `telaVisitas()`, `telaEnvio()`, `portas()`, `larguras()`), a saída do app no meio da gravação (`saida()`) e o que costuma quebrar: falta de espaço, toque duplo, código dentro do texto e 400 demandas (`extremos()`).
- `dev/teste_v41.js`: cria uma compra e um documento de cada tipo com dados fictícios (`compra()`, `parecer(tipo)`, `gravar()`, `limpar()`), mostra as folhas do PDF (`pdf()`, `verFolhas()`, `verPagina()`) e confere a busca (`busca()`), a troca de tipo e a cópia entre trabalhos (`trocas()`), a cópia de segurança, o arquivo e a lixeira (`guardar()`) e o cadastro (`cadastro()`).
- `dev/teste_v42.js`: confere as contas do cartão, o QR Code, a leitura do pedido, os textos da proposta e as faltas (`regras()`), o link com respostas simuladas (`link()`), o caminho inteiro nas telas, do pedido ao recebimento (`telas()`), e a planilha de preços (`planilha()`). Cria clientes e serviços fictícios (`semear()`, `limpar()`).
- `dev/teste_v43.js`: confere as contas fixas, a previsão do caixa, o mínimo do mês, o Fator R, as decisões, a agenda da semana, o prazo possível e os lembretes de depois da entrega (`regras()`), as contas fixas no banco do navegador (`fixaNoBanco()`) e a cópia de segurança de tudo isso (`copia()`, com o navegador vazio). `semear()` cria uma empresa fictícia com um ano de lançamentos e `limpar()` apaga tudo.
- `dev/teste_v44.js`: confere o painel, a locação, a autovistoria, os prazos, as visitas, as medições, as fotos, o guia, o roteiro e a lista de materiais, em regras (`…Regras()`), telas (`…Telas()`) e PDFs (`…PDF()`), e a cópia de segurança (`copia()`). `comparar(endereço)` gera os mesmos laudos na versão publicada e na nova e aponta qualquer diferença.
- `dev/teste_v45.js`: confere a agenda do mês, a ligação com o Google Agenda e a reunião pelo Meet, em regras (`agendaRegras()`, `reuniaoRegras()`), conversas (`agendaConversa()`, `agendaDois()`, `reuniaoSala()`) e telas (`agendaTelas()`, `reuniaoTelas()`). O Google é de mentira: nada sai para a internet.
- `dev/teste_conta.js`, `dev/teste_conta_telas.js` e `dev/teste_agenda_conta.js`: conferem a conta da empresa com vários aparelhos ao mesmo tempo, as permissões, o que acontece quando duas pessoas mudam o mesmo dado, uma sequência ao acaso (`contaAcaso()`), todas as telas com cada combinação de funções (`contaFuncoes()`), os tutoriais (`contaTutoriais()`) e a agenda ligada pelo login. O servidor é de mentira (`dev/nuvem_falsa.js`), e o Google também (`dev/google_rest.js`).
- `dev/teste_entrada.js`: faz o caminho inteiro, com o app recarregando de verdade: preparar a conta, criar a senha, entrar, cuidar dos usuários e das empresas clientes, vencer, bloquear e trocar de pessoa no aparelho (`comecar('tudo')`, `nota()`, `terminar()`). Não roda na porta 8765, onde pode haver dados de verdade: ligue outra com `servidor.ps1 -Porta 8770`. `dev/antes_nuvem.js` põe o servidor de mentira antes de o app abrir.
- `dev/teste_casa.js`: o app com a conta já publicada, no servidor com `-CasaProva`: quem já entrou, sair e voltar, aparelho novo e aparelho com dados sem login.
- `dev/teste_mudanca.html`: faz a mudança de endereço inteira entre duas portas, do aviso ao app antigo encerrado, e compara os dados dos dois lados (`M.tudo()`, `M.nota()`). Ligue `servidor.ps1 -Porta 8770` e `servidor.ps1 -Porta 8771 -Cors`. Apaga o que houver nessas duas portas.
- `dev/so_aqui.js`: impede que as páginas de teste funcionem fora do endereço local.
- `dev/teste_ajustes.js`: confere o endereço em partes, o painel sem dados e as visitas do serviço (`regras()`, `telas()`). A busca do CEP é de mentira.
- `dev/mesa.js`: junta os testes e os atalhos em uma linha, sem abrir janelas nem baixar arquivos.
- `dev/passo.js`: percorre as telas como uma pessoa faria, pelo nome dos botões (`ligar()`).
- `dev/teste_tour.js`: abre cada tela e confere se todo passo do tutorial encontra o item, sem cobrir o destaque (`preparar()`, `passar()`, `ler()`).
- `dev/croqui_comodo.js`: confere o cômodo por medidas em várias posições.
- `dev/pdf_assinado.js`: faz um PDF com assinatura digital de mentira, só para os testes.
- `dev/laudos_teste.js`: monta os laudos fictícios usados nos testes 3.4 a 4.1.
- `dev/croqui_cotas.html` e `dev/croqui_tela.js`: conferem as cotas e a imagem do croqui.
- `dev/fotos_teste.html`: abre a marcação da foto com uma imagem de teste.
- `dev/ajuda.js`: atalhos para testar as telas pelo console.
- `dev/auditoria.js`: varre as telas atrás de texto cortado, botão pequeno, contraste baixo e campo sem nome (`varrer(telas)`, `resumo(telas)`); mostra quais telas se refazem ao sair de um campo (`trocados(telas)`) e confere se o toque, o cursor e a letra digitada nesse instante não se perdem (`toques(telas)`).
- `dev/teste_v30.html`: cria clientes, serviços e lançamentos fictícios e confere as regras (`regras()`, `gestao()`, `copia()`, `semear()`, `limpar()`).
- `dev/validacao.js` (só no computador da empresa, fora do repositório): monta a planilha de conferência do catálogo.
