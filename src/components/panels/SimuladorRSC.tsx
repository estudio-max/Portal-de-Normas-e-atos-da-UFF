import React, { useMemo, useRef, useState } from 'react';
import { ExternalLink, Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { DossieAto, DossieFuncao } from '../../dataSource';
import { REQUISITOS, type Requisito } from './rscRequisitos';
import {
  ANEXO_ITENS, NIVEIS, REQUISITOS_ORDEM, avaliar, fmt, getItem, getNivel, itemPadrao, linhasDoBoletim,
  pontosDaLinha, type LinhaSim, type Nivel,
} from './rscPontuacao';

// Simulação de pontuação do RSC-PCCTAE. Estimativa feita com o que a PESSOA
// confirma, calculada no navegador: sem fetch, sem localStorage, sem efeito de
// rede — nada do que se preenche aqui sai da página. Ver `rscPontuacao.ts` e a
// seção "Simulação de pontuação" de docs/METODOLOGIA-RSC.md.
//
// Cores: só classes que o modo fotofobia já converte (text-indigo-700,
// text-slate-600/700, bg-indigo-50, bg-emerald-50 + text-emerald-700, red-50/700/800).
// Nada de indigo-800/900 nem de verde institucional como cor de texto — ver o
// CLAUDE.md ("O verde institucional NUNCA é cor de texto direto").

interface Props {
  funcoes: DossieFuncao[];
  atos: DossieAto[];
  porNome: { atos: DossieAto[] } | null;
  divergente: boolean;
}

const campo =
  'rounded border border-slate-300 bg-white px-2 py-1 text-sm focus:border-[#006400] focus:outline-none focus:ring-2 focus:ring-[#006400]/20';
const cort = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

// <select> do item, agrupado por Anexo. Valor = "REQ:item".
function SeletorItem({ id, linha, onChange }: { id: string; linha: LinhaSim; onChange: (req: Requisito, item: number) => void }) {
  return (
    <select
      id={id}
      value={`${linha.req}:${linha.item}`}
      onChange={e => { const [r, i] = e.target.value.split(':'); onChange(r as Requisito, Number(i)); }}
      className={`${campo} w-full min-w-0`}
    >
      {REQUISITOS_ORDEM.map(r => (
        <optgroup key={r} label={`Anexo ${r} — ${cort(REQUISITOS[r].titulo, 60)}`}>
          {ANEXO_ITENS.filter(x => x.req === r).map(x => (
            <option key={x.item} value={`${x.req}:${x.item}`}>
              {x.item}. {cort(x.texto, 70)} — {x.pontosSubstituto != null
                ? `${fmt(x.pontos)} titular / ${fmt(x.pontosSubstituto)} substituto`
                : `${fmt(x.pontos)} pt`} ({x.unidade.toLowerCase()})
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export default function SimuladorRSC({ funcoes, atos, porNome, divergente }: Props) {
  // Reinicializa quando a consulta muda: `base` só muda de identidade com um novo
  // resultado. O padrão (setState durante o render) é o que a documentação do
  // React indica para "ajustar estado quando uma prop muda", sem useEffect.
  const base = useMemo(() => linhasDoBoletim(funcoes, atos, porNome, divergente), [funcoes, atos, porNome, divergente]);
  const [st, setSt] = useState<{ base: LinhaSim[]; linhas: LinhaSim[]; nivel: Nivel }>(
    () => ({ base, linhas: base, nivel: 'IV' }));
  if (st.base !== base) setSt({ base, linhas: base, nivel: st.nivel });
  const { linhas, nivel } = st;
  const seq = useRef(0);

  const mudar = (id: string, p: Partial<LinhaSim>) =>
    setSt(s => ({ ...s, linhas: s.linhas.map(l => (l.id === id ? { ...l, ...p } : l)) }));
  const adicionar = () => setSt(s => ({
    ...s,
    linhas: [...s.linhas, {
      id: `m${++seq.current}`, origem: 'manual', req: 'I', item: 3, quantidade: 1,
      substituto: false, descricao: '', incluido: true,
    }],
  }));
  const remover = (id: string) => setSt(s => ({ ...s, linhas: s.linhas.filter(l => l.id !== id) }));

  const av = useMemo(() => avaliar(linhas, nivel), [linhas, nivel]);
  const info = getNivel(nivel);
  const temPorNome = linhas.some(l => l.fonte === 'nome');

  const renderLinha = (l: LinhaSim) => {
    const it = getItem(l.req, l.item);
    return (
      <li key={l.id} className="rounded border border-slate-200 bg-white p-2 space-y-1.5">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
          <label className="flex items-center gap-1.5 text-[12px] font-bold text-slate-700 shrink-0">
            <input type="checkbox" checked={l.incluido} onChange={e => mudar(l.id, { incluido: e.target.checked })} />
            Incluir
          </label>
          <div className="min-w-0 flex-1 basis-48 text-[12px] text-slate-700 leading-relaxed">
            {l.origem === 'manual' ? (
              <>
                <label htmlFor={`sim-desc-${l.id}`} className="font-bold">Descrição (só para você se lembrar)</label>
                <input id={`sim-desc-${l.id}`} value={l.descricao} onChange={e => mudar(l.id, { descricao: e.target.value })}
                  className={`${campo} w-full mt-0.5`} />
              </>
            ) : (
              <>
                <strong>{l.atoLabel}</strong>
                {l.link && (
                  <a href={l.link} target="_blank" referrerPolicy="no-referrer"
                    className="ml-2 inline-flex items-center gap-1 font-bold text-blue-700 underline">
                    Boletim <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {/* Diz POR QUE a linha veio marcada ou não. Sem isto, a
                    diferença entre marcadas e desmarcadas parecia arbitrária —
                    foi a primeira pergunta de quem usou a tela. */}
                {l.fonte && (
                  <span className={`ml-2 inline-block rounded border px-1.5 py-0.5 text-[11px] font-bold ${
                    l.fonte === 'matricula'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                    {l.fonte === 'matricula' ? 'achado pela matrícula' : 'achado pelo nome — confira'}
                  </span>
                )}
                <div className="text-slate-600">{cort(l.descricao, 140)}</div>
              </>
            )}
          </div>
          {l.origem === 'manual' && (
            <button type="button" onClick={() => remover(l.id)} aria-label="Remover este item"
              className="shrink-0 inline-flex items-center gap-1 text-[12px] font-bold text-red-700">
              <Trash2 className="w-3.5 h-3.5" /> Remover
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1.5">
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor={`sim-item-${l.id}`} className="block text-[12px] font-bold text-slate-600">Item do Anexo</label>
            <SeletorItem id={`sim-item-${l.id}`} linha={l}
              onChange={(req, item) => mudar(l.id, { req, item, substituto: req === 'V' ? l.substituto : false })} />
          </div>
          <div>
            <label htmlFor={`sim-qtd-${l.id}`} className="block text-[12px] font-bold text-slate-600">Quantidade</label>
            <div className="flex items-center gap-1.5">
              <input id={`sim-qtd-${l.id}`} type="number" min={0} step={1} value={l.quantidade}
                onChange={e => mudar(l.id, { quantidade: Math.max(0, Number(e.target.value) || 0) })}
                className={`${campo} w-20`} />
              <span className="text-[12px] text-slate-600">{it?.unidade.toLowerCase()}</span>
            </div>
          </div>
          {l.req === 'V' && (
            <label className="flex items-center gap-1.5 text-[12px] font-bold text-slate-700">
              <input type="checkbox" checked={l.substituto} onChange={e => mudar(l.id, { substituto: e.target.checked })} />
              Substituto
            </label>
          )}
          <div className="text-[12px] text-slate-700 ml-auto">
            Pontos: <strong>{fmt(pontosDaLinha(l))}</strong>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="bg-white rounded-lg border border-indigo-200 shadow-xs overflow-hidden">
      <div className="px-3 py-2 border-b border-indigo-100 bg-indigo-50/60">
        <h2 className="text-[12px] font-bold uppercase tracking-wider text-indigo-700">
          Simulação de pontuação do RSC-PCCTAE
        </h2>
        <p className="text-[12px] text-slate-600 mt-0.5">
          Estimativa com pontos do Anexo da IN GAR/RET/UFF nº 129/2026. Cada item abaixo vale o que <strong>você</strong> confirmar.
        </p>
      </div>

      <div className="p-3 space-y-3">
        <div>
          <label htmlFor="sim-nivel" className="block text-[12px] font-bold text-slate-600">Nível que você pretende</label>
          <select id="sim-nivel" value={nivel} onChange={e => setSt(s => ({ ...s, nivel: e.target.value as Nivel }))}
            className={`${campo} w-full sm:w-auto max-w-full`}>
            {NIVEIS.map(n => (
              <option key={n.nivel} value={n.nivel}>RSC-PCCTAE-{n.nivel} — {n.escolaridade}</option>
            ))}
          </select>
        </div>

        <p className="text-[12px] text-slate-600 leading-relaxed">
          Itens que o portal reconheceu no Boletim já vêm preenchidos com o <strong>menor valor plausível</strong> do Anexo:
          a duração, o nível da função (CD/FG) e quem presidiu a comissão <strong>não estão no Boletim</strong>. Ajuste o item,
          a quantidade e, no Anexo V, titular ou substituto.
          {temPorNome && <> As linhas achadas só pelo <strong>nome</strong> vêm desmarcadas: o nome pode estar no ato por
            assinatura ou ser de outra pessoa — marque só as que forem suas.</>}
        </p>

        {linhas.length ? <ul className="space-y-2">{linhas.map(renderLinha)}</ul> : (
          <p className="text-[12px] text-slate-600">Nenhum ato do Boletim virou linha. Você pode acrescentar itens à mão.</p>
        )}

        <button type="button" onClick={adicionar}
          className="inline-flex items-center gap-1.5 rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[12px] font-bold text-indigo-700">
          <Plus className="w-3.5 h-3.5" /> Adicionar item que não está no Boletim
        </button>

        {/* `aria-live` só no número e no diagnóstico: no bloco inteiro, o leitor
            de tela releria o aviso longo a cada tecla digitada na quantidade. */}
        <div className="space-y-2">
          <div className="rounded border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <div aria-live="polite" className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[13px] text-slate-700">
              <span>Total estimado: <strong className="text-base">{fmt(av.total)}</strong> de {info.pontos} pontos</span>
              <span>Critérios distintos: <strong>{av.criterios}</strong> de {info.criterios}</span>
              <span>
                Exigência específica:{' '}
                {info.exigencia ? (
                  av.alvo.exigenciaOk
                    ? <strong className="text-emerald-700">✓ atendida</strong>
                    : <strong className="text-red-700">✗ falta (Requisitos {info.exigencia.join(', ')})</strong>
                ) : <strong>não se aplica</strong>}
              </span>
            </div>

            {/* O aviso mora JUNTO do número, não no rodapé: é o que impede o
                total de ser lido como resultado. */}
            <div className="flex items-start gap-2 p-2 rounded border border-red-300 bg-red-50">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div className="text-[12px] text-red-700 leading-relaxed space-y-1">
                <p><strong>Simulação — não é decisão.</strong> É uma estimativa a partir do que <strong>você</strong> confirma.
                  Quem pontua e decide é a <strong>CRSC-UFF</strong>: atender aos requisitos objetivos “não assegura, por si só,
                  a concessão” (art. 15, §8º e art. 20, §3º).</p>
                <p>Não se pontua o <strong>desempenho ordinário</strong> das atribuições do cargo (art. 20, §2º) — isso depende do
                  seu memorial — e cada atividade conta <strong>uma vez só</strong> (art. 15, §6º). A duração, o nível da função e
                  quem presidiu a comissão não estão no Boletim; por isso o padrão é o menor valor.</p>
                <p><strong>Nada do que você preencher é enviado ou salvo</strong> — o cálculo roda no seu navegador.</p>
              </div>
            </div>
          </div>

          <ul className="flex flex-wrap gap-1.5" aria-label="Níveis na simulação">
            {av.niveis.map(s => (
              <li key={s.nivel}
                className={`rounded border px-2 py-0.5 text-[12px] font-bold ${s.atingido
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {s.nivel}: {s.atingido ? '✓ alcançado' : 'não alcançado'}
              </li>
            ))}
          </ul>

          <p aria-live="polite" className="text-[13px] text-slate-700 leading-relaxed"><strong>{av.diagnostico}</strong></p>
          {av.alvo.atingido && av.excedente > 0 && (
            <p className="text-[12px] text-slate-600">
              Saldo excedente: {fmt(av.excedente)} pontos, que a IN registra como saldo para concessões futuras (art. 15, §3º).
            </p>
          )}
          {av.sugestoes.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-[12px] text-slate-700 leading-relaxed">
              {av.sugestoes.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
