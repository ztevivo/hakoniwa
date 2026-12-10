'use client';

// Homelab (nov8) — formulários de compra e de item.

import { useState } from 'react';
import { salvarCompra, salvarItem } from '@/lib/supabase/homelab';
import type { Compra, Etapa, Item } from '@/types/homelab';
import { HBotao, HCampo, HCard, HErro, classeInput, hojeISO } from './ui';

const LOJAS = ['Amazon', 'Mercado Livre', 'KaBuM', 'Magazine Luiza', 'Casas Bahia', 'Pichau', 'Terabyte', 'Apple', 'Fast Shop'];
const FORMAS = ['Pix', 'Boleto', 'Cartão à vista', 'Cartão parcelado', 'Não informada'];

/** "1.234,56" ou "374.90" → 1234.56; vazio → null; inválido → NaN. */
export function lerValor(s: string): number | null {
  const t = s.trim().replace(/[R$\s]/g, '');
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}
const mostrarValor = (v: number | null) => (v == null ? '' : v.toFixed(2).replace('.', ','));

export function FormCompra({ projetoId, itens, compra, itemInicial, onFim }: {
  projetoId: string; itens: Item[]; compra?: Compra; itemInicial?: Item; onFim: (salvou: boolean) => void;
}) {
  const inicialItem = compra?.item_id ?? itemInicial?.id ?? '';
  const [f, setF] = useState({
    data: compra?.data ?? hojeISO(),
    item_id: inicialItem,
    item_nome: compra?.item_nome ?? '',
    qtd: String(compra?.qtd ?? itemInicial?.qtd ?? 1),
    loja: compra?.loja ?? '',
    valor: mostrarValor(compra?.valor_pago ?? null),
    forma: compra?.forma_pagamento ?? 'Pix',
    parcelas: compra?.parcelas ? String(compra.parcelas) : '',
    vendedor: compra?.vendedor ?? '',
    obs: compra?.obs ?? '',
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const valor = lerValor(f.valor);
    if (Number.isNaN(valor)) { setErro('Valor pago inválido. Use o formato 374,90.'); return; }
    const it = itens.find((i) => i.id === f.item_id);
    const nome = it ? `${it.item}${it.modelo ? ` (${it.modelo})` : ''}` : f.item_nome.trim();
    if (!nome) { setErro('Escolha o item ou escreva o nome.'); return; }
    setSalvando(true);
    try {
      await salvarCompra(projetoId, {
        item_id: it?.id ?? null,
        item_nome: compra && compra.item_id === (it?.id ?? null) ? compra.item_nome : nome,
        data: f.data, qtd: Math.max(1, Number(f.qtd) || 1), loja: f.loja.trim() || null, valor_pago: valor,
        forma_pagamento: f.forma, parcelas: f.parcelas ? Number(f.parcelas) : null,
        vendedor: f.vendedor.trim() || null, obs: f.obs.trim() || null,
      }, compra?.id);
      onFim(true);
    } catch (er) {
      setErro(er instanceof Error ? er.message : 'Não deu para salvar.');
      setSalvando(false);
    }
  }

  return (
    <HCard className="bg-hl-surface-low">
      <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <HCampo rotulo="Data"><input id="hc-data" type="date" className={classeInput} value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} required /></HCampo>
        <HCampo rotulo="Item" largo>
          <select id="hc-item" className={classeInput} value={f.item_id} onChange={(e) => setF({ ...f, item_id: e.target.value })}>
            {itens.map((i) => <option key={i.id} value={i.id}>{i.item}{i.modelo ? ` — ${i.modelo}` : ''}</option>)}
            <option value="">Outro (fora da lista)</option>
          </select>
        </HCampo>
        {!f.item_id && <HCampo rotulo="Nome do item"><input id="hc-nome" className={classeInput} value={f.item_nome} onChange={(e) => setF({ ...f, item_nome: e.target.value })} /></HCampo>}
        <HCampo rotulo="Quantidade"><input id="hc-qtd" type="number" min={1} className={classeInput} value={f.qtd} onChange={(e) => setF({ ...f, qtd: e.target.value })} /></HCampo>
        <HCampo rotulo="Loja">
          <input id="hc-loja" list="hl-lojas" className={classeInput} value={f.loja} onChange={(e) => setF({ ...f, loja: e.target.value })} placeholder="pode preencher depois" />
          <datalist id="hl-lojas">{LOJAS.map((l) => <option key={l} value={l} />)}</datalist>
        </HCampo>
        <HCampo rotulo="Valor pago (R$)"><input id="hc-valor" inputMode="decimal" className={classeInput} value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} placeholder="pode preencher depois" /></HCampo>
        <HCampo rotulo="Forma de pagamento">
          <select id="hc-forma" className={classeInput} value={f.forma} onChange={(e) => setF({ ...f, forma: e.target.value })}>{FORMAS.map((x) => <option key={x}>{x}</option>)}</select>
        </HCampo>
        <HCampo rotulo="Parcelas"><input id="hc-parc" type="number" min={1} className={classeInput} value={f.parcelas} onChange={(e) => setF({ ...f, parcelas: e.target.value })} /></HCampo>
        <HCampo rotulo="Vendedor"><input id="hc-vend" className={classeInput} value={f.vendedor} onChange={(e) => setF({ ...f, vendedor: e.target.value })} /></HCampo>
        <HCampo rotulo="Observação" largo><input id="hc-obs" className={classeInput} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} /></HCampo>
        {erro && <div className="sm:col-span-2 lg:col-span-4"><HErro mensagem={erro} /></div>}
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <HBotao type="submit" icone="check" carregando={salvando}>{compra ? 'Salvar alterações' : 'Registrar compra'}</HBotao>
          <HBotao variante="texto" onClick={() => onFim(false)}>Cancelar</HBotao>
          <span className="text-xs text-hl-on-surface-variant self-center">Item comprado sai da coleta de preços.</span>
        </div>
      </form>
    </HCard>
  );
}

