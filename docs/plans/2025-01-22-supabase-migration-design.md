# 3DSync - Redesign e Migração para Supabase

**Data:** 2025-01-22
**Status:** Aprovado

---

## Visão Geral

Migração completa do Firebase para Supabase, correção do cálculo de faturamento, implementação de busca flexível, e criação das páginas de configurações e relatórios.

---

## 1. Arquitetura

```
┌─────────────────────────────────────────────────────┐
│                    Next.js App                       │
│  (CRUD via Supabase SDK + Realtime subscriptions)   │
└─────────────────────┬───────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────┐
│                 Supabase                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │ PostgreSQL  │  │  Realtime   │  │    Auth     │  │
│  │   (dados)   │  │ (listeners) │  │  (futuro)   │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  │
│                                                      │
│  ┌─────────────────────────────────────────────────┐│
│  │ Edge Functions (só para integração ML)          ││
│  │  • sync-ml-orders (pg_cron trigger)             ││
│  │  • get-ml-billing (chamada sob demanda)         ││
│  └─────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────┘
                      │
                      ▼
            Mercado Livre API
```

### Decisões de Arquitetura

- **CRUD:** Supabase SDK direto do Next.js (sem Edge Functions)
- **Sync ML:** Edge Functions (necessário para chamadas HTTP externas + OAuth)
- **Cron:** pg_cron para sync de pedidos (a cada 5-10min)
- **Billing:** Chamada sob demanda à API do ML (sem cache via cron)

---

## 2. Modelo de Dados

### Tabela: products

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| sku | text | Unique, indexed |
| name | text | Nome do produto |
| default_priority | int | 1-3, default 3 |
| print_time_min | int | Tempo mínimo (minutos) |
| print_time_max | int | Tempo máximo (minutos) |
| default_color | text | Cor padrão |
| average_cost | decimal | Custo médio |
| stock | int | Estoque |
| is_3d | boolean | É produto 3D? |
| created_at | timestamp | |
| updated_at | timestamp | |

### Tabela: orders

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| ml_order_id | bigint | Unique, indexed |
| sku | text | Indexed (busca) |
| title | text | Indexed (busca) |
| ml_data | jsonb | Dados completos do ML |
| ml_cached_at | timestamp | |
| internal_status | enum | afazer, emimpressao, pronto, enviado |
| priority | int | 1-3 |
| shipping_deadline | timestamp | SLA do ML |
| notes | text | |
| assigned_printer_id | uuid | FK para printers |
| created_at | timestamp | |
| updated_at | timestamp | |

### Tabela: filaments

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| color | text | |
| material | text | |
| brand | text | |
| price_per_kg | decimal | |
| stock_kg | decimal | |
| purchased_kg | decimal | |
| created_at | timestamp | |
| updated_at | timestamp | |

### Tabela: printers

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| name | text | |
| model | text | |
| status | enum | disponivel, imprimindo, manutencao |
| created_at | timestamp | |
| updated_at | timestamp | |

### Tabela: prints

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| order_id | uuid | FK, nullable |
| printer_id | uuid | FK |
| product_sku | text | |
| color | text | |
| grams | decimal | |
| time_minutes | int | |
| status | enum | sucesso, erro, erro_parcial |
| energy_cost | decimal | |
| created_at | timestamp | |

### Tabela: billing_cache

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid | PK |
| period_type | enum | 30d, month, year |
| period_start | date | |
| period_end | date | |
| gross_amount | decimal | Faturamento bruto |
| net_amount | decimal | Líquido |
| ml_fees | decimal | Taxas ML |
| shipping_costs | decimal | Frete |
| orders_count | int | |
| cached_at | timestamp | |

### Tabela: settings

| Campo | Tipo | Descrição |
|-------|------|-----------|
| key | text | PK |
| value | jsonb | |
| updated_at | timestamp | |

