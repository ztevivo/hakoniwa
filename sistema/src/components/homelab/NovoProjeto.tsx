'use client';

// Formulário de novo projeto (usado no seletor de projetos e quando a conta ainda não tem projeto).

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { criarProjeto } from '@/lib/supabase/homelab';
import type { TipoProjeto } from '@/types/homelab';
import { HBotao, HCampo, HErro, classeInput } from './ui';

export function NovoProjeto({ onCancelar }: { onCancelar?: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ nome: '', tipo: 'proprio' as TipoProjeto, cliente_nome: '', local: '', tensao: '127 V', descricao: '' });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    if (!f.nome.trim()) return;
    setSalvando(true);
    try {
      const id = await criarProjeto(f);
      router.push(`/homelab/${id}`);
    } catch (er) {
      setErro(er instanceof Error ? er.message : 'Não deu para criar o projeto.');
      setSalvando(false);
    }
  }

  return (
    <form onSubmit={criar} className="grid gap-3 sm:grid-cols-2">
      {erro && <div className="sm:col-span-2"><HErro mensagem={erro} /></div>}
      <HCampo rotulo="Nome do projeto"><input className={classeInput} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} placeholder="ex.: hakoniwa" required autoFocus /></HCampo>
      <HCampo rotulo="De quem é">
        <select className={classeInput} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoProjeto })}>
          <option value="proprio">Meu projeto</option>
          <option value="cliente">De um cliente</option>
        </select>
      </HCampo>
      {f.tipo === 'cliente' && <HCampo rotulo="Cliente"><input className={classeInput} value={f.cliente_nome} onChange={(e) => setF({ ...f, cliente_nome: e.target.value })} /></HCampo>}
      <HCampo rotulo="Cidade"><input className={classeInput} value={f.local} onChange={(e) => setF({ ...f, local: e.target.value })} /></HCampo>
      <HCampo rotulo="Tensão da rede"><input className={classeInput} value={f.tensao} onChange={(e) => setF({ ...f, tensao: e.target.value })} /></HCampo>
      <HCampo rotulo="Descrição" largo><textarea className={classeInput} rows={2} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} /></HCampo>
      <p className="text-xs text-hl-on-surface-variant sm:col-span-2">O projeto já nasce com seis etapas (Planejamento, Rede, Estrutura, Energia, Servidores e Depois); renomeie como quiser.</p>
      <div className="flex gap-2 sm:col-span-2">
        <HBotao type="submit" icone="check" carregando={salvando}>Criar projeto</HBotao>
        {onCancelar && <HBotao variante="texto" onClick={onCancelar}>Cancelar</HBotao>}
      </div>
    </form>
  );
}
