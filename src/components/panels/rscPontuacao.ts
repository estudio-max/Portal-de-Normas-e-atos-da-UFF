// Simulação de pontuação do RSC-PCCTAE — lógica pura (sem React, sem rede).
//
// Fonte: INSTRUÇÃO NORMATIVA GAR/RET/UFF nº 129, de 24/07/2026 (BS nº 66/2026,
// Seção III): art. 14 §1º (escolaridade de cada nível), art. 15 §1º (pontuação
// mínima, critérios distintos e exigência específica) e Anexos I a VI (itens,
// unidades e pontos). Os números abaixo foram transcritos do texto da IN, e
// `tools/teste_rsc_pontuacao.ts` confere uma amostra deles.
//
// O QUE ESTE MÓDULO É: uma calculadora sobre o que a PESSOA confirma. Não decide
// nada — quem pontua é a CRSC-UFF (art. 15 §8º e art. 20 §3º: atender aos
// requisitos "não assegura, por si só, a concessão"; art. 20 §2º: não se pontua
// o desempenho ordinário do cargo; art. 15 §6º: cada atividade conta uma vez).
// O selo (`rscRequisitos.ts`) continua sem pontuar; só o simulador soma.
import type { DossieAto, DossieFuncao } from '../../dataSource';
import { requisitosDoAto, requisitosDaFuncao, type Requisito } from './rscRequisitos';

// Chave de exibição do simulador, no mesmo espírito de `SELO_RSC_ATIVO`: a
// decisão de mostrar um número ao servidor é da gestão da PROGEPE, não do código.
// O simulador só aparece com as DUAS chaves ligadas (o selo e esta); desligar
// esta esconde a caixa inteira sem tocar no selo, no PDF nem no classificador.
export const SIMULADOR_RSC_ATIVO = true;

export type Nivel = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

export interface AnexoItem {
  req: Requisito;
  item: number;
  texto: string;
  unidade: string;
  pontos: number;
  /** Só no Anexo V: pontos de quem exerce como substituto. */
  pontosSubstituto?: number;
}

const ANO = 'Por ano ou fração acima de 6 meses';
const ANO6 = 'Por ano ou fração acima de seis meses';
const mk = (req: Requisito) => (item: number, texto: string, unidade: string, pontos: number): AnexoItem =>
  ({ req, item, texto, unidade, pontos });
const I = mk('I'), II = mk('II'), III = mk('III'), IV = mk('IV'), VI = mk('VI');
const V = (item: number, texto: string, pontos: number, pontosSubstituto: number): AnexoItem =>
  ({ req: 'V', item, texto, unidade: ANO, pontos, pontosSubstituto });

