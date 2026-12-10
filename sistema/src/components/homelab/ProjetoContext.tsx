'use client';

// Homelab (nov8) — projeto aberto: carrega o projeto e os dados dele uma vez e entrega às telas.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { carregarDados, getProjeto, situacao, type DadosProjeto } from '@/lib/supabase/homelab';
import type { Projeto, SituacaoItem } from '@/types/homelab';

interface Valor {
  projeto: Projeto | null;
  dados: DadosProjeto | null;
  sit: SituacaoItem[];
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
}

const Ctx = createContext<Valor | null>(null);

export function ProjetoProvider({ projetoId, children }: { projetoId: string; children: ReactNode }) {
  const [projeto, setProjeto] = useState<Projeto | null>(null);
  const [dados, setDados] = useState<DadosProjeto | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(async () => {
    try {
      const [p, d] = await Promise.all([getProjeto(projetoId), carregarDados(projetoId)]);
      setProjeto(p);
      setDados(d);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu para carregar o projeto.');
    } finally {
      setCarregando(false);
    }
  }, [projetoId]);

  useEffect(() => { recarregar(); }, [recarregar]);

  const sit = useMemo(() => (dados ? situacao(dados) : []), [dados]);
  return <Ctx.Provider value={{ projeto, dados, sit, carregando, erro, recarregar }}>{children}</Ctx.Provider>;
}

export function useProjeto(): Valor {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProjeto fora do ProjetoProvider');
  return v;
}

/** Projeto com dados já em mãos (pré-visualização e testes): sem buscar no banco. */
export function ProjetoFixo({ projeto, dados, children }: { projeto: Projeto; dados: DadosProjeto; children: ReactNode }) {
  const sit = useMemo(() => situacao(dados), [dados]);
  return <Ctx.Provider value={{ projeto, dados, sit, carregando: false, erro: null, recarregar: async () => undefined }}>{children}</Ctx.Provider>;
}