export function FormItem({ projetoId, etapas, item, onFim }: {
  projetoId: string; etapas: Etapa[]; item?: Item; onFim: (salvou: boolean) => void;
}) {
  const [f, setF] = useState({
    item: item?.item ?? '', modelo: item?.modelo ?? '', codigo: item?.codigo ?? '', etapa_id: item?.etapa_id ?? etapas[0]?.id ?? '',
    qtd: String(item?.qtd ?? 1), alvo: mostrarValor(item?.preco_alvo ?? null), obs: item?.obs ?? '', prioridade: String(item?.prioridade ?? 50),
  });
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const alvo = lerValor(f.alvo);
    if (Number.isNaN(alvo)) { setErro('Preço-alvo inválido.'); return; }
    if (!f.item.trim()) { setErro('Dê um nome ao item.'); return; }
    setSalvando(true);
    try {
      await salvarItem(projetoId, {
        item: f.item, modelo: f.modelo.trim() || null, codigo: f.codigo.trim() || null, etapa_id: f.etapa_id || null,
        qtd: Math.max(1, Number(f.qtd) || 1), preco_alvo: alvo, obs: f.obs.trim() || null, prioridade: Number(f.prioridade) || 0,
        fase: item?.fase ?? null,
      }, item?.id);
      onFim(true);
    } catch (er) {
      setErro(er instanceof Error ? er.message : 'Não deu para salvar.');
      setSalvando(false);
    }
  }

  return (
    <HCard className="bg-hl-surface-low">
      <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <HCampo rotulo="Item" largo><input id="hi-item" className={classeInput} value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} placeholder="ex.: Roteador seki" required /></HCampo>
        <HCampo rotulo="Modelo exato" largo><input id="hi-modelo" className={classeInput} value={f.modelo} onChange={(e) => setF({ ...f, modelo: e.target.value })} /></HCampo>
        <HCampo rotulo="Código para conferir no anúncio"><input id="hi-codigo" className={classeInput} value={f.codigo} onChange={(e) => setF({ ...f, codigo: e.target.value })} /></HCampo>
        <HCampo rotulo="Etapa">
          <select id="hi-etapa" className={classeInput} value={f.etapa_id} onChange={(e) => setF({ ...f, etapa_id: e.target.value })}>
            {etapas.map((e) => <option key={e.id} value={e.id}>{e.ordem}. {e.nome}</option>)}
          </select>
        </HCampo>
        <HCampo rotulo="Quantidade"><input id="hi-qtd" type="number" min={1} className={classeInput} value={f.qtd} onChange={(e) => setF({ ...f, qtd: e.target.value })} /></HCampo>
        <HCampo rotulo="Preço-alvo à vista (R$)"><input id="hi-alvo" inputMode="decimal" className={classeInput} value={f.alvo} onChange={(e) => setF({ ...f, alvo: e.target.value })} /></HCampo>
        <HCampo rotulo="Prioridade (menor vem antes)"><input id="hi-prio" type="number" className={classeInput} value={f.prioridade} onChange={(e) => setF({ ...f, prioridade: e.target.value })} /></HCampo>
        <HCampo rotulo="Observação (o que conferir, o que não comprar)" largo><textarea id="hi-obs" rows={2} className={classeInput} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} /></HCampo>
        {erro && <div className="sm:col-span-2 lg:col-span-4"><HErro mensagem={erro} /></div>}
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <HBotao type="submit" icone="check" carregando={salvando}>{item ? 'Salvar item' : 'Adicionar item'}</HBotao>
          <HBotao variante="texto" onClick={() => onFim(false)}>Cancelar</HBotao>
        </div>
      </form>
    </HCard>
  );
}