export const ANEXO_ITENS: AnexoItem[] = [
  // ── Anexo I — participação em GT, comissões, comitês, núcleos… ─────────────
  I(1, 'Exercício do mandato como membro de conselhos superiores e conselhos de unidades e órgãos colegiados da Instituição Federal de Ensino', ANO, 3),
  I(2, 'Coordenação ou presidência de núcleos, representações, grupos de trabalho ou similares, comissões ou comitês previstos no âmbito da administração pública, regularmente instituídos, ou reconhecidos pelo órgão ou pela entidade', 'Por designação', 4.5),
  I(3, 'Participação como membro de núcleos, representações, grupos de trabalho ou similares, comissões ou comitês previstos no âmbito da administração pública, regularmente instituídos', 'Por designação', 3),
  I(4, 'Participação como defensor dativo ou como membro de equipe designada em processos de apuração de materialidade e responsabilidade, como sindicância, processo administrativo disciplinar e tomada de contas especial', 'Por designação', 3),
  I(5, 'Atuação em atividades de organização, fiscalização, execução de exame de seleção, vestibular ou concursos', 'Por designação', 4.5),
  I(6, 'Atuação em atividades de elaboração, revisão e/ou correção de provas de exame de seleção, vestibular ou concursos', 'Por designação', 3),
  I(7, 'Exercício de mandato em entidade sindical da categoria', ANO, 1.5),
  I(8, 'Participação como membro em programas ou projetos de políticas públicas externas à Instituição Federal de Ensino, desde que comprovada a obtenção de resultados institucionais relevantes', 'Por designação', 3),
  I(9, 'Representação legal da Instituição Federal de Ensino junto a órgãos e entidades do Poder Público ou responsabilidade técnica junto a órgãos de fiscalização, controle e regulação', 'Por designação', 7.5),
  I(10, 'Atuação técnica externa, formalmente autorizada ou reconhecida pela Instituição Federal de Ensino de lotação, em órgãos estatais ou paraestatais, escolas de governo, agências reguladoras ou organismos internacionais, com contribuição ou repercussão institucional', 'Por produto', 4.5),

  // ── Anexo II — projetos institucionais, gestão, apoio ao ensino… ───────────
  II(1, 'Coordenação de projetos institucionais (ensino, pesquisa, extensão, gestão e inovação)', 'Por projeto', 7.5),
  II(2, 'Participação em atividades técnicas ou especializadas em projetos, incluindo a elaboração de projetos pedagógicos, programas ou ações institucionais (ensino, pesquisa, extensão, gestão e inovação)', 'Por projeto', 4.5),
  II(3, 'Participação em comissão/conselho editorial de livros, revistas, publicações científicas ou outras publicações acadêmicas', 'Por mandato', 7.5),
  II(4, 'Participação em atividade de cooperação técnica interinstitucional em projetos institucionais', 'Por projeto', 3),
  II(5, 'Participação em atividades de orientação, tutoria, preceptoria ou supervisão', 'Por designação', 3),
  II(6, 'Participação em atividades de produção/reformulação de material acessível, técnico de referência (manuais, roteiros técnicos)', 'Por produto', 3),
  II(7, 'Participação em atividade de avaliação de trabalho ou atuação como jurado em eventos acadêmicos, científicos, culturais, esportivos e técnicos', 'Por evento', 3),
  II(8, 'Participação em atividade institucional de produção audiovisual, artística, exposição, podcast ou outras formas de apresentação', 'Por projeto', 3),
  II(9, 'Participação em programas de formação continuada e/ou ações de desenvolvimento de competências, desde que não utilizada para fins de aceleração da promoção na carreira (carga horária mínima de dez horas)', 'Por capacitação', 1),
  II(10, 'Desempenho de atividade técnica especializada, formalmente reconhecida pela Instituição Federal de Ensino, com demonstração de domínio técnico diferenciado e contribuição institucional relevante na área de atuação', ANO, 1),
  II(11, 'Participação em capacitação, fórum, oficina, workshop e congresso, com carga horária mínima de dez horas, vinculada aos interesses da Instituição Federal de Ensino', 'Por evento', 1),

  // ── Anexo III — premiação ──────────────────────────────────────────────────
  III(1, 'Recebimento de premiação de âmbito internacional por projeto implementado na administração pública', 'Por prêmio', 20),
  III(2, 'Recebimento de premiação de âmbito nacional por projeto implementado na administração pública', 'Por prêmio', 15),
  III(3, 'Recebimento de premiação de âmbito local ou institucional, formalmente instituído, por projeto implementado na administração pública', 'Por prêmio', 7.5),

  // ── Anexo IV — responsabilidades técnico-administrativas ───────────────────
  IV(1, 'Atuação tecnicamente qualificada na operação, na implantação, no suporte ou no apoio a desenvolvimento, parametrização ou aperfeiçoamento de sistemas estruturantes da administração pública', 'Por sistema', 4.5),
  IV(2, 'Elaboração de projeto básico ou de termo de referência, ou participação como membro da equipe de planejamento da contratação', 'Por designação', 3),
  IV(3, 'Exercício de atividades de gestão ou fiscalização de contratos de aquisição, serviços, convênios e acordos ou instrumentos correlatos', 'Por designação', 4.5),
  IV(4, 'Exercício de atividades relacionadas a licitação e a respectivas excepcionalidades', ANO6, 3),
  IV(5, 'Participação em atividades de apoio técnico especializado em políticas, programas e ações de promoção na área de saúde humana, animal e ambiente, de acessibilidade ou diversidade, de interesse institucional', ANO6, 3),
  IV(6, 'Atuação tecnicamente qualificada em ambientes ou processos que demandem condições especiais de segurança, cuidado ou conformidade com requisitos legais e regulatórios, desde que não receba adicional de periculosidade ou insalubridade em razão das mesmas condições', ANO6, 3),
  IV(7, 'Atuação em sistemas e/ou processos de trabalho institucionais em ensino, pesquisa, extensão, gestão e inovação, desde que não constitua atividade habitual do cargo', 'Por designação', 3),
  IV(8, 'Atuação como responsável por setor ou por unidade, formalmente designado, desde que a designação não gere pagamento de remuneração', ANO6, 4.5),

  // ── Anexo V — CD/FG (titular e substituto) ─────────────────────────────────
  V(1, 'Exercício de Cargo de Direção (CD-02) ou equivalente', 9, 4.5),
  V(2, 'Exercício de Cargo de Direção (CD-03 e 04) ou equivalente', 7.5, 3),
  V(3, 'Exercício de Função Gratificada (FG-01 e 02) ou equivalente', 4.5, 1.5),
  V(4, 'Exercício de Função Gratificada (a partir da FG-03) ou equivalente', 3, 1),

  // ── Anexo VI — produção, prospecção e difusão de conhecimento ──────────────
  VI(1, 'Carta patente relacionada aos interesses institucionais', 'Por patente', 30),
  VI(2, 'Participação relevante no desenvolvimento de protótipos, depósitos e/ou registros de propriedade intelectual ou privilégio de invenção relacionada aos interesses institucionais', 'Por projeto', 25),
  VI(3, 'Participação em transferência de tecnologia, licenciamento ou exploração de ativo tecnológico, como autor ou inventor relacionada aos interesses institucionais', 'Por produto', 20),
  VI(4, 'Conclusão de curso de educação formal superior ao exigido para o ingresso no cargo de que é titular e que não seja utilizado para percepção de Incentivo à Qualificação - IQ', 'Por curso', 15),
  VI(5, 'Participação relevante na implantação ou desenvolvimento de produto, projeto, processo, técnica ou tecnologia de interesse institucional', 'Por produto', 15),
  VI(6, 'Atuação em atividade de liderança ou vice-liderança de grupo de pesquisa ou extensão registrado em órgão ou sistema oficial de reconhecimento institucional', 'Por grupo de pesquisa', 7.5),
  VI(7, 'Participação como membro em grupo de pesquisa devidamente registrado em órgão ou sistema oficial de reconhecimento institucional', 'Por projeto', 3),
  VI(8, 'Aprovação de projeto para a captação de recursos para a Instituição Federal de Ensino', 'Por projeto', 7.5),
  VI(9, 'Publicação ou organização de livro relacionado aos interesses institucionais (com ISBN e Conselho Editorial)', 'Por produto', 20),
  VI(10, 'Autoria ou coautoria de capítulo de livro, de artigo publicado em revista especializada, jornal científico ou periódico, relacionado aos interesses institucionais', 'Por publicação', 7.5),
  VI(11, 'Apresentação de trabalho de interesse institucional em congresso, seminário ou outros eventos', 'Por produto', 4.5),
  VI(12, 'Produção de material técnico, científico, metodológico ou administrativo estruturado que visa à difusão do conhecimento', 'Por produto', 4.5),
  VI(13, 'Avaliação do projeto de ensino e/ou pesquisa e/ou extensão e/ou inovação', 'Por projeto', 4.5),
  VI(14, 'Participação em atividade de difusão ou apoio à formação institucional (expositor, facilitador, colaborador)', 'Por evento', 3),
  VI(15, 'Atuação formalmente autorizada como instrutor, tutor, palestrante, autor de conteúdo técnico ou orientador em ação formativa estruturada de interesse institucional, prevista em plano ou programa de desenvolvimento de pessoas', 'Por curso', 4.5),
  VI(16, 'Atuação na coordenação de congresso, simpósio ou seminário de interesse institucional', 'Por evento', 3.5),
  VI(17, 'Exercício de atividade de coorientação de trabalho de conclusão de curso em diferentes modalidades de ensino', 'Por evento', 4.5),
  VI(18, 'Autoria de obra artística ou cultural registrada com contribuição ou repercussão institucional comprovada', 'Por produto', 3),
  VI(19, 'Atuação institucional no enfrentamento de situações de surto, epidemia e pandemia', 'Por produto', 3),
];