### Índices para Busca Flexível

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_orders_sku_search ON orders USING gin(sku gin_trgm_ops);
CREATE INDEX idx_orders_title_search ON orders USING gin(title gin_trgm_ops);
```

---

## 3. Faturamento no Dashboard

### Exibição

3 cards lado a lado:
- Últimos 30 dias
- Mês atual
- Ano atual

Cada card mostra:
- Faturamento bruto
- Valor líquido
- Taxas ML (negativo)
- Frete (negativo)

### Implementação

- Next.js chama API do ML sob demanda
- Cache leve opcional para evitar rate limit
- Sem pg_cron para billing (reduz custos)

---

## 4. Página de Pedidos

### Busca Flexível

```sql
SELECT * FROM orders
WHERE sku ILIKE '%termo%'
   OR title ILIKE '%termo%'
ORDER BY created_at DESC
```

### Seleção Múltipla

- Checkbox em cada linha
- "Selecionar todos" no header
- Botão "Adicionar à fila (N selecionados)"

### Fluxo de Adicionar à Fila

1. Busca `default_priority` do produto pelo SKU
2. Atualiza `internal_status` para `afazer`
3. Define `priority` baseado no produto (ou P3 se não encontrar)
4. Pedido aparece no Kanban via Realtime

---

## 5. Cadastro de Produtos

### Novos Campos

| Campo | Tipo | UI |
|-------|------|-----|
| default_priority | int | Select: P1, P2, P3 |
| print_time_min | int | Input numérico (minutos) |
| print_time_max | int | Input numérico (minutos) |

---

## 6. Kanban

### Ordenação (dentro de cada coluna)

1. Prioridade (P1 → P2 → P3)
2. Shipping deadline (mais urgente primeiro)
3. Tempo de impressão (mais rápido primeiro, usa print_time_min)

### Card

Exibe:
- Badge de prioridade (P1 vermelho, P2 amarelo, P3 cinza)
- SKU e nome do produto
- Tempo estimado (ex: "45-60 min")
- Data limite de envio (SLA do ML)

---

## 7. Página de Configurações

**Rota:** `/configuracoes`

### Seções

1. **Mercado Livre**
   - Status de conexão
   - Conta conectada
   - Última sincronização
   - Botões: Reconectar, Sincronizar agora

2. **Aparência**
   - Tema: Claro / Escuro / Sistema

3. **Geral**
   - Custo energia (R$/kWh)
   - Prioridade padrão
   - Intervalo de sync

---

## 8. Página de Relatórios

**Rota:** `/relatorios`

### Filtro

- Seletor de período (data início e fim)

### Seção Financeira

- Cards: Bruto, Taxas ML, Frete, Líquido
- Ticket médio e total de pedidos
- Gráfico comparativo mensal (barras)

### Seção Produção

- Cards: Impressões, Tempo médio, Filamento usado, Taxa de sucesso
- Breakdown por impressora
- Gráfico de status (pie chart)

### Exportação

- CSV: Dados tabulares
- Excel: Múltiplas abas (Financeiro, Produção, Detalhado)

---

## 9. Edge Functions

### sync-ml-orders

- Trigger: pg_cron (a cada 5-10min)
- Busca pedidos novos/atualizados do ML
- Atualiza tabela `orders`
- Preserva dados internos (status, priority, notes)

### get-ml-billing

- Chamada sob demanda pelo dashboard/relatórios
- Busca dados de billing da API do ML
- Retorna bruto, líquido, taxas, frete

---

## 10. Migração

### Etapas

1. Criar projeto Supabase
2. Criar tabelas e índices
3. Migrar dados do Firebase
4. Implementar Edge Functions
5. Atualizar frontend para usar Supabase SDK
6. Configurar pg_cron
7. Remover dependências do Firebase
8. Testes e validação

---

## Decisões Tomadas

| Decisão | Escolha |
|---------|---------|
| Infraestrutura | Migração completa para Supabase |
| Cron | pg_cron (nativo PostgreSQL) |
| Billing | Chamada sob demanda (sem cron) |
| Busca | ILIKE com índice trigram |
| Campos de busca | SKU + Título |
| Adição à fila | Seleção múltipla |
| Prioridade | Herdada do cadastro de produto |
| Tempo de impressão | Range min/max |
| Ordenação Kanban | Prioridade → SLA → Tempo |
| Data para ordenação | Shipping deadline (SLA do ML) |
