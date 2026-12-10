# Homelab — sistema

Sistema web (Next.js + Supabase) para planejar um homelab: projetos, compras e preços por etapa, catálogo de
produtos e lojas, guia de estudo, rede, etiquetas, decisões e um painel de administração (`/admin`).

Os textos das lições usam um homelab de exemplo (nomes de aparelhos, IPs da rede 192.168.10.0/24 e o domínio
`exemplo.com.br`). Troque pelo seu.

## Como colocar no ar

1. **Banco.** Crie um projeto no [Supabase](https://supabase.com) e rode, em ordem, os arquivos de
   `supabase/migrations` (001 a 008) no SQL Editor, ou use `supabase db push` com a CLI.
   As migrações criam as tabelas, as regras de acesso (RLS), as rotinas agendadas (pg_cron) e o segredo da coleta
   no Vault.
2. **Endereço do app.** Depois de publicar, grave o endereço no banco para as rotinas agendadas chamarem o app:
   `insert into public.app_config (chave, valor) values ('app_url', 'https://seu-app.vercel.app');`
3. **Primeiro acesso.** Crie o seu usuário em Authentication no painel do Supabase e marque-o como administrador:
   `update public.profiles set role = 'admin' where email = 'seu@email';`
4. **Publicação.** Publique na Vercel (ou em outro host de Next.js) com a pasta `sistema` como raiz e preencha as
   variáveis abaixo. Para rodar na sua máquina, copie `.env.example` para `.env.local`, preencha e rode
   `npm install` e `npm run dev`.

## Variáveis de ambiente

Veja `.env.example`. Nunca coloque chaves no código nem no repositório.

| Variável | Para quê |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do seu projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (anon) do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço, usada só nas rotas do servidor |
| `TAVILY_API_KEY`, `SERPAPI_API_KEY` | Busca de preços nas lojas |
| `GEMINI_API_KEY` | IA que confere as ofertas (`GEMINI_MODEL` e `GEMINI_MODEL_BUSCA` são opcionais) |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` | Avisos por e-mail (opcional) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` | Avisos pelo Telegram (opcional) |
| `APP_URL` | Endereço público do app, usado nos links dos avisos |
