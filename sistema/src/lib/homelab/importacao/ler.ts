// Leitura do arquivo .md de importação do Homelab: cabeçalho, tabelas e seções, e a conversão dos valores.
// Nada aqui grava no banco: é tudo puro, para a etapa "Conferir".
import { MODELOS, type Bloco, type Campo, type Tabela } from './modelos';

export interface LinhaLida { numero: number; celulas: Record<string, string> }
export interface TabelaLida { tabela: Tabela; colunas: string[]; desconhecidas: string[]; linhas: LinhaLida[] }
export interface SecaoLida { titulo: string; conteudo: string; ordem: number }
export interface ArquivoLido {
  cabecalho: Record<string, string>;
  bloco: Bloco | null;
  tabelas: TabelaLida[];
  secoes: SecaoLida[];
  tituloDocumento: string | null;
  problemas: string[];
}

export const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const VAZIO = new Set(['', '—', '–', '-', 'n/a', 'na']);
export const vazio = (v: string | undefined) => v === undefined || VAZIO.has(v.trim().toLowerCase());

function celulas(linha: string): string[] {
  let l = linha.trim();
  if (l.startsWith('|')) l = l.slice(1);
  if (l.endsWith('|')) l = l.slice(0, -1);
  return l.split('|').map((c) => c.trim());
}
const separador = (linha: string) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(linha.trim());

