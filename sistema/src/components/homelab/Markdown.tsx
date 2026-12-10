'use client';

// Homelab (nov8) — leitor de Markdown leve para o Guia (sem HTML cru: tudo vira React).
// Cobre o que o export do Claude Docs gera: títulos ###/####, parágrafos, listas (com
// subitens), tabelas, citações, blocos de código, **negrito**, *itálico*, `código`, links
// e os escapes \~ \_ \* \[ \]. Figuras: ![legenda](hl-img:caminho) vira imagem (o caminho é resolvido
// pela página, com URL assinada do Storage); o que não tem imagem vira um aviso discreto.
// Variante "livro": serifa, texto justificado, capitular, tabelas zebradas e citações como dica.

import { Fragment, type ReactNode } from 'react';

const ESCAPE = /\\([\\`*_{}[\]()#+\-.!~|>])/g;
const desescapar = (s: string) => s.replace(ESCAPE, '$1').replace(/&#91;/g, '[').replace(/&#93;/g, ']').replace(/&amp;/g, '&');

function marcar(s: string, termo: string | undefined, chave: string): ReactNode {
  if (!termo || termo.length < 2) return s;
  const re = new RegExp(`(${termo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const partes = s.split(re);
  if (partes.length === 1) return s;
  return partes.map((p, i) => (i % 2 ? <mark key={`${chave}m${i}`} className="bg-hl-shu-container text-hl-on-surface rounded px-0.5">{p}</mark> : p));
}

function inline(texto: string, chave = 'i', termo?: string): ReactNode[] {
  // Protege escapes antes de procurar marcações.
  const t = texto.replace(ESCAPE, (_, c: string) => `\u0000${c.charCodeAt(0)}\u0000`);
  const volta = (s: string) => desescapar(s.replace(/\u0000(\d+)\u0000/g, (_, n: string) => String.fromCharCode(Number(n))));
  const vt = (s: string, k: string) => marcar(volta(s), termo, k);
  const re = /(`[^`]+`)|\*\*([^*]+?)\*\*|(?<![\w*])\*([^*\n]+?)\*(?![\w*])|\[([^\]]+)\]\(<?([^)\s>]+)>?\)/g;
  const out: ReactNode[] = [];
  let ultimo = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(t))) {
    if (m.index > ultimo) out.push(<Fragment key={`${chave}-t${n}`}>{vt(t.slice(ultimo, m.index), `${chave}-t${n}`)}</Fragment>);
    const k = `${chave}-${n++}`;
    if (m[1]) out.push(<code key={k} className="px-1 py-0.5 rounded bg-hl-surface-low text-[0.9em]">{volta(m[1].slice(1, -1))}</code>);
    else if (m[2]) out.push(<strong key={k} className="font-semibold text-hl-on-surface">{inline(m[2], k, termo)}</strong>);
    else if (m[3]) out.push(<em key={k}>{inline(m[3], k, termo)}</em>);
    else if (m[4]) {
      const href = volta(m[5]);
      const seguro = /^(https?:|#|\/)/.test(href);
      out.push(seguro
        ? <a key={k} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="text-hl-primary underline decoration-hl-primary/40 underline-offset-2 hover:decoration-hl-primary">{inline(m[4], k, termo)}</a>
        : <span key={k}>{inline(m[4], k, termo)}</span>);
    }
    ultimo = re.lastIndex;
  }
  if (ultimo < t.length) out.push(<Fragment key={`${chave}-fim`}>{vt(t.slice(ultimo), `${chave}-fim`)}</Fragment>);
  return out;
}

type Bloco =
  | { t: 'h'; nivel: number; texto: string }
  | { t: 'p'; texto: string }
  | { t: 'lista'; ordenada: boolean; itens: { texto: string; nivel: number }[] }
  | { t: 'tabela'; cab: string[]; linhas: string[][] }
  | { t: 'cit'; texto: string }
  | { t: 'cod'; texto: string }
  | { t: 'fig'; texto: string }
  | { t: 'img'; legenda: string; src: string };

const celulas = (l: string) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim());

function blocos(md: string): Bloco[] {
  const ls = md.replace(/\r\n/g, '\n').split('\n');
  const out: Bloco[] = [];
  let i = 0;
  while (i < ls.length) {
    const l = ls[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < ls.length && !ls[i].startsWith('```')) buf.push(ls[i++]);
      i++;
      out.push({ t: 'cod', texto: buf.join('\n') });
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (h) { out.push({ t: 'h', nivel: h[1].length, texto: h[2] }); i++; continue; }
    const img = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l);
    if (img) { out.push({ t: 'img', legenda: desescapar(img[1]), src: img[2] }); i++; continue; }
    if (/^\s*&#91;(image|embedded content)/i.test(l)) { out.push({ t: 'fig', texto: desescapar(l).replace(/^\[|\]$/g, '').trim() }); i++; continue; }
    if (l.trim().startsWith('|') && i + 1 < ls.length && /^\s*\|?\s*:?-{3,}/.test(ls[i + 1])) {
      const cab = celulas(l);
      i += 2;
      const linhas: string[][] = [];
      while (i < ls.length && ls[i].trim().startsWith('|')) linhas.push(celulas(ls[i++]));
      out.push({ t: 'tabela', cab, linhas });
      continue;
    }
    if (/^\s*>/.test(l)) {
      const buf: string[] = [];
      while (i < ls.length && /^\s*>/.test(ls[i])) buf.push(ls[i++].replace(/^\s*>\s?/, ''));
      out.push({ t: 'cit', texto: buf.join(' ') });
      continue;
    }
    const li = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(l);
    if (li) {
      const ordenada = /\d/.test(li[2]);
      const itens: { texto: string; nivel: number }[] = [];
      while (i < ls.length) {
        const m = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(ls[i]);
        if (m) { itens.push({ texto: m[3].replace(/^\[[ x]\]\s*/, ''), nivel: Math.floor(m[1].length / 2) }); i++; continue; }
        if (ls[i].trim() && /^\s{2,}/.test(ls[i]) && itens.length) { itens[itens.length - 1].texto += ' ' + ls[i].trim(); i++; continue; }
        break;
      }
      out.push({ t: 'lista', ordenada, itens });
      continue;
    }
    const buf: string[] = [];
    while (i < ls.length && ls[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+\.)\s)/.test(ls[i]) && !ls[i].trim().startsWith('|')) buf.push(ls[i++].trim());
    if (!buf.length) { buf.push(ls[i++].trim()); }
    out.push({ t: 'p', texto: buf.join(' ') });
  }
  return out;
}

export type VarianteMd = 'padrao' | 'livro';

export function Markdown({ texto, destaque, variante = 'padrao', capitular, imagem }: {
  texto: string;
  destaque?: string;
  variante?: VarianteMd;
  /** Primeira letra do primeiro parágrafo em capitular vermelhão (abertura de capítulo). */
  capitular?: boolean;
  /** Resolve "hl-img:caminho" para uma URL (assinada) já carregada. */
  imagem?: (src: string) => string | undefined;
}) {
  const bs = blocos(texto);
  const livro = variante === 'livro';
  const primeiroP = capitular ? bs.findIndex((b) => b.t === 'p') : -1;
  const inl = (s: string, k: string) => inline(s, k, destaque);
  return (
    <div className={livro
      ? 'space-y-3 font-hl-serif text-[15px] leading-[1.68] text-[#242b35] [text-align:justify] [hyphens:auto]'
      : 'space-y-3 text-[15px] leading-relaxed text-hl-on-surface'}>
      {bs.map((b, k) => {
        switch (b.t) {
          case 'h': {
            const cls = livro
              ? (b.nivel <= 3 ? 'font-hl-serif text-[19px] font-semibold text-hl-on-surface mt-6 [text-align:left] break-after-avoid' : 'font-hl-sans text-[11px] font-extrabold uppercase tracking-[0.12em] text-hl-primary mt-5 [text-align:left] break-after-avoid')
              : (b.nivel <= 3 ? 'text-lg font-extrabold mt-5' : 'text-base font-bold mt-4');
            return <h3 key={k} className={cls}>{inl(b.texto, `h${k}`)}</h3>;
          }
          case 'p':
            return (
              <p key={k} className={k === primeiroP ? 'first-letter:float-left first-letter:font-hl-serif first-letter:text-[3.4em] first-letter:leading-[0.82] first-letter:font-semibold first-letter:text-hl-shu first-letter:mr-2 first-letter:mt-1' : undefined}>
                {inl(b.texto, `p${k}`)}
              </p>
            );
          case 'cit':
            return livro ? (
              <aside key={k} className="break-inside-avoid flex items-start gap-3 rounded-xl border border-[#c6d4ee] bg-[#eef2fa] p-3.5 font-hl-sans text-xs text-[#28385e] shadow-[0_1px_2px_rgba(44,74,138,0.05)] [text-align:left]">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-hl-primary" aria-hidden>tips_and_updates</span>
                <div className="space-y-0.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-[#103473]">Dica</span>
                  <p className="leading-relaxed text-[#2a3c63]">{inl(b.texto, `q${k}`)}</p>
                </div>
              </aside>
            ) : <blockquote key={k} className="border-l-4 border-hl-primary-container pl-3 text-hl-on-surface-variant">{inl(b.texto, `q${k}`)}</blockquote>;
          case 'cod':
            return <pre key={k} className="break-inside-avoid rounded-xl bg-hl-surface-low border border-hl-outline-variant p-3 overflow-x-auto text-[12.5px] font-mono [text-align:left]"><code>{b.texto}</code></pre>;
          case 'img': {
            const url = imagem?.(b.src) ?? (/^https?:/.test(b.src) ? b.src : undefined);
            return (
              <figure key={k} className="break-inside-avoid my-4 [text-align:center]">
                {url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={b.legenda} loading="lazy" className="mx-auto max-h-[var(--hl-img-max,46vh)] w-auto max-w-full rounded-lg border border-hl-outline-variant bg-white" />
                ) : (
                  <div className="mx-auto grid place-items-center h-32 rounded-lg border border-dashed border-hl-outline-variant text-hl-on-surface-variant">
                    <span className="material-symbols-outlined" aria-hidden>image</span>
                  </div>
                )}
                <figcaption className={livro ? 'mt-2 font-hl-serif italic text-[12px] text-[#6b675e]' : 'mt-1 text-xs text-hl-on-surface-variant'}>{b.legenda}</figcaption>
              </figure>
            );
          }
          case 'fig':
            return (
              <p key={k} className="break-inside-avoid flex items-center gap-2 rounded-xl border border-dashed border-hl-outline-variant px-3 py-2 font-hl-sans text-[12.5px] text-hl-on-surface-variant [text-align:left]">
                <span className="material-symbols-outlined text-[18px]" aria-hidden>{/embedded/i.test(b.texto) ? 'widgets' : 'image'}</span>
                <span>{/embedded/i.test(b.texto) ? 'Quadro interativo no documento original' : 'Figura no documento original'}: {b.texto.replace(/^(image|embedded content):\s*/i, '')}</span>
              </p>
            );
          case 'tabela':
            return (
              <div key={k} className={livro ? 'border-y border-hl-outline-variant font-hl-sans [text-align:left]' : 'overflow-x-auto rounded-xl border border-hl-outline-variant'}>
                <table className={livro ? 'w-full text-[12px] leading-snug border-collapse' : 'w-full text-sm border-collapse'}>
                  <thead className={livro ? 'bg-[#ebe5d8]' : 'bg-hl-surface-low'}>
                    <tr>{b.cab.map((c, j) => <th key={j} className="text-left font-bold px-2.5 py-2 align-bottom text-hl-on-surface">{inl(c, `t${k}h${j}`)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {b.linhas.map((l, r) => (
                      <tr key={r} className={`break-inside-avoid border-t border-hl-outline-variant/70 ${livro && r % 2 ? 'bg-[#f4efe4]' : livro ? 'bg-[#fcfbf7]' : ''}`}>
                        {l.map((c, j) => <td key={j} className="px-2.5 py-1.5 align-top">{inl(c, `t${k}r${r}c${j}`)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'lista': {
            const Tag = b.ordenada ? 'ol' : 'ul';
            return (
              <Tag key={k} className={`${b.ordenada ? 'list-decimal' : 'list-disc'} pl-6 space-y-1.5 marker:text-hl-shu ${livro ? '[text-align:left]' : ''}`}>
                {b.itens.map((it, j) => (
                  <li key={j} style={{ marginLeft: it.nivel * 18 }}>{inl(it.texto, `l${k}-${j}`)}</li>
                ))}
              </Tag>
            );
          }
          default:
            return <Fragment key={k} />;
        }
      })}
    </div>
  );
}