export const REQUISITOS_ORDEM: Requisito[] = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export const getItem = (req: Requisito, item: number): AnexoItem | undefined =>
  ANEXO_ITENS.find(x => x.req === req && x.item === item);

export interface NivelInfo {
  nivel: Nivel;
  pontos: number;            // pontuação mínima (art. 15 §1º)
  criterios: number;         // critérios específicos distintos (art. 15 §1º)
  /** Exigência específica: ao menos um critério de um destes requisitos. null = não se aplica. */
  exigencia: Requisito[] | null;
  escolaridade: string;      // "destinado a servidor…" (art. 14 §1º)
}

export const NIVEIS: NivelInfo[] = [
  { nivel: 'I', pontos: 10, criterios: 0, exigencia: null, escolaridade: 'sem ensino fundamental completo' },
  { nivel: 'II', pontos: 15, criterios: 2, exigencia: null, escolaridade: 'com certificado de conclusão do ensino fundamental' },
  { nivel: 'III', pontos: 25, criterios: 2, exigencia: null, escolaridade: 'com certificado ou diploma de conclusão do ensino médio ou de técnico de nível médio' },
  { nivel: 'IV', pontos: 30, criterios: 3, exigencia: ['II', 'IV', 'V', 'VI'], escolaridade: 'com diploma de graduação no ensino superior' },
  { nivel: 'V', pontos: 52, criterios: 5, exigencia: ['IV', 'V', 'VI'], escolaridade: 'com certificado de pós-graduação lato sensu' },
  { nivel: 'VI', pontos: 75, criterios: 7, exigencia: ['VI'], escolaridade: 'com diploma de mestrado' },
];

