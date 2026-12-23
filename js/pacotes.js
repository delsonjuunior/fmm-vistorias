// Pacotes de itens por tipo de imóvel (fonte: Roteiro_Verificacao_Recebimento.md, parte 2, v0.2 — a revisar pela Fabíola).
// Cada pacote vira um "ambiente" verificado uma vez no laudo (tipo P), com seus grupos de itens.
// Item: id, o (o que verificar), c (como), nc (título padrão da NC), d (seg = segurança), ref (critério/norma), medida/mlabel/instr (quando mede)

const NR35 = 'Não subir no telhado sem condição segura (NR-35): vistoriar de ponto seguro, janela, drone ou binóculo.';

export const PACOTES = [
  { id: 'A', nome: 'Cobertura e fachadas', sigla: 'COB/FAC', info: 'Tudo o que protege o imóvel da chuva e do sol pelo lado de fora: telhado, rufos, calhas, laje de cobertura e impermeabilização, fachadas, vedação das esquadrias externas, estrutura aparente e linha de vida. Não inclui o interior nem a área externa.',
    normas: ['ABNT NBR 15575-5:2021 – Desempenho – Sistemas de coberturas;', 'ABNT NBR 9575:2010 – Impermeabilização – Seleção e projeto;', 'ABNT NBR 10844:1989 – Instalações prediais de águas pluviais;', 'ABNT NBR 13755:2017 – Revestimento cerâmico de fachadas;'],
    grupos: [
      { id: 'pA-cob', nome: 'Cobertura', itens: [
        { id: 'pA-telhas', o: 'Telhas: quebradas, deslocadas, sobreposição, fixação', c: `Visual. ${NR35}`, nc: 'Telha quebrada / deslocada na cobertura' },
        { id: 'pA-rufos', o: 'Rufos e contrarrufos (fixação, vedação)', c: 'Visual', nc: 'Rufo solto ou sem vedação', antes: { o: 'Cumeeiras, rufos e contrarrufos (fixação, vedação)', nc: 'Rufo solto ou sem vedação' } },
        { id: 'pA-cumeeira', o: 'Cumeeiras (fixação, vedação)', c: 'Visual', nc: 'Cumeeira solta ou sem vedação', l2: true },
        { id: 'pA-calhas', o: 'Calhas (caimento, emendas, fixação, desobstrução)', c: 'Visual; lançar água, se seguro', nc: 'Calha com caimento insuficiente ou vazamento em emenda', ref: 'ABNT NBR 10844', antes: { o: 'Calhas e condutores (caimento, emendas, fixação, desobstrução)', nc: 'Calha com caimento insuficiente / vazamento em emenda' } },
        { id: 'pA-condut', o: 'Condutores pluviais (fixação, emendas, desobstrução)', c: 'Visual; lançar água, se seguro', nc: 'Condutor pluvial com vazamento ou obstruído', ref: 'ABNT NBR 10844', l2: true },
        { id: 'pA-imper', o: 'Laje de cobertura e impermeabilização (manta exposta, proteção mecânica, ralos, rodapé de 30 cm)', c: 'Visual', nc: 'Impermeabilização com falha aparente / sem proteção mecânica', ref: 'ABNT NBR 9575' },
        { id: 'pA-forro', o: 'Forro sob o telhado (manchas, umidade) e acesso ao ático', c: 'Visual, com lanterna', nc: 'Mancha de umidade no forro sob a cobertura' },
        { id: 'pA-platib', o: 'Platibandas (rufo, pingadeira, fissuras)', c: 'Visual', nc: 'Platibanda sem pingadeira ou fissurada', antes: { o: 'Platibandas e muretas (rufo, pingadeira, fissuras)', nc: 'Platibanda sem pingadeira / fissurada' } },
        { id: 'pA-mureta', o: 'Muretas (rufo, pingadeira, fissuras)', c: 'Visual', nc: 'Mureta sem pingadeira ou fissurada', l2: true },
        { id: 'pA-linha', o: 'Linha de vida e ancoragens da cobertura (existência, identificação)', c: 'Visual + documento', nc: 'Ausência de ponto de ancoragem na cobertura', d: 'seg', ref: 'NR-35' },
      ]},
      { id: 'pA-fac', nome: 'Fachadas', itens: [
        { id: 'pA-fachada', o: 'Fachada: fissuras, destacamento de revestimento, juntas de movimentação, pintura, eflorescência', c: 'Visual; percussão onde alcançável', nc: 'Revestimento de fachada com som cavo / fissura', ref: 'ABNT NBR 13755:2017' },
        { id: 'pA-peitoril', o: 'Pingadeiras e peitoris (caimento para fora, vedação)', c: 'Visual', nc: 'Peitoril sem caimento / sem pingadeira' },
        { id: 'pA-selante', o: 'Selante entre esquadria e fachada', c: 'Visual', nc: 'Falha de vedação em esquadria externa' },
        { id: 'pA-estrut', o: 'Estrutura aparente (fissuras, armadura exposta, deformação visível)', c: 'Visual. Só constatação: a avaliação estrutural está fora do recebimento.', nc: 'Indício de manifestação na estrutura (recomenda-se avaliação específica)', d: 'seg' },
      ]},
    ]},
  { id: 'B', nome: 'Área externa', sigla: 'EXT', info: 'O que fica no terreno, fora da edificação: muros, portões, calçadas, pisos externos, drenagem, jardim, irrigação, iluminação externa, vagas descobertas, abrigos de lixo e de medidores.',
    normas: ['ABNT NBR 9050:2020 – Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos;', 'ABNT NBR 16537:2024 – Acessibilidade – Sinalização tátil no piso;'],
    grupos: [
      { id: 'pB-lim', nome: 'Limites e acessos', itens: [
        { id: 'pB-muros', o: 'Muros (fissuras, prumo, pintura)', c: 'Visual', nc: 'Muro fissurado', antes: { o: 'Muros e gradis (fissuras, prumo, pintura, fixação)', nc: 'Muro fissurado / gradil com fixação deficiente' } },
        { id: 'pB-gradis', o: 'Gradis (fixação, pintura, corrosão)', c: 'Visual', nc: 'Gradil com fixação deficiente', l2: true },
        { id: 'pB-portoes', o: 'Portões social e de garagem: abertura, motor, trava, controle', c: 'Acionar todos', nc: 'Portão com mau funcionamento', d: 'uso' },
        { id: 'pB-calcada', o: 'Calçadas e passeio (desníveis, trincas, caimento, rampa e piso tátil)', c: 'Visual + nível', nc: 'Calçada com desnível / sem caimento' },
      ]},
      { id: 'pB-ext', nome: 'Pisos, drenagem e jardim', itens: [
        { id: 'pB-pisos', o: 'Pisos externos e drenagem (empoçamento, grelhas, canaletas)', c: 'Lançar água', nc: 'Empoçamento em piso externo' },
        { id: 'pB-gramado', o: 'Gramado e paisagismo (cobertura, falhas, solo exposto, espécies do memorial)', c: 'Visual', nc: 'Gramado com falhas de cobertura' },
        { id: 'pB-irrig', o: 'Irrigação (aspersores funcionando, setores)', c: 'Acionar', nc: 'Irrigação sem funcionamento' },
        { id: 'pB-ilum', o: 'Iluminação externa (postes, balizadores, fotocélula)', c: 'Acionar', nc: 'Iluminação externa sem funcionamento' },
        { id: 'pB-caixas', o: 'Caixas de passagem e inspeção (tampas, nível, identificação)', c: 'Visual', nc: 'Tampa de caixa danificada / fora de nível' },
      ]},
      { id: 'pB-apoio', nome: 'Vagas e abrigos', itens: [
        { id: 'pB-vagas', o: 'Vagas de garagem (quantidade, numeração, demarcação, dimensões, manobra)', c: 'Visual + trena', nc: 'Vaga com dimensão ou demarcação divergente', medida: 'm', mlabel: 'Dimensão da vaga', instr: 'trena laser Bosch GLM 50-27 C' },
        { id: 'pB-lixo', o: 'Abrigo de resíduos (revestimento lavável, ralo, ponto de água)', c: 'Visual', nc: 'Abrigo de resíduos sem ralo / ponto de água' },
        { id: 'pB-medid', o: 'Abrigos de medidores (gás, água, energia): ventilação, porta, identificação', c: 'Visual', nc: 'Abrigo de medidor sem ventilação', d: 'seg' },
      ]},
    ]},
  { id: 'C', nome: 'Água, esgoto e drenagem', sigla: 'HID', info: 'Reservatórios, barrilete, bombas, pressurizador, caixas de gordura e de inspeção, fossa/ETE, reuso de água, drenagem pluvial e hidrômetros. Os pontos de dentro dos ambientes ficam no roteiro da unidade.',
    normas: ['ABNT NBR 5626:2020 – Sistemas prediais de água fria e água quente;', 'ABNT NBR 8160:1999 – Sistemas prediais de esgoto sanitário;', 'ABNT NBR 10844:1989 – Instalações prediais de águas pluviais;'],
    grupos: [
      { id: 'pC-agua', nome: 'Água', itens: [
        { id: 'pC-reserv', o: 'Reservatório: tampa vedada, limpeza, extravasor, boia, acesso', c: 'Visual (abrir a tampa, se seguro)', nc: 'Reservatório sem tampa vedante / com resíduos', ref: 'ABNT NBR 5626' },
        { id: 'pC-barril', o: 'Barrilete e registros (identificação, vazamentos)', c: 'Visual', nc: 'Registro do barrilete sem identificação' },
        { id: 'pC-bombas', o: 'Bombas de recalque (funcionamento, revezamento, automático de boia)', c: 'Acionar', nc: 'Bomba de recalque com mau funcionamento', d: 'uso' },
        { id: 'pC-press', o: 'Pressurizador (funcionamento, ruído)', c: 'Acionar', nc: 'Pressurizador com ruído / sem funcionamento' },
        { id: 'pC-reuso', o: 'Reuso de água ou aproveitamento de chuva (identificação "água não potável", filtro, bomba)', c: 'Visual + acionar', nc: 'Tubulação de reuso sem identificação', d: 'seg' },
        { id: 'pC-hidrom', o: 'Hidrômetros individuais (instalados, leitura)', c: 'Visual', nc: 'Hidrômetro individual não instalado' },
      ]},
      { id: 'pC-esg', nome: 'Esgoto e drenagem', itens: [
        { id: 'pC-gordura', o: 'Caixa de gordura (tampa, limpeza, resíduos de obra)', c: 'Abrir e olhar', nc: 'Caixa de gordura com resíduos de obra', ref: 'ABNT NBR 8160' },
        { id: 'pC-inspec', o: 'Caixas de inspeção de esgoto (escoamento, resíduos)', c: 'Abrir; lançar água', nc: 'Caixa de inspeção obstruída' },
        { id: 'pC-fossa', o: 'Fossa e filtro (quando houver)', c: 'Visual + documento', nc: 'Fossa ou filtro sem identificação ou sem acesso', antes: { o: 'Fossa, filtro ou ETE (quando houver)', nc: 'Sistema de tratamento sem identificação / sem acesso' } },
        { id: 'pC-ete', o: 'Estação de tratamento de esgoto (ETE, quando houver)', c: 'Visual + documento', nc: 'ETE sem identificação ou sem acesso', l2: true },
        { id: 'pC-pluvial', o: 'Drenagem pluvial (ralos, grelhas, saída para a sarjeta)', c: 'Lançar água', nc: 'Drenagem pluvial obstruída', ref: 'ABNT NBR 10844' },
      ]},
    ]},
  { id: 'D', nome: 'Áreas comuns e sistemas prediais', sigla: 'SIST', info: 'Partes de uso coletivo do edifício (halls, escadas, garagem, acessibilidade) e sistemas que atendem o prédio todo: elevadores, gerador, quadros gerais, SPDA, iluminação de emergência, interfonia. Halls e salões também podem ser lançados como ambientes, com o roteiro da unidade.',
    normas: ['ABNT NBR 9050:2020 – Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos;', 'ABNT NBR 5419:2026 – Proteção contra descargas atmosféricas;', 'ABNT NBR 16858 – Elevadores (série);', 'ABNT NBR 14718:2019 – Esquadrias – Guarda-corpos para edificação;', 'ABNT NBR 5674:2024 – Manutenção de edificações;'],
    grupos: [
      { id: 'pD-circ', nome: 'Circulações e escadas', itens: [
        { id: 'pD-escadas', o: 'Escadas: degraus (piso, espelho, uniformidade), corrimão nos dois lados, guarda-corpo, antiderrapante', c: 'Trena + visual', nc: 'Degraus com dimensões irregulares / corrimão ausente', d: 'seg', ref: 'ABNT NBR 9050:2020 e Instrução Técnica nº 11 do CBPMESP (saídas de emergência)' },
        { id: 'pD-pcf', o: 'Portas corta-fogo: fechamento automático, barra antipânico, selo, sinalização', c: 'Abrir e soltar', nc: 'Porta corta-fogo não fecha sozinha', d: 'seg' },
        { id: 'pD-acess', o: 'Acessibilidade das áreas comuns (rampas, vagas PcD, banheiro acessível, rota acessível)', c: 'Trena + inclinômetro', nc: 'Rota acessível com desnível / sem piso tátil', ref: 'ABNT NBR 9050:2020 (rampas até 8,33%) e NBR 16537', medida: '%', mlabel: 'Inclinação medida', instr: 'inclinômetro digital Huepar DL141' },
        { id: 'pD-juntas', o: 'Juntas de dilatação (vedação, cobrejunta)', c: 'Visual', nc: 'Junta de dilatação sem vedação' },
      ]},
      { id: 'pD-elev', nome: 'Elevadores', itens: [
        { id: 'pD-elev-nivel', o: 'Elevadores: nivelamento na parada, portas e sensores, botoeiras, interfone, iluminação, ventilação, placa de capacidade', c: 'Andar em todos e testar o interfone', nc: 'Elevador com desnível na parada', d: 'seg', medida: 'mm', mlabel: 'Desnível na parada' },
        { id: 'pD-elev-cm', o: 'Casa de máquinas: acesso, iluminação, ventilação, extintor, limpeza, porta com tranca, sinalização', c: 'Visual', nc: 'Casa de máquinas com acesso / ventilação deficiente' },
        { id: 'pD-elev-poco', o: 'Poço do elevador (limpeza, umidade, escada de acesso)', c: 'Visual, com a conservadora', nc: 'Poço do elevador com infiltração / resíduos' },
      ]},
      { id: 'pD-pred', nome: 'Sistemas prediais', itens: [
        { id: 'pD-gerador', o: 'Gerador (partida, abastecimento, transferência automática)', c: 'Acompanhar o teste com o responsável', nc: 'Gerador sem teste de partida' },
        { id: 'pD-qgbt', o: 'Subestação, salas de medidores e QGBT (acesso, identificação, sinalização)', c: 'Visual, sem abrir painéis energizados', nc: 'Quadro geral sem identificação de circuitos', d: 'seg' },
        { id: 'pD-spda', o: 'SPDA (para-raios): captores, descidas, caixas de inspeção', c: 'Visual + laudo de medição', nc: 'SPDA sem laudo de medição apresentado (recomenda-se o ensaio)', ref: 'ABNT NBR 5419:2026' },
        { id: 'pD-emerg', o: 'Iluminação de emergência (acende ao cortar a energia, autonomia)', c: 'Desligar o circuito', nc: 'Luminária de emergência sem funcionamento', d: 'seg' },
        { id: 'pD-interf', o: 'Interfonia, portaria, CFTV, controle de acesso', c: 'Acionar', nc: 'Interfone sem comunicação com a portaria' },
        { id: 'pD-antena', o: 'Antena coletiva e infraestrutura de telecomunicações', c: 'Visual', nc: 'Ponto de TV sem sinal' },
      ]},
      { id: 'pD-gar', nome: 'Garagem', itens: [
        { id: 'pD-garagem', o: 'Garagem: sinalização, ventilação, ralos, faixas, rampas (inclinação), pé-direito livre, proteção de pilares', c: 'Visual + trena / inclinômetro', nc: 'Rampa de garagem com inclinação acima do projeto', medida: '%', mlabel: 'Inclinação da rampa', instr: 'inclinômetro digital Huepar DL141' },
        { id: 'pD-recarga', o: 'Carregadores de veículo elétrico / infraestrutura prevista', c: 'Visual', nc: 'Infraestrutura de recarga não executada' },
      ]},
    ]},
  { id: 'E', nome: 'Segurança contra incêndio', sigla: 'INC', info: 'Hidrantes, bomba de incêndio, extintores, sprinklers, alarme, sinalização e rotas de fuga, portas corta-fogo, escada pressurizada e AVCB. Ensaios de vazão e pressão são especializados: aqui, funcionamento aparente e documentos.',
    normas: ['Decreto Estadual SP nº 69.118/2024 e Instruções Técnicas do Corpo de Bombeiros (CBPMESP);', 'ABNT NBR 13714 – Sistemas de hidrantes e de mangotinhos;', 'ABNT NBR 10898 – Sistema de iluminação de emergência;', 'ABNT NBR 12693 – Sistemas de proteção por extintores de incêndio;'],
    grupos: [
      { id: 'pE-comb', nome: 'Combate', itens: [
        { id: 'pE-hidr', o: 'Hidrantes: abrigo, mangueiras, esguicho, chave, registro de recalque no passeio', c: 'Visual (o ensaio de vazão e pressão é especializado)', nc: 'Abrigo de hidrante incompleto', d: 'seg', ref: 'ABNT NBR 13714' },
        { id: 'pE-bomba', o: 'Bomba de incêndio (partida automática, painel, sinalização)', c: 'Acompanhar o teste com o responsável', nc: 'Bomba de incêndio sem teste', d: 'seg' },
        { id: 'pE-extint', o: 'Extintores (tipo, quantidade, validade, sinalização, altura)', c: 'Visual', nc: 'Extintor vencido / sem sinalização', d: 'seg', ref: 'ABNT NBR 12693' },
        { id: 'pE-sprink', o: 'Chuveiros automáticos (bicos, válvula de governo, manômetros)', c: 'Visual', nc: 'Válvula de governo sem identificação' },
      ]},
      { id: 'pE-alerta', nome: 'Detecção, sinalização e saídas', itens: [
        { id: 'pE-alarme', o: 'Detecção e alarme (acionadores, central sem falha)', c: 'Visual + painel', nc: 'Central de alarme indicando falha', d: 'seg' },
        { id: 'pE-rotas', o: 'Sinalização e rotas de fuga (placas fotoluminescentes, desobstrução)', c: 'Visual', nc: 'Sinalização de rota de fuga ausente', d: 'seg' },
        { id: 'pE-press', o: 'Escada pressurizada e dutos de ventilação', c: 'Acompanhar o funcionamento', nc: 'Pressurização da escada sem funcionamento', d: 'seg' },
        { id: 'pE-avcb', o: 'AVCB ou CLCB do Corpo de Bombeiros (vigente)', c: 'Documento', nc: 'AVCB não apresentado' },
      ]},
    ]},
  { id: 'F', nome: 'Alto padrão', sigla: 'A.P.', comp: true, info: 'Complemento com itens típicos de imóveis de alto padrão: banheira/hidro, piso aquecido, automação, recirculação de água quente, ar central, lareira, energia solar, elevador privativo, pedras naturais e marcenaria.',
    normas: [],
    grupos: [
      { id: 'pF-equip', nome: 'Equipamentos e automação', itens: [
        { id: 'pF-hidro', o: 'Hidromassagem: enchimento, escoamento, jatos, motor, acesso de manutenção, aterramento e DR', c: 'Encher, acionar e esvaziar', nc: 'Hidromassagem sem acesso para manutenção ou sem funcionamento', d: 'seg', antes: { o: 'Banheira / hidromassagem: enchimento, escoamento, jatos, motor, acesso de manutenção, aterramento e DR', nc: 'Hidromassagem sem acesso para manutenção / sem funcionamento' } },
        { id: 'pF-banheira', o: 'Banheira (sem hidromassagem): enchimento, escoamento, vedação', c: 'Encher e esvaziar', nc: 'Banheira com vazamento ou escoamento deficiente', l2: true },
        { id: 'pF-pisoaq', o: 'Aquecimento de piso: aquece por zona, termostato, sem pontos frios', c: 'Ligar e conferir com o termômetro infravermelho após o tempo indicado', nc: 'Zona do piso aquecido sem aquecimento' },
        { id: 'pF-autom', o: 'Automação: cenas de iluminação, cortinas e persianas motorizadas, ar, som, central', c: 'Testar cada cena e equipamento; conferir com o memorial', nc: 'Cena de automação sem funcionamento' },
        { id: 'pF-aquec', o: 'Aquecimento de água: temperatura nos pontos, recirculação, tempo de chegada', c: 'Abrir os pontos de água quente', nc: 'Água quente demora a chegar (sem recirculação)' },
        { id: 'pF-clima', o: 'Climatização central / VRF / dutos (todas as evaporadoras, drenos, ruído, controle)', c: 'Ligar todas', nc: 'Evaporadora sem funcionamento / dreno vazando' },
        { id: 'pF-lareira', o: 'Lareira a lenha (tiragem, chaminé, proteção)', c: 'Visual; acionar se possível', nc: 'Lareira sem proteção ou sem tiragem', d: 'seg', antes: { o: 'Lareira (tiragem, chaminé, proteção) ou lareira a gás/etanol', nc: 'Lareira sem proteção / sem tiragem' } },
        { id: 'pF-lareirag', o: 'Lareira a gás ou etanol (acionamento, ventilação, proteção)', c: 'Visual; acionar se possível', nc: 'Lareira a gás ou etanol sem funcionamento ou sem ventilação', d: 'seg', l2: true },
        { id: 'pF-home', o: 'Adega climatizada, home theater e som ambiente', c: 'Acionar', nc: 'Equipamento previsto sem funcionamento' },
        { id: 'pF-elevpriv', o: 'Elevador privativo', c: 'Testar', nc: 'Elevador privativo com mau funcionamento', d: 'seg', antes: { o: 'Elevador privativo / plataforma', nc: 'Elevador privativo com mau funcionamento' } },
        { id: 'pF-platafor', o: 'Plataforma elevatória', c: 'Testar', nc: 'Plataforma elevatória com mau funcionamento', d: 'seg', l2: true },
        { id: 'pF-solar', o: 'Energia solar fotovoltaica (inversor ligado, monitoramento)', c: 'Visual + aplicativo do inversor', nc: 'Inversor fotovoltaico sem funcionamento' },
        { id: 'pF-segur', o: 'Segurança: CFTV, alarme, cerca elétrica, sensores', c: 'Acionar', nc: 'Sensor de alarme sem funcionamento' },
      ]},
      { id: 'pF-acab', nome: 'Acabamentos nobres', itens: [
        { id: 'pF-pedras', o: 'Pedras naturais (manchas, emendas, tonalidade)', c: 'Visual com luz rasante', nc: 'Pedra natural com emenda aparente ou mancha', antes: { o: 'Pedras naturais (manchas, emendas, tonalidade) e madeiras (frestas, empenos)', nc: 'Pedra natural com emenda aparente / mancha' } },
        { id: 'pF-madeiras', o: 'Madeiras (frestas, empenos, acabamento)', c: 'Visual com luz rasante', nc: 'Madeira com fresta ou empeno', l2: true },
        { id: 'pF-marcen', o: 'Marcenaria entregue pela construtora (portas, corrediças, dobradiças, alinhamento)', c: 'Abrir e fechar', nc: 'Marcenaria com porta desalinhada' },
        { id: 'pF-vidros', o: 'Vidros especiais (temperados/laminados com marcação, guarda-corpo de vidro)', c: 'Visual: procurar a marcação', nc: 'Vidro de guarda-corpo sem identificação de laminado', d: 'seg', ref: 'ABNT NBR 14718:2019' },
      ]},
    ]},
  { id: 'G', nome: 'Galpão / comercial', sigla: 'GALP', info: 'Piso industrial, cobertura e estrutura metálicas, docas e portões industriais, pé-direito livre, pátio de manobra e mezaninos.',
    normas: [],
    grupos: [
      { id: 'pG-galpao', nome: 'Galpão', itens: [
        { id: 'pG-piso', o: 'Piso industrial (fissuras, juntas seladas, planeza, desgaste, demarcação)', c: 'Visual + régua', nc: 'Junta de piso industrial sem selante' },
        { id: 'pG-cob', o: 'Cobertura metálica e telhas termoacústicas (fixação, vedação dos parafusos, lanternins, translúcidas)', c: `Visual de ponto seguro. ${NR35}`, nc: 'Infiltração pela cobertura metálica' },
        { id: 'pG-estrut', o: 'Estrutura metálica (pintura, corrosão, ligações aparentes)', c: 'Visual', nc: 'Corrosão em elemento metálico' },
        { id: 'pG-docas', o: 'Portões industriais e docas (motor, niveladora, batentes)', c: 'Acionar', nc: 'Portão de doca sem funcionamento', d: 'uso' },
        { id: 'pG-pedir', o: 'Pé-direito livre e vãos (conforme o projeto ou contrato)', c: 'Trena laser', nc: 'Pé-direito livre inferior ao contratado', medida: 'm', mlabel: 'Pé-direito livre medido', instr: 'trena laser Bosch GLM 50-27 C' },
        { id: 'pG-ilum', o: 'Iluminação industrial (acionamento por setor)', c: 'Acionar', nc: 'Setor de iluminação sem funcionamento' },
        { id: 'pG-patio', o: 'Pátio de manobra (pavimento, drenagem, demarcação)', c: 'Visual', nc: 'Pavimento do pátio com afundamento' },
        { id: 'pG-mezan', o: 'Mezaninos (guarda-corpo, placa de capacidade de carga)', c: 'Visual + placa', nc: 'Mezanino sem placa de carga', d: 'seg' },
      ]},
    ]},
  { id: 'H', nome: 'Lazer', sigla: 'LAZER', info: 'Piscina e casa de máquinas, sauna, churrasqueira, área gourmet, salão de festas, academia, playground, quadra, spa. Salões e áreas gourmet também podem ser lançados como ambientes, com o roteiro da unidade.',
    normas: ['ABNT NBR 10339:2018 – Piscina – Projeto, execução e manutenção;', 'ABNT NBR 16071 – Playgrounds;'],
    grupos: [
      { id: 'pH-pisc', nome: 'Piscina', itens: [
        { id: 'pH-ralo', o: 'Ralo de fundo com tampa antiaprisionamento e dispositivos de retorno', c: 'Visual', nc: 'Ralo de fundo sem proteção antiaprisionamento', d: 'seg', ref: 'ABNT NBR 10339:2018, 5.4.4.10' },
        { id: 'pH-revest', o: 'Revestimento (peças soltas, rejunte), borda e prainha antiderrapante, nível da água, skimmer, iluminação, escada', c: 'Visual + acionar', nc: 'Revestimento da piscina com peças soltas' },
        { id: 'pH-cmaq', o: 'Casa de máquinas da piscina (filtro, bomba, quadro, registros identificados, ventilação)', c: 'Acionar', nc: 'Casa de máquinas da piscina sem identificação' },
        { id: 'pH-aquec', o: 'Aquecimento da piscina (trocador, solar, bomba de calor)', c: 'Acionar', nc: 'Aquecimento da piscina sem funcionamento' },
        { id: 'pH-cerca', o: 'Cercamento da piscina e sinalização de profundidade', c: 'Visual', nc: 'Piscina sem sinalização de profundidade', d: 'seg' },
      ]},
      { id: 'pH-lazer', nome: 'Demais áreas de lazer', itens: [
        { id: 'pH-sauna', o: 'Sauna: gerador de vapor ou forno, porta com visor, banco, iluminação, termostato, ralo', c: 'Ligar', nc: 'Sauna sem funcionamento / porta sem visor' },
        { id: 'pH-churr', o: 'Churrasqueira: tiragem da chaminé, refratários, coifa, bancada, pontos de água e gás', c: 'Visual; acender se possível', nc: 'Churrasqueira com tiragem deficiente', antes: { o: 'Churrasqueira / forno: tiragem da chaminé, refratários, coifa, bancada, pontos de água e gás', nc: 'Churrasqueira com tiragem deficiente' } },
        { id: 'pH-forno', o: 'Forno (de pizza ou a lenha): tiragem, refratários, porta', c: 'Visual; acender se possível', nc: 'Forno com tiragem deficiente', l2: true },
        { id: 'pH-equip', o: 'Salão de festas, brinquedoteca, academia, coworking: equipamentos do memorial', c: 'Conferir com o memorial', nc: 'Equipamento previsto não entregue' },
        { id: 'pH-play', o: 'Playground (fixação dos brinquedos, piso amortecedor, cantos vivos)', c: 'Visual + empurrar', nc: 'Brinquedo com fixação deficiente', d: 'seg', ref: 'ABNT NBR 16071' },
        { id: 'pH-quadra', o: 'Quadra (piso, alambrado, iluminação, demarcação, traves)', c: 'Visual', nc: 'Alambrado com fixação deficiente' },
        { id: 'pH-spa', o: 'Spa (funcionamento, acesso ao motor)', c: 'Acionar', nc: 'Spa sem funcionamento', antes: { o: 'Spa / ofurô / hidro coletiva (funcionamento, acesso ao motor)', nc: 'Ofurô sem funcionamento' } },
        { id: 'pH-hidro', o: 'Hidro coletiva (funcionamento, acesso ao motor)', c: 'Acionar', nc: 'Hidro coletiva sem funcionamento', l2: true },
        { id: 'pH-ofuro', o: 'Ofurô (funcionamento, acesso ao motor)', c: 'Acionar', nc: 'Ofurô sem funcionamento', l2: true },
        { id: 'pH-pet', o: 'Pet place', c: 'Visual', nc: 'Pet place previsto não entregue ou danificado', antes: { o: 'Pet place, horta e bicicletário', nc: 'Item previsto não entregue' } },
        { id: 'pH-horta', o: 'Horta', c: 'Visual', nc: 'Horta prevista não entregue ou danificada', l2: true },
        { id: 'pH-bici', o: 'Bicicletário (fixação dos suportes, acesso)', c: 'Visual', nc: 'Bicicletário previsto não entregue ou danificado', l2: true },
      ]},
    ]},
  { id: 'I', nome: 'Documentação do edifício', sigla: 'DOC', soDocs: true, info: 'Documentos que a construtora deve entregar: Habite-se, AVCB, manual (NBR 14037), garantias (NBR 17170), projetos as built, laudos e ARTs. Entram no item 6 do laudo, marcados como recebidos ou não.',
    normas: ['ABNT NBR 14037:2024 – Manual de uso, operação e manutenção das edificações;', 'ABNT NBR 17170:2022 – Edificações – Garantias;'],
    docs: [
      { k: 'habitese', t: 'Habite-se', g: 'ms', obs: 'Regularidade da edificação' },
      { k: 'avcbI', t: 'AVCB / CLCB vigente', g: 'ms', frase: 'o AVCB', obs: 'Corpo de Bombeiros' },
      { k: 'alvaras', t: 'Alvarás', g: 'mp', obs: 'Prefeitura' },
      { k: 'manualI', t: 'Manual de uso, operação e manutenção (NBR 14037)', g: 'ms', obs: 'Uso, manutenção e garantias' },
      { k: 'garantias', t: 'Termo de garantia (NBR 17170)', g: 'ms', obs: 'Prazos de garantia' },
      { k: 'asbuilt', t: 'Projetos as built de todas as disciplinas', g: 'mp', frase: 'os projetos as built', obs: 'Consulta e manutenção' },
      { k: 'laudosI', t: 'Laudos e ensaios (SPDA, incêndio, gás, potabilidade, limpeza dos reservatórios)', g: 'mp', frase: 'os laudos e ensaios', obs: 'Sistemas que exigem medição' },
      { k: 'equipI', t: 'Notas e garantias dos equipamentos e contrato da conservadora do elevador', g: 'fp', frase: 'as notas e garantias dos equipamentos', obs: 'Elevadores, bombas, gerador, portões' },
      { k: 'artsI', t: 'Relação de ARTs/RRTs de projeto e execução', g: 'fs', frase: 'a relação de ARTs/RRTs', obs: 'Responsabilidade técnica' },
      { k: 'chaves', t: 'Lista de entrega de chaves, controles e senhas', g: 'fs', obs: 'Entrega ao condomínio' },
      { k: 'manutPrev', t: 'Programa de manutenção preventiva inicial (NBR 5674)', g: 'ms', obs: 'Plano de manutenção' },
    ],
    grupos: [] },
  { id: 'U', nome: 'Unidade acessível', sigla: 'ACESS.', comp: true, info: 'Complemento que aplica a NBR 9050 dentro da unidade (vãos, alturas, banheiro), quando ela for acessível ou adaptável por exigência legal ou de contrato.',
    normas: ['ABNT NBR 9050:2020 – Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos;'],
    grupos: [
      { id: 'pU-circ', nome: 'Acessos e circulação', itens: [
        { id: 'pU-portas', o: 'Vão livre das portas (mínimo 0,80 m) e maçanetas tipo alavanca', c: 'Trena laser entre batentes com a porta aberta a 90°', nc: 'Porta com vão livre inferior ao mínimo para acessibilidade', ref: 'Vão livre mínimo de 0,80 m (ABNT NBR 9050:2020)', medida: 'm', mlabel: 'Vão livre medido', instr: 'trena laser Bosch GLM 50-27 C' },
        { id: 'pU-circula', o: 'Largura de circulação interna (mínimo 0,90 m) e área de giro de 1,50 m', c: 'Trena laser', nc: 'Circulação com largura inferior ao mínimo para acessibilidade', ref: 'Largura mínima de 0,90 m; giro de 360° com diâmetro de 1,50 m (ABNT NBR 9050:2020)', medida: 'm', mlabel: 'Largura medida', instr: 'trena laser Bosch GLM 50-27 C' },
        { id: 'pU-desnivel', o: 'Desníveis e soleiras (até 5 mm sem tratamento; até 20 mm com chanfro)', c: 'Paquímetro / régua', nc: 'Desnível de piso acima do admitido para rota acessível', ref: 'ABNT NBR 9050:2020: desnível até 5 mm sem tratamento; de 5 mm a 20 mm em chanfro 1:2', medida: 'mm', mlabel: 'Desnível medido' },
        { id: 'pU-comandos', o: 'Altura de interruptores (0,60 m a 1,00 m) e tomadas (0,40 m a 1,00 m)', c: 'Trena', nc: 'Comando elétrico fora da faixa de alcance acessível', ref: 'Interruptores entre 0,60 m e 1,00 m; tomadas entre 0,40 m e 1,00 m do piso (ABNT NBR 9050:2020)', medida: 'm', mlabel: 'Altura medida' },
      ]},
      { id: 'pU-wc', nome: 'Sanitário acessível', itens: [
        { id: 'pU-barras', o: 'Barras de apoio (posição, fixação, altura de 0,75 m)', c: 'Trena + teste de firmeza', nc: 'Barra de apoio ausente / com fixação deficiente', d: 'seg', ref: 'ABNT NBR 9050:2020' },
        { id: 'pU-bacia', o: 'Bacia sanitária (altura de 0,43 m a 0,45 m, sem assento) e área de transferência', c: 'Trena', nc: 'Bacia sanitária com altura fora do padrão acessível', ref: 'ABNT NBR 9050:2020', medida: 'm', mlabel: 'Altura da bacia' },
        { id: 'pU-lavat', o: 'Lavatório (superfície entre 0,78 m e 0,80 m; altura livre inferior de 0,73 m)', c: 'Trena', nc: 'Lavatório com altura fora do padrão acessível', ref: 'ABNT NBR 9050:2020', medida: 'm', mlabel: 'Altura medida' },
        { id: 'pU-box', o: 'Box do chuveiro (dimensões, banco articulado, barras, desnível)', c: 'Trena + visual', nc: 'Box sem banco articulado / barras de apoio', d: 'seg', ref: 'ABNT NBR 9050:2020' },
      ]},
    ]},
];

// Pacotes ligados por padrão para cada tipo de imóvel (o usuário liga ou desliga qualquer um)
export const PACOTES_PADRAO = {
  apartamento: [], comercial: [], casa: ['A', 'B', 'C'], casacond: ['A', 'B', 'C'],
  galpao: ['A', 'B', 'C', 'G', 'E'], edificio: ['A', 'B', 'C', 'D', 'E', 'H', 'I'],
};
export const pacote = id => PACOTES.find(p => p.id === id);