/** Lê o arquivo. O bloco vem do cabeçalho (modelo: homelab/<bloco>) ou do bloco escolhido na tela. */
export function lerArquivo(md: string, blocoEscolhido?: Bloco): ArquivoLido {
  const problemas: string[] = [];
  let linhas = md.replace(/\r\n/g, '\n').replace(/^﻿/, '').split('\n');
  // A IA às vezes devolve o arquivo dentro de um bloco de código: tira a cerca.
  if (linhas[0]?.trim().startsWith('```')) { linhas = linhas.slice(1); const f = linhas.findIndex((l) => l.trim().startsWith('```')); if (f >= 0) linhas = linhas.slice(0, f); }

  const cabecalho: Record<string, string> = {};
  let i = 0;
  while (i < linhas.length && !linhas[i].trim()) i++;
  if (linhas[i]?.trim() === '---') {
    i++;
    for (; i < linhas.length && linhas[i].trim() !== '---'; i++) {
      const m = /^\s*([\w-]+)\s*:\s*(.*)$/.exec(linhas[i]);
      if (m) cabecalho[m[1].toLowerCase()] = m[2].trim();
    }
    i++;
  } else problemas.push('Arquivo sem cabeçalho (--- modelo: homelab/… ---). Usei o bloco escolhido na tela.');

  const doCabecalho = /^homelab\/(\w+)$/.exec(cabecalho.modelo || '')?.[1] as Bloco | undefined;
  const bloco = (doCabecalho && MODELOS[doCabecalho] ? doCabecalho : blocoEscolhido) || null;
  if (doCabecalho && blocoEscolhido && doCabecalho !== blocoEscolhido) problemas.push(`O arquivo é do modelo "${doCabecalho}", mas a tela está em "${blocoEscolhido}". Usei o do arquivo.`);
  if (!bloco) return { cabecalho, bloco: null, tabelas: [], secoes: [], tituloDocumento: null, problemas: [...problemas, 'Não reconheci o modelo do arquivo.'] };
  if (cabecalho.versao && cabecalho.versao !== String(MODELOS[bloco].versao)) problemas.push(`Versão ${cabecalho.versao} do modelo; esta tela lê a versão ${MODELOS[bloco].versao}.`);

  const corpo = linhas.slice(i);
  const modelo = MODELOS[bloco];

  if (modelo.documento) {
    const secoes: SecaoLida[] = [];
    let titulo: string | null = null;
    let atual: { titulo: string; linhas: string[] } | null = null;
    for (const l of corpo) {
      if (!atual && /^#\s+/.test(l) && !l.startsWith('##')) { titulo = l.replace(/^#\s+/, '').trim(); continue; }
      if (l.startsWith('## ')) { if (atual) secoes.push({ titulo: atual.titulo, conteudo: atual.linhas.join('\n').trim(), ordem: secoes.length }); atual = { titulo: l.slice(3).trim(), linhas: [] }; continue; }
      if (atual) atual.linhas.push(l);
    }
    if (atual) secoes.push({ titulo: atual.titulo, conteudo: atual.linhas.join('\n').trim(), ordem: secoes.length });
    if (!secoes.length) problemas.push('Nenhuma seção "## Título" encontrada.');
    return { cabecalho, bloco, tabelas: [], secoes, tituloDocumento: titulo, problemas };
  }

  const tabelas: TabelaLida[] = [];
  let atualTab: Tabela | null = modelo.tabelas.length === 1 ? modelo.tabelas[0] : null;
  let lida: TabelaLida | null = null;
  for (let k = 0; k < corpo.length; k++) {
    const l = corpo[k];
    const tituloM = /^#{1,3}\s+(.+)$/.exec(l.trim());
    if (tituloM) {
      const t = modelo.tabelas.find((tb) => normalizar(tb.titulo) === normalizar(tituloM[1]));
      if (t) atualTab = t; else problemas.push(`Título "${tituloM[1]}" não é uma tabela deste modelo; ignorado.`);
      lida = null;
      continue;
    }
    if (!l.trim().startsWith('|')) { if (l.trim()) lida = null; continue; }
    if (!atualTab) continue;
    if (!lida) {
      // cabeçalho da tabela
      const cols = celulas(l).map((c) => normalizar(c).replace(/ /g, '_'));
      const conhecidas = new Map(atualTab.campos.map((c) => [c.col, c.col]));
      // aceita também o rótulo no lugar do nome da coluna
      for (const c of atualTab.campos) conhecidas.set(normalizar(c.rotulo).replace(/ /g, '_'), c.col);
      const colunas = cols.map((c) => conhecidas.get(c) || c);
      lida = { tabela: atualTab, colunas, desconhecidas: colunas.filter((c) => !atualTab!.campos.some((cp) => cp.col === c)), linhas: [] };
      tabelas.push(lida);
      if (separador(corpo[k + 1] || '')) k++;
      continue;
    }
    if (separador(l)) continue;
    const cels = celulas(l);
    const reg: Record<string, string> = {};
    lida.colunas.forEach((c, j) => { reg[c] = cels[j] ?? ''; });
    if (Object.values(reg).every((v) => vazio(v))) continue;
    lida.linhas.push({ numero: i + k + 1, celulas: reg });
  }
  for (const t of tabelas) if (t.desconhecidas.length) problemas.push(`Tabela "${t.tabela.titulo}": colunas ignoradas: ${t.desconhecidas.join(', ')}.`);
  if (!tabelas.some((t) => t.linhas.length)) problemas.push('Nenhuma linha de tabela encontrada.');
  return { cabecalho, bloco, tabelas, secoes: [], tituloDocumento: null, problemas };
}

// ---------- valores ----------
export type Valor = string | number | boolean | string[] | [string, string][] | null;
export interface Convertido { valor?: Valor; erro?: string }

export function numeroBR(v: string): number | null {
  let s = v.replace(/R\$|\s/gi, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function dataBR(v: string): string | null {
  const s = v.trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) { const [, d, mo, a] = m; const iso = `${a}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`; return isNaN(Date.parse(iso)) ? null : iso; }
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m && !isNaN(Date.parse(s)) ? s : null;
}

const simNao = (v: string) => { const n = normalizar(v); if (['sim', 's', 'x', 'true', 'yes', '1'].includes(n)) return true; if (['nao', 'n', 'false', 'no', '0'].includes(n)) return false; return null; };

/** Converte a célula; célula vazia devolve {} (sem valor: mantém o atual). */
export function converter(campo: Campo, bruto: string | undefined): Convertido {
  if (vazio(bruto)) return {};
  const v = bruto!.trim();
  switch (campo.tipo) {
    case 'texto': case 'ref': return { valor: v };
    case 'inteiro': { const n = numeroBR(v); return n !== null && Number.isInteger(n) ? { valor: n } : { erro: `${campo.rotulo}: "${v}" não é um número inteiro` }; }
    case 'numero': case 'moeda': { const n = numeroBR(v); return n !== null && n >= 0 ? { valor: Math.round(n * 100) / 100 } : { erro: `${campo.rotulo}: "${v}" não é um valor válido` }; }
    case 'data': { const d = dataBR(v); return d ? { valor: d } : { erro: `${campo.rotulo}: "${v}" não é uma data (use dd/mm/aaaa)` }; }
    case 'simnao': { const b = simNao(v); return b === null ? { erro: `${campo.rotulo}: use "sim" ou "não"` } : { valor: b }; }
    case 'ip': return /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(v) ? { valor: v } : { erro: `${campo.rotulo}: "${v}" não é um IPv4` };
    case 'vlan': { const n = numeroBR(v); return n !== null && Number.isInteger(n) && n >= 1 && n <= 4094 ? { valor: n } : { erro: `${campo.rotulo}: VLAN vai de 1 a 4094` }; }
    case 'opcao': {
      const achada = campo.opcoes?.find((o) => normalizar(o) === normalizar(v));
      return achada ? { valor: achada } : { erro: `${campo.rotulo}: "${v}" não é uma opção (${campo.opcoes?.join(', ')})` };
    }
    case 'lista': {
      if (campo.col === 'especificacoes') {
        const pares = v.split(';').map((p) => p.trim()).filter(Boolean).map((p) => { const i = p.indexOf(':'); return (i > 0 ? [p.slice(0, i).trim(), p.slice(i + 1).trim()] : [p, '']) as [string, string]; });
        return { valor: pares };
      }
      return { valor: v.split(/[;,]/).map((p) => p.trim()).filter(Boolean) };
    }
  }
}