export const getNivel = (n: Nivel): NivelInfo => NIVEIS.find(x => x.nivel === n)!;

export interface LinhaSim {
  id: string;
  origem: 'boletim' | 'manual';
  req: Requisito;
  item: number;
  quantidade: number;        // designações, anos, produtos… conforme a unidade do item
  substituto: boolean;       // só vale no Anexo V
  descricao: string;
  atoLabel?: string;
  link?: string | null;
  incluido: boolean;
  /** Só nas linhas do Boletim: como o ato foi achado. Pela matrícula entra
   *  marcado; só pelo nome entra desmarcado (assinatura ou homônimo). */
  fonte?: 'matricula' | 'nome';
}

/** 1 casa decimal, vírgula (pt-BR); inteiro sai sem casa. */
export const fmt = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',');

export function pontosDaLinha(l: LinhaSim): number {
  const it = getItem(l.req, l.item);
  if (!it) return 0;
  const p = l.substituto && it.pontosSubstituto != null ? it.pontosSubstituto : it.pontos;
  return p * Math.max(0, l.quantidade || 0);
}

/**
 * Item MENOR plausível do Anexo para um ato que o portal detectou. A duração e o
 * nível da função não estão no Boletim, então o padrão é o menor valor; só o
 * código explícito de CD/FG no texto escolhe o item do Anexo V.
 */
export function itemPadrao(req: Requisito, texto: string): { item: number; substituto: boolean } {
  const t = texto || '';
  if (req === 'I') return { item: 3, substituto: false };
  if (req === 'IV') return { item: 2, substituto: false };
  if (req !== 'V') return { item: 1, substituto: false };
  const substituto = /substitut/i.test(t);
  const cd = /\bCD\s*-?\s*0?([1-4])\b/i.exec(t);
  if (cd) return { item: Number(cd[1]) <= 2 ? 1 : 2, substituto };
  const fg = /\bFG\s*-?\s*0?(\d{1,2})\b/i.exec(t);
  if (fg) return { item: Number(fg[1]) <= 2 ? 3 : 4, substituto };
  return { item: 4, substituto };
}

const rotuloAto = (a: DossieAto) =>
  `${a.tipo} ${a.numero}/${a.ano}${a.sigla ? ' ' + a.sigla : ''}`.trim();

