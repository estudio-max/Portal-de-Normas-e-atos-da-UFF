// Regressão da simulação de pontuação do RSC-PCCTAE (IN GAR/RET/UFF nº 129/2026).
//
// Confere (1) o catálogo dos Anexos contra o texto da IN, (2) os limiares do
// art. 15 §1º, (3) a contagem de critérios distintos e da exigência específica
// e (4) o item padrão das linhas vindas do Boletim.
//
// Rodar:  npx tsx tools/teste_rsc_pontuacao.ts
import {
  ANEXO_ITENS, NIVEIS, avaliar, getItem, itemPadrao, linhasDoBoletim, pontosDaLinha, fmt, type LinhaSim,
} from '../src/components/panels/rscPontuacao';

let ok = 0, mau = 0;
const t = (cond: boolean, msg: string) => { cond ? ok++ : (mau++, console.log(`FALHA: ${msg}`)); };

const lin = (req: LinhaSim['req'], item: number, extra: Partial<LinhaSim> = {}): LinhaSim => ({
  id: `${req}${item}${Math.random()}`, origem: 'manual', req, item, quantidade: 1, substituto: false,
  descricao: '', incluido: true, ...extra,
});

// ── catálogo × IN (spot-check) ───────────────────────────────────────────────
const pts = (r: LinhaSim['req'], i: number) => getItem(r, i)?.pontos;
t(pts('I', 2) === 4.5, 'Anexo I item 2 = 4,5');
t(pts('I', 3) === 3, 'Anexo I item 3 = 3');
t(pts('I', 7) === 1.5, 'Anexo I item 7 = 1,5');
t(pts('I', 9) === 7.5, 'Anexo I item 9 = 7,5');
t(pts('II', 9) === 1, 'Anexo II item 9 = 1');
t(pts('III', 1) === 20 && pts('III', 3) === 7.5, 'Anexo III: 20 / 7,5');
t(pts('IV', 2) === 3 && pts('IV', 8) === 4.5, 'Anexo IV: item 2 = 3, item 8 = 4,5');
t(pts('VI', 1) === 30 && pts('VI', 16) === 3.5, 'Anexo VI: item 1 = 30, item 16 = 3,5');
const v = (i: number) => [getItem('V', i)?.pontos, getItem('V', i)?.pontosSubstituto];
t(JSON.stringify([v(1), v(2), v(3), v(4)]) === JSON.stringify([[9, 4.5], [7.5, 3], [4.5, 1.5], [3, 1]]),
  'Anexo V titular/substituto: 9/4,5; 7,5/3; 4,5/1,5; 3/1');
t(ANEXO_ITENS.filter(x => x.req !== 'V').every(x => x.pontosSubstituto === undefined), 'só o Anexo V tem substituto');
const cont = (r: string) => ANEXO_ITENS.filter(x => x.req === r).length;
t([cont('I'), cont('II'), cont('III'), cont('IV'), cont('V'), cont('VI')].join() === '10,11,3,8,4,19',
  'quantidade de itens por Anexo: 10,11,3,8,4,19');
t(new Set(ANEXO_ITENS.map(x => `${x.req}:${x.item}`)).size === ANEXO_ITENS.length, 'sem (Anexo,item) repetido');

// ── limiares (art. 15 §1º) ───────────────────────────────────────────────────
const lim = NIVEIS.map(n => `${n.nivel}=${n.pontos}/${n.criterios}`).join(' ');
t(lim === 'I=10/0 II=15/2 III=25/2 IV=30/3 V=52/5 VI=75/7', `limiares: ${lim}`);
t(JSON.stringify(NIVEIS.map(n => n.exigencia)) ===
  JSON.stringify([null, null, null, ['II', 'IV', 'V', 'VI'], ['IV', 'V', 'VI'], ['VI']]), 'exigências específicas');

