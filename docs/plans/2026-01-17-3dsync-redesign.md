# 3DSync - Redesign Completo

**Data:** 2026-01-17
**Status:** Aprovado

---

## Escopo do Projeto

### Bugs a Corrigir
- [ ] Paginação do Mercado Livre (migrar de offset para cursor-based)
- [ ] Persistência de tokens OAuth (atualmente em memória)
- [ ] Race conditions na paginação rápida

### Features a Completar
- [ ] Fila de Impressão (3 visualizações)
- [ ] Registro de Impressões

### Novas Features
- [ ] Analytics avançado
- [ ] Gestão de múltiplas impressoras
- [ ] Sistema de alertas/notificações

### UI/UX
- [ ] Migrar para shadcn/ui
- [ ] Estilo: Dashboard rico + Corporativo/Profissional
- [ ] Dark mode (padrão) + Light mode com toggle

---

## Arquitetura de Navegação

```
📊 Dashboard        → Visão geral com KPIs e gráficos
📦 Pedidos          → Vendas do ML
🖨️ Produção         → Fila de impressão (Kanban/Lista/Calendário)
📋 Registro         → Histórico de impressões realizadas
🎯 Impressoras      → Gestão de impressoras
📁 Cadastros        → Filamentos e Produtos (submenu)
📈 Relatórios       → Analytics avançado
⚙️ Configurações    → Integrações, alertas, preferências
```

**Header:**
- Logo + Nome do sistema
- Barra de busca global
- Ícone de notificações com badge
- Toggle dark/light mode
- Botão de sync manual do ML

---

## Páginas

### 1. Dashboard

**Layout em Grid (3 colunas):**

**Linha 1 - KPIs (cards pequenos):**
- Pedidos: Hoje | Semana | Mês
- Faturamento: Hoje | Semana | Mês
- Impressões: Em Andamento | Na Fila | Concluídas Hoje
- Métricas: Taxa de Falha (%) | Tempo Médio por Impressão

**Linha 2 - Gráficos (cards médios):**
- Gráfico de Faturamento (linha/barras, últimos 30 dias)
- Gráfico de Pedidos por Status (pizza/donut)

**Linha 3 - Listas rápidas (cards grandes):**
- Próximos da Fila (top 5 prioritários)
- Alertas Ativos
- Status das Impressoras

**Linha 4 - Consumo:**
- Filamentos Mais Usados (ranking)
- Estoque Crítico

---

### 2. Pedidos (Vendas ML)

**Header:**
- Título + contador total
- Filtros rápidos: Todos | Hoje | Pendentes | Em Produção | Enviados
- Busca por SKU, ID, comprador
- Botão "Sincronizar Agora"

**Tabela:**
| Data | Pedido | Produto | SKU | Cor | Qtd | Valor | Comprador | Status ML | Status Interno | Ações |

**Status Interno:**
- 🔴 A Fazer
- 🟡 Na Fila
- 🔵 Imprimindo
- 🟢 Pronto
- 📦 Enviado

**Ações:**
- Enviar para Fila
- Ver Detalhes
- Marcar como Enviado
- Seleção múltipla para ações em lote

**Paginação (cursor-based):**
- Itens por página: 25 | 50 | 100
- Botões Anterior/Próxima

---

### 3. Produção (Fila de Impressão)

**Header:**
- Toggle de visualização: Kanban | Lista | Calendário
- Filtros: Impressora | Prioridade | Cor
- Busca

#### Visualização Kanban (4 colunas)

| A Fazer | Imprimindo | Aguardando Retirada | Concluído |

**Card:**
- SKU + Nome
- Cor (badge colorido)
- Quantidade
- Prioridade (🔥 alta, normal, baixa)
- Impressora atribuída
- Tempo estimado

#### Visualização Lista

Tabela ordenável com drag-and-drop:
| Prioridade | Pedido | Produto | Cor | Qtd | Impressora | Status | Tempo Est. | Ações |

Destaque visual para itens urgentes não iniciados.

#### Visualização Calendário

- Calendário semanal com slots de tempo
- Arrastar jobs para agendar
- Carga de cada impressora por dia
- Conflitos destacados em vermelho

---

### 4. Registro de Impressões

**Cards de Resumo:**
- Total de Impressões
- Tempo Total de Máquina
- Filamento Consumido (kg)
- Taxa de Sucesso (%)

**Tabela:**
| Data/Hora | Pedido | Produto | Impressora | Tempo | Filamento (g) | Falhas | Ações |