/**
 * Linhas iniciais a partir do que o Boletim mostrou. Uma linha = um item
 * (art. 15 §6º): ato com mais de um requisito usa só o primeiro, e o mesmo ato
 * não entra duas vezes (uma designação já vista em `funcoes` não volta em `atos`).
 * Atos achados só pelo nome entram DESMARCADOS — o nome pode estar no ato por
 * assinatura ou ser de um homônimo — e nenhum entra se o nome divergir da matrícula.
 */
export function linhasDoBoletim(
  funcoes: DossieFuncao[], atos: DossieAto[],
  porNome: { atos: DossieAto[] } | null, divergente: boolean,
): LinhaSim[] {
  const out: LinhaSim[] = [];
  const vistos = new Set<string>();
  funcoes.forEach((f, i) => {
    const req = requisitosDaFuncao(f)[0];
    if (!req) return;
    vistos.add(f.atoId);
    const { item, substituto } = itemPadrao(req, `${f.cargo} ${f.unidade}`);
    out.push({
      id: `f${i}`, origem: 'boletim', fonte: 'matricula', req, item, quantidade: 1, substituto,
      descricao: `${f.cargo}${f.unidade ? ' — ' + f.unidade : ''}`, atoLabel: f.atoLabel,
      link: f.linkBoletim, incluido: true,
    });
  });
  const doAto = (a: DossieAto, incluido: boolean, id: string) => {
    if (vistos.has(a.id)) return;
    const req = requisitosDoAto(a)[0];
    if (!req) return;
    vistos.add(a.id);
    const { item, substituto } = itemPadrao(req, a.ementa);
    out.push({
      id, origem: 'boletim', fonte: incluido ? 'matricula' : 'nome', req, item, quantidade: 1, substituto,
      descricao: a.ementa, atoLabel: rotuloAto(a), link: a.linkBoletim, incluido,
    });
  };
  atos.forEach((a, i) => doAto(a, true, `a${i}`));
  if (!divergente) (porNome?.atos ?? []).forEach((a, i) => doAto(a, false, `n${i}`));
  return out;
}

export interface StatusNivel {
  nivel: Nivel;
  atingido: boolean;
  faltaPontos: number;
  faltaCriterios: number;
  exigenciaOk: boolean;
}

export interface Avaliacao {
  total: number;
  criterios: number;              // pares (Anexo, item) distintos, incluídos e com quantidade > 0
  alvo: StatusNivel;
  niveis: StatusNivel[];
  excedente: number;              // art. 15 §3º: saldo acima do mínimo, se o nível foi atingido
  diagnostico: string;
  sugestoes: string[];
}

const nomeItem = (it: AnexoItem) =>
  `Anexo ${it.req}, item ${it.item} (${it.texto.length > 80 ? it.texto.slice(0, 77) + '…' : it.texto}) — ${fmt(it.pontos)} pt, ${it.unidade.toLowerCase()}`;

function statusNivel(n: NivelInfo, total: number, criterios: number, reqs: Set<Requisito>): StatusNivel {
  const exigenciaOk = !n.exigencia || n.exigencia.some(r => reqs.has(r));
  const faltaPontos = Math.max(0, n.pontos - total);
  const faltaCriterios = Math.max(0, n.criterios - criterios);
  return { nivel: n.nivel, exigenciaOk, faltaPontos, faltaCriterios,
    atingido: !faltaPontos && !faltaCriterios && exigenciaOk };
}

// Itens que um técnico-administrativo costuma ter, do mais ao menos frequente —
// ordem de curadoria, não da IN. É o que as sugestões oferecem primeiro.
export const SUGERIVEIS = [
  'I:3', 'I:2', 'IV:3', 'IV:2', 'IV:7', 'II:2', 'II:5', 'II:7', 'II:9', 'II:11',
  'VI:14', 'VI:15', 'VI:12', 'VI:11', 'VI:13', 'II:1', 'VI:10', 'VI:7', 'VI:8',
];

const plural = (n: number) => `${n} ${n === 1 ? 'critério distinto' : 'critérios distintos'}`;

