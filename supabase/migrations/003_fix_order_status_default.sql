-- supabase/migrations/003_fix_order_status_default.sql
-- Corrige o default de internal_status para NULL
-- Pedidos novos não devem ir automaticamente para a fila de impressão

-- Alterar o default para NULL (pedido não está na fila ainda)
ALTER TABLE orders
ALTER COLUMN internal_status DROP DEFAULT;

ALTER TABLE orders
ALTER COLUMN internal_status SET DEFAULT NULL;

-- Remover da fila os pedidos que foram adicionados automaticamente
-- (pedidos com status 'afazer' que não deveriam estar lá)
-- CUIDADO: Descomente apenas se quiser limpar pedidos existentes
-- UPDATE orders SET internal_status = NULL WHERE internal_status = 'afazer';