**Coluna Falhas:**
- `—` quando zero
- `N falhas` em vermelho quando houver

**Modal de Registro Rápido:**
- Tempo real
- Gramas usados
- Número de falhas (0 padrão)
- Notas opcionais

---

### 5. Gestão de Impressoras

**Grid de Cards:**

```
┌─────────────────────────────────┐
│ 🖨️ Nome da Impressora           │
│ Status: 🟢 Imprimindo           │
│ ━━━━━━━━━━━━━━━━━░░░░ 67%       │
│                                 │
│ Job atual: Nome do produto      │
│ Tempo restante: ~XX min         │
│ Filamento: Material Cor         │
│                                 │
│ [Ver Fila] [Pausar] [Detalhes]  │
└─────────────────────────────────┘
```

**Status:**
- 🟢 Imprimindo
- 🔵 Livre
- 🟡 Pausada
- 🔴 Manutenção
- ⚫ Offline

**Modal de Detalhes:**
- Nome, Modelo, Marca
- Volume de impressão (X, Y, Z)
- Materiais compatíveis
- Histórico: horas, impressões, taxa de falha
- Notas de manutenção

---

### 6. Relatórios e Analytics

**Seletor de período:** Hoje | 7d | 30d | 90d | Custom

#### Financeiro
- Faturamento (linha, comparativo)
- Ticket Médio
- Lucro Estimado
- Custo por Pedido (breakdown)

#### Produção
- Volume de Impressões (barras)
- Tempo Médio por Produto
- Taxa de Falha (tendência)
- Utilização das Impressoras (%)

#### Produtos
- Mais Vendidos (top 10)
- Filamentos Mais Consumidos
- Produtos Problemáticos (maior taxa de falha)

#### Operacional
- Tempo Médio de Entrega
- Pedidos por Status (funil)
- Backlog (tendência da fila)

---

### 7. Alertas e Notificações

**Tipos de Alerta:**

| Tipo | Gatilho | Prioridade |
|------|---------|------------|
| 🔴 Estoque Crítico | Filamento abaixo do mínimo | Alta |
| 🟠 Pedido Atrasado | Pedido há +X dias sem iniciar | Alta |
| 🟡 Impressora Parada | Ociosa há +X horas | Média |
| 🔵 Impressão Finalizada | Job concluído | Baixa |
| 🟢 Sync ML | Novos pedidos | Info |

**Configuração:**
- Ativar/desativar por tipo
- Thresholds personalizáveis

---

### 8. Cadastros

#### Filamentos

**Tabela:**
| Cor | Material | Marca | Preço/kg | Estoque (g) | Mínimo (g) | Status | Ações |

**Status automático:**
- 🟢 OK
- 🟡 Baixo
- 🔴 Zerado

**Campos:**
- Cor (color picker)
- Material (PLA, PETG, ABS, etc.)
- Marca
- Preço por kg
- Estoque atual (g)
- Estoque mínimo (g)

#### Produtos

**Tabela:**
| SKU | Nome | Cor Padrão | Tempo Est. | Gramas Est. | Custo Est. | Ações |

**Campos:**
- SKU (único)
- Nome
- Cor padrão
- Tempo estimado
- Gramas estimados
- Custo estimado

---

### 9. Configurações

#### Geral
- Nome do negócio
- Tema (Dark/Light/Auto)
- Fuso horário
- Formato de data

#### Integração Mercado Livre
- Status da conexão
- Botão reconectar
- Frequência de sync (5/15/30 min)

#### Alertas
- Thresholds por tipo
- Ativar/desativar

#### Custos
- Custo energia (kWh)
- Consumo impressora (W)
- Margem padrão (%)

#### Dados
- Exportar backup
- Limpar cache ML

---

## Stack Técnica

- **Framework:** Next.js 16 (App Router)
- **UI:** shadcn/ui + Tailwind CSS
- **State:** React hooks + Context
- **Database:** Firebase Firestore
- **Auth ML:** OAuth 2.0
- **Gráficos:** Recharts ou Tremor
- **Drag-and-drop:** @dnd-kit
- **Calendário:** FullCalendar ou react-big-calendar

---

## Próximos Passos

1. Configurar shadcn/ui no projeto
2. Criar tema dark/light
3. Implementar novo layout (Sidebar + Header)
4. Migrar páginas existentes para novo design
5. Implementar features novas
6. Corrigir bugs (paginação, tokens)