export function avaliar(linhas: LinhaSim[], nivelAlvo: Nivel): Avaliacao {
  const validas = linhas.filter(l => l.incluido && l.quantidade > 0 && getItem(l.req, l.item));
  const total = validas.reduce((s, l) => s + pontosDaLinha(l), 0);
  const usados = new Set(validas.map(l => `${l.req}:${l.item}`));
  const reqs = new Set(validas.map(l => l.req));
  const criterios = usados.size;
  const niveis = NIVEIS.map(n => statusNivel(n, total, criterios, reqs));
  const info = getNivel(nivelAlvo);
  const alvo = niveis.find(s => s.nivel === nivelAlvo)!;
  const excedente = alvo.atingido ? total - info.pontos : 0;

  const livres = ANEXO_ITENS.filter(it => !usados.has(`${it.req}:${it.item}`));
  // Sugestão vem dos itens COMUNS na trajetória de um TAE, na ordem da lista
  // `SUGERIVEIS`; só depois os demais, por pontos. Ordenar só por pontos sugeria
  // carta patente, protótipo e prêmio internacional a todo mundo — "se você
  // tiver" algo que quase ninguém tem não é diagnóstico, é ruído.
  const rank = (it: AnexoItem) => {
    const i = SUGERIVEIS.indexOf(`${it.req}:${it.item}`);
    return i < 0 ? SUGERIVEIS.length : i;
  };
  const maior = (xs: AnexoItem[]) =>
    [...xs].sort((a, b) => rank(a) - rank(b) || b.pontos - a.pontos || a.req.localeCompare(b.req) || a.item - b.item);
  const sugestoes: string[] = [];
  const jaSugeridos = new Set<AnexoItem>();

  if (!alvo.exigenciaOk && info.exigencia) {
    const exemplos = info.exigencia
      .map(r => maior(livres.filter(it => it.req === r))[0]).filter(Boolean) as AnexoItem[];
    exemplos.forEach(e => jaSugeridos.add(e));
    sugestoes.push(
      `Falta a exigência específica do nível ${nivelAlvo}: ao menos um critério dos Requisitos ${info.exigencia.join(', ')}. ` +
      `Se você tiver, por exemplo: ${exemplos.map(nomeItem).join('; ')}.`);
  }
  if (alvo.faltaCriterios > 0) {
    const exemplos = maior(livres.filter(it => !jaSugeridos.has(it))).slice(0, 3);
    sugestoes.push(
      `Faltam ${plural(alvo.faltaCriterios)}. ` +
      `Se você tiver, itens comuns que ainda não estão na simulação: ${exemplos.map(nomeItem).join('; ')}.`);
  } else if (alvo.faltaPontos > 0) {
    // Só pontos: itens comuns que cobrem a diferença sozinhos; senão, comuns para somar.
    const comuns = maior(livres).filter(it => rank(it) < SUGERIVEIS.length);
    const cobrem = comuns.filter(it => it.pontos >= alvo.faltaPontos);
    const exemplos = (cobrem.length ? cobrem : comuns).slice(0, 2);
    sugestoes.push(
      `Faltam ${fmt(alvo.faltaPontos)} pontos. Se você tiver, ` +
      (cobrem.length ? 'um destes itens cobre a diferença' : 'combinar itens como estes ajuda') +
      `: ${exemplos.map(nomeItem).join('; ')}.`);
  }

  let diagnostico: string;
  if (alvo.atingido) {
    diagnostico = `Na simulação, os mínimos do nível ${nivelAlvo} estão atingidos — isso não garante a concessão.`;
  } else {
    const partes: string[] = [];
    if (alvo.faltaPontos > 0) partes.push(`${fmt(alvo.faltaPontos)} pontos`);
    if (alvo.faltaCriterios > 0) partes.push(plural(alvo.faltaCriterios));
    if (!alvo.exigenciaOk && info.exigencia) partes.push(`um critério dos Requisitos ${info.exigencia.join(', ')} (exigência específica)`);
    diagnostico = `Para o nível ${nivelAlvo}, faltam ${partes.join(' e ')}, segundo o que está marcado na simulação.`;
  }
  return { total, criterios, alvo, niveis, excedente, diagnostico, sugestoes };
}
