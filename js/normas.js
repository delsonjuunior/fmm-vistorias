// Títulos das normas citadas nos laudos de inspeção predial e de investigação.
// O ano só aparece quando a edição faz parte do acervo da empresa ou foi conferida (13749 e 14718); as demais saem sem o ano, para conferência do responsável técnico.
const NBR = {
  5410: ['2004', 'Instalações elétricas de baixa tensão'], 5419: ['', 'Proteção contra descargas atmosféricas'], 5626: ['2020', 'Sistemas prediais de água fria e água quente'],
  5674: ['2024', 'Manutenção de edificações: requisitos para o sistema de gestão de manutenção'], 6118: ['2023', 'Projeto de estruturas de concreto'], 6120: ['', 'Ações para o cálculo de estruturas de edificações'],
  6122: ['', 'Projeto e execução de fundações'], 6484: ['', 'Sondagem de simples reconhecimento do solo com SPT'], 7190: ['', 'Projeto de estruturas de madeira'], 7199: ['', 'Aplicações de vidros na construção civil: requisitos'],
  7200: ['1998', 'Execução de revestimento de paredes e tetos de argamassas inorgânicas'], 7584: ['', 'Concreto endurecido: avaliação da dureza superficial pelo esclerômetro de reflexão'], 7680: ['', 'Extração e ensaio de testemunhos de concreto'],
  8160: ['1999', 'Sistemas prediais de esgoto sanitário'], 8545: ['1984', 'Execução de alvenaria sem função estrutural de tijolos e blocos cerâmicos'], 8800: ['', 'Projeto de estruturas de aço e de estruturas mistas'], 8802: ['', 'Ensaio de ultrassom no concreto'],
  9050: ['2020', 'Acessibilidade a edificações, mobiliário, espaços e equipamentos urbanos'], 9077: ['', 'Projeto de saídas de emergência'], 9574: ['2008', 'Execução de impermeabilização'], 9575: ['2010', 'Impermeabilização: seleção e projeto'],
  9952: ['', 'Manta asfáltica para impermeabilização'], 10339: ['2018', 'Piscina: projeto, execução e manutenção'], 10821: ['', 'Esquadrias para edificações'], 10844: ['1989', 'Instalações prediais de águas pluviais'],
  12779: ['', 'Mangueira de incêndio: inspeção, manutenção e cuidados'], 13103: ['', 'Instalação de aparelhos a gás'], 13245: ['2011', 'Execução de pinturas em edificações não industriais: preparação de superfície'], 13714: ['', 'Sistemas de hidrantes e de mangotinhos para combate a incêndio'],
  13749: ['2013', 'Revestimento de paredes e tetos de argamassas inorgânicas: especificação'], 13752: ['2024', 'Perícias de engenharia na construção civil'], 13753: ['1996', 'Revestimento de piso com placas cerâmicas e argamassa colante'],
  13754: ['1996', 'Revestimento de paredes internas com placas cerâmicas e argamassa colante'], 13755: ['2017', 'Revestimentos cerâmicos de fachadas e paredes externas com argamassa colante'], 14037: ['2024', 'Manuais de uso, operação e manutenção das edificações'],
  14518: ['', 'Sistemas de ventilação para cozinhas profissionais'], 14718: ['2019', 'Guarda-corpos para edificação'], 14880: ['', 'Escada de segurança: controle de fumaça por pressurização'], 14931: ['2023', 'Execução de estruturas de concreto armado, protendido e com fibras'],
  15526: ['', 'Redes de distribuição interna para gases combustíveis'], 15572: ['', 'Termografia de equipamentos elétricos e mecânicos'], 15575: ['2021 e emendas', 'Edificações habitacionais: desempenho'], 15696: ['', 'Fôrmas e escoramentos para estruturas de concreto'],
  15749: ['', 'Medição de resistência de aterramento'], 15846: ['', 'Revestimento de fachadas com placas de rocha fixadas por insertos metálicos'], 16071: ['', 'Playgrounds'], 16083: ['', 'Manutenção de elevadores, escadas rolantes e esteiras rolantes'],
  16246: ['', 'Florestas urbanas: manejo de árvores'], 16280: ['2024', 'Reforma em edificações: sistema de gestão de reformas'], 16325: ['', 'Proteção contra quedas de altura: dispositivos de ancoragem'], 16401: ['', 'Instalações de ar-condicionado'],
  16537: ['', 'Sinalização tátil no piso'], 16655: ['', 'Instalação de ar-condicionado residencial, split e compacto'], 16747: ['2020', 'Inspeção predial: diretrizes, conceitos, terminologia e procedimento'], 16820: ['', 'Sistemas de sinalização de emergência'],
  16858: ['', 'Elevadores: requisitos de segurança'], 16868: ['', 'Alvenaria estrutural'], 16969: ['', 'Termografia infravermelha: princípios gerais'], 17019: ['', 'Alimentação de veículos elétricos em instalações de baixa tensão'], 17170: ['2022', 'Edificações: garantias'],
  17240: ['', 'Sistemas de detecção e alarme de incêndio'], 17262: ['', 'Inspeção, teste e manutenção de sistemas hidráulicos de proteção contra incêndio'],
  8528: ['', 'Grupos geradores acionados por motores de combustão interna'], 8995: ['', 'Iluminação de ambientes de trabalho: interior'], 9607: ['', 'Prova de carga em estruturas de concreto'], 10897: ['', 'Sistemas de proteção contra incêndio por chuveiros automáticos'],
  10898: ['', 'Sistema de iluminação de emergência'], 11682: ['', 'Estabilidade de encostas'], 11742: ['', 'Porta resistente ao fogo para saída de emergência'], 12170: ['', 'Materiais de impermeabilização: potabilidade da água após o contato'],
  12693: ['', 'Sistemas de proteção por extintores de incêndio'], 12962: ['', 'Extintores de incêndio: inspeção e manutenção'], 13523: ['', 'Central de gás liquefeito de petróleo (GLP)'], 13528: ['', 'Revestimentos de argamassa: resistência de aderência à tração'],
  13971: ['', 'Refrigeração, ar-condicionado, ventilação e aquecimento: manutenção programada'], 14081: ['', 'Argamassa colante industrializada para placas cerâmicas'], 14697: ['', 'Vidro laminado'], 14698: ['', 'Vidro temperado'], 14715: ['', 'Chapas de gesso para drywall'],
  14992: ['', 'Argamassa para rejuntamento de placas cerâmicas'], 15079: ['', 'Tintas látex para edificações não industriais: requisitos de desempenho'], 15220: ['', 'Desempenho térmico de edificações'], 15953: ['', 'Pavimento intertravado com componentes de concreto: execução e manutenção'],
  16143: ['', 'Preservação de madeiras: sistema de categorias de uso'],
};
const OUTRAS = [[/^NR 10\b/, 'NR 10 – Segurança em instalações e serviços em eletricidade'], [/^NR 35\b/, 'NR 35 – Trabalho em altura'], [/^Lei 13\.589\/2018/, 'Lei 13.589/2018 – Manutenção de sistemas de climatização (PMOC)'],
  [/^Lei 14\.327\/2022/, 'Lei 14.327/2022 – Segurança em piscinas'], [/^Lei 13\.146\/2015/, 'Lei 13.146/2015 – Inclusão da pessoa com deficiência'], [/^Lei Estadual SP 12\.684/, 'Lei Estadual SP 12.684/2007 – Proibição de produtos com amianto'],
  [/^Portaria GM\/MS 888/, 'Portaria GM/MS 888/2021 – Potabilidade da água para consumo humano'], [/^Resolução CNEN 04/, 'Resolução CNEN 04/1989 – Para-raios radioativos'],
  [/^ASTM C1152/, 'ASTM C1152 – Cloretos solúveis em ácido na argamassa e no concreto'], [/^ASTM C876/, 'ASTM C876 – Potencial de corrosão da armadura no concreto'], [/^EN 14630/, 'EN 14630 – Profundidade de carbonatação pelo método da fenolftaleína'],
  [/^ISO 11600/, 'ISO 11600 – Selantes para juntas: classificação e requisitos'], [/^ISO 12944/, 'ISO 12944 – Proteção de estruturas de aço por pintura'], [/^NR 15/, 'NR 15, Anexo 12 – Poeiras minerais (amianto)'], [/^NR 33\b/, 'NR 33 – Trabalhos em espaços confinados'],
  [/^IT 09/, 'IT 09 do CBPMESP – Compartimentação horizontal e vertical'], [/^IT 11/, 'IT 11 do CBPMESP – Saídas de emergência'], [/^IT 18/, 'IT 18 e IT 20 do CBPMESP – Iluminação e sinalização de emergência'], [/^IT 21/, 'IT 21 do CBPMESP – Extintores de incêndio'], [/^IT 22/, 'IT 22 do CBPMESP – Hidrantes e mangotinhos'],
  [/^Decreto Estadual SP 69\.118/, 'Decreto Estadual SP 69.118/2024 – Regulamento de segurança contra incêndio, com as Instruções Técnicas do CBPMESP'], [/^RDC Anvisa 622/, 'RDC Anvisa 622/2022 – Empresas de controle de vetores e pragas urbanas'], [/^Resolução CONAMA 348/, 'Resolução CONAMA 348/2004 – Resíduos com amianto']];