// ── avaliação ────────────────────────────────────────────────────────────────
// 30 pts e 3 critérios, todos do Req. I: pontos e critérios bastam, a exigência não.
const soI = [lin('I', 2, { quantidade: 2 }), lin('I', 5, { quantidade: 2 }), lin('I', 9, { quantidade: 2 })]; // 9+9+15 = 33
let a = avaliar(soI, 'IV');
t(a.total === 33 && a.criterios === 3, `soI: total=${a.total} criterios=${a.criterios}`);
t(!a.alvo.exigenciaOk && !a.alvo.atingido, 'IV só com Req. I NÃO atende (exigência específica)');
t(a.sugestoes.some(s => s.includes('exigência específica') && s.includes('Requisitos II, IV, V, VI')),
  'sugestão aponta a exigência que falta');
t(a.diagnostico.includes('exigência específica'), 'diagnóstico cita a exigência');
const comV = [lin('I', 2, { quantidade: 2 }), lin('I', 5, { quantidade: 2 }), lin('V', 4, { quantidade: 4 })]; // 9+9+12 = 30
a = avaliar(comV, 'IV');
t(a.alvo.exigenciaOk, 'com item do Req. V a exigência é atendida');
t(a.total === 30 && a.criterios === 3 && a.alvo.atingido, `IV com Req. V atinge: total=${a.total}`);
t(a.excedente === 0, 'sem excedente quando bate no mínimo');
a = avaliar([...comV, lin('I', 3, { quantidade: 2 })], 'IV');
t(a.excedente === 6, `excedente art. 15 §3º = 6 (obtido ${a.excedente})`);
t(a.diagnostico.includes('não garante a concessão'), 'diagnóstico de nível atingido ressalva a concessão');

// critério distinto = par (Anexo, item)
a = avaliar([lin('I', 3), lin('I', 3, { quantidade: 5 })], 'II');
t(a.criterios === 1 && a.total === 18, `2 linhas do mesmo item contam 1 critério (criterios=${a.criterios}, total=${a.total})`);
a = avaliar([lin('I', 3), lin('II', 3)], 'II');
t(a.criterios === 2, 'mesmo número de item em Anexos diferentes são critérios distintos');

// não incluída / quantidade 0
a = avaliar([lin('I', 3), lin('I', 2, { incluido: false })], 'II');
t(a.criterios === 1 && a.total === 3, 'linha não incluída não conta');
a = avaliar([lin('I', 3), lin('I', 2, { quantidade: 0 })], 'II');
t(a.criterios === 1 && a.total === 3, 'quantidade 0 não conta como critério');

// substituto do Anexo V
t(pontosDaLinha(lin('V', 2, { substituto: true, quantidade: 2 })) === 6, 'Anexo V substituto: 3 × 2');
t(pontosDaLinha(lin('V', 2, { quantidade: 2 })) === 15, 'Anexo V titular: 7,5 × 2');

// status dos 6 níveis
a = avaliar([lin('I', 2, { quantidade: 3 })], 'I'); // 13,5
t(a.niveis.map(n => n.atingido).join() === 'true,false,false,false,false,false',
  `níveis com 13,5 pts/1 critério: ${a.niveis.map(n => n.atingido)}`);
t(a.niveis[0].atingido && a.alvo.nivel === 'I' && fmt(a.excedente) === '3,5', 'nível I: excedente 3,5');

// sugestões: critérios, e só pontos
a = avaliar([lin('V', 1, { quantidade: 3 })], 'IV'); // 27 pts, 1 critério
t(a.sugestoes.some(s => s.includes('critérios distintos') && s.includes('Se você tiver')), 'sugere itens quando faltam critérios');
a = avaliar([lin('V', 1, { quantidade: 2 }), lin('I', 3), lin('I', 2), lin('IV', 2)], 'IV'); // 18+3+4,5+3=28,5; 4 critérios
t(a.alvo.faltaPontos === 1.5 && a.alvo.faltaCriterios === 0 && a.alvo.exigenciaOk, 'só faltam pontos');
t(a.sugestoes.length === 1 && a.sugestoes[0].includes('Faltam 1,5 pontos') && a.sugestoes[0].includes('Se você tiver'),
  `sugestão de pontos: ${a.sugestoes[0]}`);
