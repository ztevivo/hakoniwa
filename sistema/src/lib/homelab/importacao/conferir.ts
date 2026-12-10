// Conferência da importação: compara o que veio no arquivo com o que já existe e diz, linha a linha, se é novo,
// atualização (com o antes e o depois de cada campo), igual ou erro. Puro: não grava nada.
import type { Tabela } from './modelos';
import { converter, normalizar, type TabelaLida, type Valor } from './ler';

export type Situacao = 'novo' | 'atualiza' | 'igual' | 'erro';
export interface Mudanca { col: string; rotulo: string; antes: Valor | undefined; depois: Valor }
export interface LinhaConferida {
  tabela: string;
  numero: number;
  chave: string;
  situacao: Situacao;
  valores: Record<string, Valor>;     // só os campos preenchidos no arquivo
  mudancas: Mudanca[];
  erros: string[];
  avisos: string[];
  incluir: boolean;                   // a pessoa pode tirar a linha da gravação
  celulas: Record<string, string>;    // original, para "baixar linhas com erro"
}

export type Ref = 'etapa' | 'item' | 'produto' | 'funcao';
export interface ContextoConferir {
  /** registros que já existem, por tabela do modelo e pela chave (mesmo formato de chaveDe) */
  existentes: Record<string, Map<string, Record<string, Valor>>>;
  /** chaves válidas para as colunas de referência */
  refs: Record<Ref, Set<string>>;
}

/** Chave do registro a partir dos valores já convertidos (datas em ISO, números como número). */
export const chaveDe = (t: Tabela, valores: Record<string, Valor | undefined>) =>
  t.chave.map((c) => {
    const v = valores[c] ?? t.campos.find((cp) => cp.col === c)?.padrao;
    return v === undefined || v === null || v === '' ? '' : normalizar(String(v));
  }).join('|');

const igual = (a: Valor | undefined, b: Valor | undefined) => {
  if (a === undefined || a === null) return b === undefined || b === null || b === '';
  if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b);
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a) === JSON.stringify(b);
  return String(a).trim() === String(b ?? '').trim();
};

export function conferirTabela(lida: TabelaLida, ctx: ContextoConferir): LinhaConferida[] {
  const t = lida.tabela;
  const existentes = ctx.existentes[t.id] || new Map();
  const vistas = new Set<string>();
  const saida: LinhaConferida[] = [];

  for (const l of lida.linhas) {
    const erros: string[] = [];
    const avisos: string[] = [];
    const valores: Record<string, Valor> = {};
    for (const c of t.campos) {
      const r = converter(c, l.celulas[c.col]);
      if (r.erro) erros.push(r.erro);
      else if (r.valor !== undefined) valores[c.col] = r.valor;
      if (c.tipo === 'ref' && typeof valores[c.col] === 'string' && c.ref) {
        const ref = normalizar(String(valores[c.col]));
        if (!ctx.refs[c.ref].has(ref)) erros.push(`${c.rotulo}: "${valores[c.col]}" não existe${c.ref === 'etapa' ? ' neste projeto' : c.ref === 'item' ? ' neste projeto' : ' no catálogo'}`);
      }
    }
    const chave = chaveDe(t, valores);
    if (!chave.replace(/\|/g, '')) erros.push(`Falta a chave (${t.chave.join(' + ')})`);
    else if (vistas.has(chave)) erros.push('Chave repetida no arquivo: só a primeira linha vale');
    vistas.add(chave);

    // regras específicas
    if (t.id === 'precos' && valores.item === undefined && valores.produto === undefined) erros.push('Informe o item ou o produto');
    if (t.id === 'lojas' && valores.loja === 'outra' && valores.loja_nome === undefined) erros.push('Loja "outra": informe o nome da loja');
    if (typeof valores.ip === 'string' && typeof valores.vlan === 'number' && !valores.ip.startsWith(`192.168.${valores.vlan}.`)) {
      avisos.push(`IP ${valores.ip} fora da faixa 192.168.${valores.vlan}.0/24 (convenção: o número da VLAN no terceiro número)`);
    }

    const atual = existentes.get(chave);
    const mudancas: Mudanca[] = [];
    if (atual) {
      for (const c of t.campos) {
        if (valores[c.col] === undefined || t.chave.includes(c.col)) continue;
        if (!igual(atual[c.col], valores[c.col])) mudancas.push({ col: c.col, rotulo: c.rotulo, antes: atual[c.col], depois: valores[c.col] });
      }
    } else {
      for (const c of t.campos) if (valores[c.col] === undefined && c.padrao !== undefined) valores[c.col] = c.padrao;
      for (const c of t.campos) if (c.obrigatorio && valores[c.col] === undefined && !erros.some((e) => e.startsWith(c.rotulo))) erros.push(`${c.rotulo} é obrigatório para criar`);
    }

    const situacao: Situacao = erros.length ? 'erro' : !atual ? 'novo' : mudancas.length ? 'atualiza' : 'igual';
    saida.push({ tabela: t.id, numero: l.numero, chave, situacao, valores, mudancas, erros, avisos, incluir: situacao === 'novo' || situacao === 'atualiza', celulas: l.celulas });
  }
  return saida;
}

export interface Resumo { novos: number; atualizacoes: number; iguais: number; erros: number; avisos: number }
export function resumir(linhas: LinhaConferida[]): Resumo {
  return {
    novos: linhas.filter((l) => l.situacao === 'novo').length,
    atualizacoes: linhas.filter((l) => l.situacao === 'atualiza').length,
    iguais: linhas.filter((l) => l.situacao === 'igual').length,
    erros: linhas.filter((l) => l.situacao === 'erro').length,
    avisos: linhas.filter((l) => l.avisos.length).length,
  };
}

/** Arquivo .md só com as linhas com erro (coluna "erro" no fim), para corrigir na IA e reenviar. */
export function linhasComErro(modelo: string, tabelas: Tabela[], linhas: LinhaConferida[]): string {
  const partes = ['---', `modelo: ${modelo}`, 'versao: 1', '---', ''];
  for (const t of tabelas) {
    const ls = linhas.filter((l) => l.tabela === t.id && l.situacao === 'erro');
    if (!ls.length) continue;
    const cols = [...t.campos.map((c) => c.col), 'erro'];
    partes.push(`# ${t.titulo}`, '', `| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`);
    for (const l of ls) partes.push(`| ${[...t.campos.map((c) => l.celulas[c.col] ?? ''), l.erros.join('; ')].map((v) => v.replace(/\|/g, '/')).join(' | ')} |`);
    partes.push('');
  }
  return partes.join('\n');
}
