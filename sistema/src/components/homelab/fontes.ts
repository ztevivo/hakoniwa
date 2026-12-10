// Fontes do Homelab, usadas só dentro de /homelab.
// - Plus Jakarta Sans com todos os pesos (o layout raiz carrega só 700 e 800; sem isso o texto normal do módulo
//   saía em negrito). Mesma fonte do desenho do Stitch.
// - Literata, a serifada dos livros (Guia, Manual, Starlink).
import { Literata, Plus_Jakarta_Sans } from 'next/font/google';

export const jakartaHl = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-hl-sans', display: 'swap', style: ['normal', 'italic'] });
export const literata = Literata({ subsets: ['latin'], variable: '--font-literata', display: 'swap', style: ['normal', 'italic'] });