// sugestão oferece o que um TAE costuma ter, não patente/protótipo/prêmio internacional
{
  const s = avaliar([lin('V', 4, { quantidade: 2 })], 'IV').sugestoes.join(' ');
  t(!/Carta patente|protótipos|internacional/.test(s) && s.includes('Anexo I, item 3'),
    `sugestões priorizam itens comuns: ${s.slice(0, 160)}`);
}
t(!a.sugestoes.join(' ').match(/eleg[ií]vel/i) && !a.diagnostico.match(/eleg[ií]vel/i), 'sem a palavra "elegível"');

// fmt
t(fmt(4.5) === '4,5' && fmt(30) === '30' && fmt(1.26) === '1,3', 'fmt usa vírgula e 1 casa');
t(fmt(7.5) === '7,5', 'fmt 7,5');

// ── itemPadrao ───────────────────────────────────────────────────────────────
const ip = (r: LinhaSim['req'], s: string) => itemPadrao(r, s);
t(ip('I', 'qualquer').item === 3, 'Req. I -> item 3');
t(ip('IV', 'qualquer').item === 2, 'Req. IV -> item 2');
t(ip('V', 'Coordenador de Curso - Código FG-1').item === 3, 'FG-1 -> Anexo V item 3');
t(ip('V', 'Chefe, FG-01').item === 3 && ip('V', 'FG 2').item === 3, 'FG-01 / FG 2 -> item 3');
t(ip('V', 'Chefe, FG-03').item === 4 && ip('V', 'FG-5').item === 4, 'FG-03+ -> item 4');
t(ip('V', 'Diretor - CD-3').item === 2 && ip('V', 'CD 04').item === 2, 'CD-3 / CD 04 -> item 2');
t(ip('V', 'Pró-Reitor CD-02').item === 1 && ip('V', 'CD-2').item === 1, 'CD-02 / CD-2 -> item 1');
t(ip('V', 'Coordenador de Curso').item === 4, 'sem código -> item 4');
t(ip('V', 'Coordenador substituto FG-1').substituto === true && ip('V', 'Chefe').substituto === false, '"substituto" marca substituto');

// ── linhasDoBoletim ──────────────────────────────────────────────────────────
const ato = (id: string, ementa: string): never => ({
  id, tipo: 'Portaria', numero: '1', ano: 2026, sigla: 'X', dataAto: null, ementa, status: 'vigente',
  secao: 'III', pagina: '1', bsNumero: 1, bsAno: 2026, linkBoletim: null,
}) as never;
const eI = 'Designa os servidores para compor o Comitê Gestor responsável pela organização da Agenda Acadêmica UFF/SNCT 2026.';
const fn = (acao: string, cargo: string): never => ({
  acao, cargo, unidade: 'Setor', prazoMeses: null, dataInicio: null, inicioOrigem: null,
  atoId: 'F' + cargo, atoLabel: 'Portaria 9/2026', sigla: 'X', dataAto: null, status: 'vigente', linkBoletim: null,
}) as never;
let ls = linhasDoBoletim([fn('designar', 'Coordenador FG-1'), fn('dispensar', 'Chefe FG-1')],
  [ato('1', eI)], { atos: [ato('2', eI)] }, false);
t(ls.length === 3, `dispensa não gera linha; nome entra: ${ls.length}`);
t(ls[0].req === 'V' && ls[0].item === 3 && ls[0].incluido, 'função vira linha V incluída');
t(ls[1].req === 'I' && ls[1].incluido && ls[2].req === 'I' && !ls[2].incluido, 'ato por matrícula incluído; por nome desmarcado');
t(ls[0].fonte === 'matricula' && ls[1].fonte === 'matricula' && ls[2].fonte === 'nome',
  `etiqueta de origem: ${ls.map(l => l.fonte).join(',')}`);
ls = linhasDoBoletim([], [ato('1', eI)], { atos: [ato('2', eI)] }, true);
t(ls.length === 1, 'nome divergente: atos por nome não viram linha');
ls = linhasDoBoletim([], [ato('1', eI), ato('1', eI)], null, false);
t(ls.length === 1, 'o mesmo ato não vira duas linhas (art. 15 §6º)');

console.log(`\n${ok} ok, ${mau} falha(s)`);
process.exit(mau ? 1 : 0);