// textos: citações como "ABNT NBR 6118 (Tabela 13.4); ABNT NBR 5674". Devolve a lista sem repetição: as fixas primeiro, depois as demais em ordem.
export function listaNormas(fixas, textos) {
  const nbr = new Map(), out = new Map(), ini = [], um = (t, l) => {
    t = String(t || '').trim().replace(/\.$/, ''); if (!t || /^[a-zà-ú]/.test(t)) return;   // "manual do fabricante", "lei municipal": não são norma
    if (!/\d/.test(t)) return;   // "código sanitário municipal": sem número, fica só na ficha
    const m = t.match(/NBR (ISO(?:\/CIE|\/IEC)? )?(\d+)(-\d+)?/);
    if (m) { const k = m[2]; if (nbr.has(k)) return; const d = NBR[k], s = d ? `ABNT NBR ${m[1] || ''}${k}${d[0] ? `:${d[0]}` : ''} – ${d[1]}` : `ABNT ${m[0]}`; nbr.set(k, s); if (l) l.push(s); return; }
    const o = OUTRAS.find(x => x[0].test(t))?.[1] || t; if (!out.has(o.toLowerCase())) { out.set(o.toLowerCase(), o); if (l) l.push(o); }
  };
  fixas.forEach(t => um(t, ini)); const jaN = new Set(ini);
  textos.flatMap(t => String(t || '').split(';')).forEach(t => um(t));
  return [...ini, ...[...nbr.entries()].filter(([, s]) => !jaN.has(s)).sort((a, b) => a[0] - b[0]).map(x => x[1]), ...[...out.values()].filter(s => !jaN.has(s)).sort((a, b) => a.localeCompare(b, 'pt-BR'))];
}
