'use client';

// /homelab/lojas (02/12/2026) — Lojas da coleta automática de preços.
// Preferidas: onde você costuma comprar. A avaliar: lojas novas que a coleta encontrou (continua coletando até você
// decidir). Aceitas: avaliadas, continuam. Bloqueadas: a coleta não grava mais preço delas (o histórico fica guardado).

import { useCallback, useEffect, useState } from 'react';
import { definirSituacaoLoja, listarLojasColeta, type LojaColeta, type SituacaoLoja } from '@/lib/supabase/homelab';
import { HBotao, HCabecalho, HCard, HCarregando, HErro, fmtBRL, fmtData } from '@/components/homelab/ui';

const GRUPOS: { situacao: SituacaoLoja; titulo: string; icone: string; texto: string }[] = [
  { situacao: 'avaliar', titulo: 'Para avaliar', icone: 'help', texto: 'Lojas que a coleta encontrou fora das suas preferidas. Ela continua coletando delas até você decidir.' },
  { situacao: 'preferida', titulo: 'Preferidas', icone: 'star', texto: 'Onde você costuma comprar.' },
  { situacao: 'aceita', titulo: 'Aceitas', icone: 'check_circle', texto: 'Avaliadas: a coleta continua trazendo preço delas.' },
  { situacao: 'bloqueada', titulo: 'Bloqueadas', icone: 'block', texto: 'A coleta não grava mais preço delas. Os preços antigos continuam no histórico.' },
];

export default function LojasColeta() {
  const [lojas, setLojas] = useState<LojaColeta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [mudando, setMudando] = useState<string | null>(null);

  const carregar = useCallback(() => {
    listarLojasColeta().then(setLojas).catch((e) => setErro(e.message || String(e)));
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const definir = async (l: LojaColeta, s: SituacaoLoja) => {
    if (s === 'bloqueada' && !confirm(`Parar de coletar preços da ${l.nome}? Os preços já gravados continuam no histórico.`)) return;
    setMudando(l.chave);
    try { await definirSituacaoLoja(l.chave, s); carregar(); } catch (e) { setErro((e as Error).message); } finally { setMudando(null); }
  };

  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!lojas) return <HCarregando />;

  return (
    <div className="py-5 grid gap-5">
      <HCabecalho trilha={<span className="text-hl-primary">Coleta de preços</span>} titulo="Lojas da coleta"
        sub="A coleta procura o modelo exato em qualquer loja e só deixa de fora as bloqueadas. Avalie as lojas novas: continuar coletando ou bloquear." />
      {GRUPOS.map((g) => {
        // "Para avaliar" só mostra loja que já trouxe oferta do modelo exato (ou que está na lista inicial e ainda não apareceu).
        const doGrupo = lojas.filter((l) => l.situacao === g.situacao && (g.situacao !== 'avaliar' || l.ofertas_aceitas > 0 || !l.ultima_vez))
          .sort((a, b) => b.ofertas_aceitas - a.ofertas_aceitas || a.nome.localeCompare(b.nome));
        if (g.situacao !== 'avaliar' && !doGrupo.length) return null;
        return (
          <HCard key={g.situacao} className="sm:p-6">
            <h2 className="flex items-center gap-2.5 text-[17px] font-semibold">
              <span className="material-symbols-outlined text-[20px] text-hl-primary" aria-hidden>{g.icone}</span>
              {g.titulo} <span className="text-[13px] font-normal text-hl-on-surface-variant">({doGrupo.length})</span>
            </h2>
            <p className="mt-1 text-[13px] text-hl-on-surface-variant">{g.texto}</p>
            {!doGrupo.length ? <p className="mt-3 text-[13.5px] text-hl-on-surface-variant">Nenhuma loja nova para avaliar.</p> : (
              <ul className="mt-3 divide-y divide-hl-outline-variant">
                {doGrupo.map((l) => (
                  <li key={l.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold">{l.nome}</p>
                      <p className="text-[12.5px] text-hl-on-surface-variant">
                        {l.ofertas_aceitas} {l.ofertas_aceitas === 1 ? 'oferta aproveitada' : 'ofertas aproveitadas'} de {l.ofertas_vistas} vistas
                        {l.ultima_vez ? ` · última vez ${fmtData(l.ultima_vez)}` : ' · ainda não apareceu na coleta'}
                      </p>
                      {l.exemplo?.item && (
                        <p className="truncate text-[12.5px] text-hl-on-surface-variant">
                          Exemplo: {l.exemplo.item} por {fmtBRL(l.exemplo.preco ?? null)}
                          {l.exemplo.url && <> · <a href={l.exemplo.url} target="_blank" rel="noopener noreferrer" className="text-hl-primary underline">ver anúncio</a></>}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {l.situacao !== 'preferida' && l.situacao !== 'bloqueada' && (
                        <HBotao variante="texto" tamanho="sm" icone="star" carregando={mudando === l.chave} onClick={() => definir(l, 'preferida')}>Preferida</HBotao>
                      )}
                      {l.situacao === 'avaliar' && (
                        <HBotao variante="contornado" tamanho="sm" icone="check" carregando={mudando === l.chave} onClick={() => definir(l, 'aceita')}>Continuar coletando</HBotao>
                      )}
                      {l.situacao === 'preferida' && (
                        <HBotao variante="texto" tamanho="sm" carregando={mudando === l.chave} onClick={() => definir(l, 'aceita')}>Tirar das preferidas</HBotao>
                      )}
                      {l.situacao !== 'bloqueada' ? (
                        <HBotao variante="perigo" tamanho="sm" icone="block" carregando={mudando === l.chave} onClick={() => definir(l, 'bloqueada')}>Não coletar mais</HBotao>
                      ) : (
                        <HBotao variante="contornado" tamanho="sm" icone="restart_alt" carregando={mudando === l.chave} onClick={() => definir(l, 'aceita')}>Voltar a coletar</HBotao>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </HCard>
        );
      })}
    </div>
  );
}
