# Stitch — Telas de entrada do Homelab (箱庭 Hakoniwa)

Cole este arquivo inteiro no Google Stitch (modo Web, desktop + celular). Gere as **5 telas** da seção 4.
Depois exporte cada tela (HTML + PNG) e suba no Google Drive numa pasta chamada **"Stitch - Login Homelab"**.

---

## 1. O que é o sistema

**Homelab** (nome japonês: **箱庭 Hakoniwa**, "jardim em miniatura dentro de uma caixa") é um sistema web pessoal
para planejar e montar servidores domésticos (homelab) — para o dono e para clientes dele.
Ele organiza: lista de compras por etapa, preços coletados automaticamente nas lojas, a rede, o rack e o guia do projeto.

- Quem entra: o **dono** (administrador) e **clientes convidados** por ele (veem só os projetos compartilhados).
- **Não existe cadastro aberto.** Não desenhe "Criar conta" nem login com Google/Apple.
- Idioma: **português do Brasil** em todos os textos.

## 2. Linguagem visual (obrigatória — é a mesma do resto do sistema)

Conceito: **caderno de engenharia japonês** — papel washi quadriculado, tinta índigo, carimbo (hanko) vermelhão,
desenhos técnicos em linhas finas. Calmo, organizado, artesanal e técnico ao mesmo tempo. Nada de neon, gradiente
roxo, glassmorphism ou ilustração 3D genérica.

### Cores
| Papel | Hex |
|---|---|
| Índigo principal (botões, links) | `#2C4A8A` |
| Índigo ao passar o mouse | `#223A6E` |
| Capa índigo escura (painel lateral) | `#1F3566` |
| Índigo mais escuro (títulos) | `#14254D` |
| Azul claro (fundos de destaque, chips) | `#DDE5F7` |
| Papel washi (fundo) | `#F6F3EC` |
| Página do caderno (cartões) | `#FBF8F1` |
| Branco | `#FFFFFF` |
| Borda "silte" | `#D9D3C7` |
| Texto | `#1D232B` |
| Texto secundário | `#5B6876` |
| Vermelhão do carimbo (shu) | `#C8553D` |
| Fundo do carimbo | `#FBE3DC` |
| Ouro (detalhe pequeno) | `#DFB15B` |
| Erro | `#B3261E` sobre `#FBE0DD` |
| Sucesso | `#2F7D4F` sobre `#DCEFE2` |

### Tipografia
- Títulos: **Literata** (serifada, 600), itálico para frases poéticas.
- Texto e botões: **Plus Jakarta Sans** (400–700).
- Rótulos pequenos em CAIXA ALTA espaçada: **JetBrains Mono** 10–11 px, letter-spacing 0.14em.
- Kanji 箱庭 em Literata/Noto Serif JP, grande.

### Texturas e elementos
- **Fundo washi**: cor `#F6F3EC` com pontos índigo muito leves a cada 24 px e linhas finas `#D9D3C7` (35% de opacidade) a cada 48 px, como papel milimetrado.
- **Grade isométrica** leve (linhas a 30° e 150°) sobre a capa índigo.
- **Hanko** (carimbo): retângulo pequeno com borda vermelhão de 2 px, cantos de 4 px, texto 箱庭 dentro, levemente girado (−6°), com uma borda tracejada interna fina.
- Ícones: **Material Symbols Outlined** (dns, mail, key, visibility, arrow_forward, mark_email_read, lock).
- Desenho técnico em **linhas brancas finas** (opacidade 35–40%): um rack 19" com 6 equipamentos, cada um com 8 portas e um LED (verde `#7FD1A4`, vermelhão, ouro), e dois cabos curvos tracejados saindo do rack.
- Cantos: cartões 16 px, campos 12 px, botões totalmente arredondados (pílula).
- Sombra dos cartões: suave, azulada (`0 24px 60px -30px rgba(20,37,77,0.45)`).

## 3. Estrutura da tela de entrada (desktop 1360×820)

Duas colunas:

**Esquerda — capa (≈52%)**, fundo `#1F3566` com grade isométrica e um 箱 gigante quase invisível (4% de opacidade) cortado no canto superior direito.
1. Topo: círculo com ícone `dns` + "HAKONIWA" (mono, pequeno) e "Homelab" (Literata).
2. Centro: **箱庭** enorme em branco; ao lado, um carimbo vertical vermelhão com "はこにわ".
3. Frase em Literata itálico, branco 80%: *"O jardim em miniatura do seu servidor: compras por etapa, preços que se acompanham sozinhos, a rede e o guia do projeto num lugar só."*
4. Desenho do rack em linhas finas (seção 2).
5. Rodapé mono: "RACK · REDE · ENERGIA · PREÇOS".

**Direita — formulário**, fundo washi, cartão central de 400 px na cor `#FBF8F1` com borda `#D9D3C7`:
- Carimbo 箱庭 pendurado no canto superior direito do cartão.
- Rótulo vermelhão "ENTRADA", título "Bem-vindo de volta", subtítulo "Entre para abrir seus projetos."
- Campo **E-mail** (ícone mail) e campo **Senha** (ícone key + olho para mostrar/esconder). Campos brancos, borda silte, foco com borda índigo e halo leve.
- Link à direita "Esqueci a senha".
- Botão pílula índigo de largura total: "Entrar →".
- Abaixo do cartão, texto pequeno: "Acesso por convite. Se você é cliente, use o link que chegou no seu e-mail para criar a senha."

**Celular (390×844)**: a capa vira um cabeçalho de ~340 px (sem o rack e sem o rodapé), e o cartão vem logo abaixo, ocupando a largura com 20 px de margem.

## 4. Telas para gerar

1. **Entrada — desktop** (como descrito acima).
2. **Entrada — celular**.
3. **Entrada com erro** (celular): faixa de erro dentro do cartão, acima do botão — "E-mail ou senha não conferem." (fundo `#FBE0DD`, texto `#B3261E`); a borda do campo senha em vermelho.
4. **Link de senha enviado** (celular): no lugar do formulário, um bloco azul claro `#DDE5F7` com ícone `mark_email_read`, "Link enviado", "Mandamos um link para voce@email.com criar uma senha nova." e o link "Voltar para a entrada".
5. **Criar sua senha** (desktop e celular — tela que o cliente vê ao abrir o convite ou o link de "esqueci a senha"): mesma capa; no cartão, rótulo "CONVITE", título "Crie sua senha", campos "Nova senha" e "Repita a senha", dica "Pelo menos 8 caracteres", botão "Salvar e entrar". Estado de sucesso: ícone de check verde e "Senha criada. Abrindo seus projetos…".

## 5. Regras

- Não inventar marca, logotipo ou mascote; o símbolo é o kanji 箱庭 + o carimbo.
- Sem "Criar conta", sem login social, sem "Lembrar de mim".
- Contraste AA nos textos; alvo de toque mínimo de 44 px no celular.
- Exportar com os nomes: `01-entrada-desktop`, `02-entrada-celular`, `03-entrada-erro`, `04-link-enviado`, `05-criar-senha-desktop`, `05-criar-senha-celular`.
