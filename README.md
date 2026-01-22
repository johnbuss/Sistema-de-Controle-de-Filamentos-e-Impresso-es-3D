# 3DSync Next - Sistema de Controle de Filamentos e Impressões 3D

Sistema moderno de controle de filamentos, impressões 3D e integração com Mercado Livre, construído com Next.js, TypeScript, Tailwind CSS e Supabase.

## Tecnologias

- **Next.js 16** - Framework React com App Router
- **TypeScript** - Tipagem estática
- **Tailwind CSS 4** - Estilização utilitária
- **Supabase** - Banco de dados PostgreSQL com real-time e autenticação
- **Mercado Livre API** - Integração para sincronização de pedidos

## Funcionalidades

- Cadastro de filamentos (cor, material, marca, preço/kg, estoque)
- Cadastro de produtos 3D (SKU, nome, cor padrão, custo, prioridade, tempo de impressão)
- Registro de vendas (manual e via integração ML)
- Fila de impressão com priorização inteligente (prioridade → prazo → tempo)
- Registro de impressões (tempo, gramas, custo de energia)
- Dashboard com KPIs e faturamento (bruto, líquido, taxas)
- Relatórios financeiros e de produção com exportação CSV
- Configurações do sistema (tema, sync, prioridades)
- Sincronização automática com Mercado Livre

## Instalação

1. Clone o repositório:
```bash
git clone <url-do-repositorio>
cd 3dsync-next
```

2. Instale as dependências:
```bash
npm install
```

3. Configure as variáveis de ambiente:

Crie um arquivo `.env.local` na raiz do projeto com as seguintes variáveis:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key

# Mercado Livre OAuth
ML_ACCESS_TOKEN=seu-access-token
ML_CLIENT_ID=seu-client-id
ML_CLIENT_SECRET=seu-client-secret
ML_REDIRECT_URI=http://localhost:3000/api/ml-callback

# CORS (opcional)
ALLOWED_ORIGINS=http://localhost:3000
```

4. Configure o Supabase:

   a. Crie um projeto no [Supabase](https://supabase.com)

   b. Execute a migration SQL em `supabase/migrations/001_initial_schema.sql`

   c. Copie a URL e ANON KEY do projeto para o `.env.local`

5. Execute o projeto em modo de desenvolvimento:
```bash
npm run dev
```

6. Abra [http://localhost:3000](http://localhost:3000) no navegador.

## Estrutura do Projeto

```
3dsync-next/
├── app/
│   ├── api/
│   │   ├── ml-sync/          # Sincronização com ML
│   │   └── ml-billing/       # Faturamento ML
│   ├── configuracoes/        # Página de configurações
│   ├── relatorios/           # Página de relatórios
│   ├── producao/             # Kanban de produção
│   ├── pedidos/              # Lista de pedidos
│   ├── cadastros/
│   │   ├── filamentos/       # Cadastro de filamentos
│   │   └── produtos/         # Cadastro de produtos
│   ├── layout.tsx            # Layout principal
│   └── page.tsx              # Dashboard
├── components/
│   ├── layout/
│   │   └── app-sidebar.tsx   # Menu lateral
│   ├── sections/
│   │   ├── VendasSection.tsx # Seção de vendas
│   │   └── ProdutosSection.tsx # Seção de produtos
│   └── ui/                   # Componentes UI (Button, Card, etc.)
├── hooks/
│   ├── useOrders.ts          # Hook de pedidos
│   ├── useFilaments.ts       # Hook de filamentos
│   ├── useProducts.ts        # Hook de produtos
│   ├── usePrints.ts          # Hook de impressões
│   └── useSettings.ts        # Hook de configurações
├── lib/
│   ├── supabase/
│   │   ├── client.ts         # Cliente Supabase (browser)
│   │   ├── server.ts         # Cliente Supabase (server)
│   │   └── types.ts          # Tipos do banco
│   └── utils.ts              # Utilitários
├── supabase/
│   └── migrations/           # Migrações SQL
├── types/
│   └── index.ts              # Tipos TypeScript
└── .env.local                # Variáveis de ambiente (não versionado)
```

## Supabase

### Tabelas do Banco

- **products**: Produtos cadastrados (SKU, nome, prioridade, tempo de impressão)
- **orders**: Pedidos/Vendas sincronizados do ML
- **filaments**: Filamentos em estoque
- **printers**: Impressoras cadastradas
- **prints**: Registro de impressões realizadas
- **settings**: Configurações do sistema

### Real-time

O sistema utiliza Supabase Realtime para atualizar automaticamente:
- Lista de pedidos
- Fila de produção (Kanban)
- Estoque de filamentos
- Configurações

### Migrações

Para aplicar novas migrações:
```bash
# Via Supabase CLI
supabase db push

# Ou execute manualmente no SQL Editor do Supabase Dashboard
```

## Integração com Mercado Livre

### Obtendo Access Token

1. Acesse o [Portal de Desenvolvedores do Mercado Livre](https://developers.mercadolivre.com.br/)
2. Crie uma aplicação
3. Configure o redirect URI para: `http://localhost:3000/api/ml-callback`
4. Obtenha o Client ID e Client Secret
5. Use o fluxo OAuth para obter o access token

### Sincronização de Pedidos

A sincronização pode ser:
- **Manual**: Clique em "Sincronizar" na página de configurações ou pedidos
- **Automática**: Via Edge Functions + pg_cron (veja abaixo)

## Edge Functions

O sistema usa Edge Functions do Supabase para sincronização automática:

### Funções Disponíveis

| Função | Descrição |
|--------|-----------|
| `sync-ml-orders` | Sincroniza pedidos do ML (chamada pelo pg_cron) |
| `get-ml-billing` | Busca dados de faturamento do ML |

### Deploy das Edge Functions

1. Instale o Supabase CLI:
```bash
npm install -g supabase
```

2. Faça login:
```bash
supabase login
```

3. Link com seu projeto:
```bash
supabase link --project-ref YOUR_PROJECT_REF
```

4. Configure os secrets (variáveis de ambiente das Edge Functions):
```bash
supabase secrets set ML_CLIENT_ID=seu-client-id
supabase secrets set ML_CLIENT_SECRET=seu-client-secret
supabase secrets set ML_REFRESH_TOKEN=seu-refresh-token
```

5. Deploy das funções:
```bash
supabase functions deploy sync-ml-orders
supabase functions deploy get-ml-billing
```

### Configurar Sincronização Automática (pg_cron)

Após fazer deploy das Edge Functions, configure o pg_cron no SQL Editor do Supabase:

```sql
-- Agendar sincronização a cada 5 minutos
SELECT cron.schedule(
  'ml-sync-every-5min',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/sync-ml-orders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY'
    ),
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

Para verificar se está funcionando:
```sql
-- Ver jobs agendados
SELECT * FROM cron.job;

-- Ver histórico de execuções
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
```

## Deploy

### Vercel (Frontend)

1. Faça push do código para o GitHub
2. Importe o projeto na [Vercel](https://vercel.com)
3. Configure as variáveis de ambiente
4. Deploy automático!

### Supabase (Backend)

1. Crie um projeto no [Supabase](https://supabase.com)
2. Execute as migrations SQL
3. Deploy das Edge Functions (veja acima)
4. Configure pg_cron para sync automático

## Scripts

```bash
npm run dev      # Desenvolvimento
npm run build    # Build de produção
npm run start    # Iniciar servidor de produção
npm run lint     # Verificar linting
```

## Licença

MIT

## Autor

Sistema desenvolvido para controle de operações 3D da Langeloh.
