-- supabase/migrations/002_pg_cron_setup.sql
-- Setup pg_cron para sincronização automática com Mercado Livre

-- Habilitar extensões necessárias (pg_cron já vem habilitado no Supabase)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- =====================================================
-- IMPORTANTE: Execute este SQL no SQL Editor do Supabase
-- após fazer deploy das Edge Functions
-- =====================================================

-- Agendar sincronização a cada 5 minutos
-- Substitua YOUR_PROJECT_REF pelo seu project ref do Supabase
-- Exemplo: abcdefghijklmnop

/*
-- Para configurar o cron job, execute no SQL Editor:

SELECT cron.schedule(
  'ml-sync-every-5min',                    -- Nome do job
  '*/5 * * * *',                            -- A cada 5 minutos
  $$
  SELECT
    net.http_post(
      url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/sync-ml-orders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);

-- Para verificar jobs agendados:
SELECT * FROM cron.job;

-- Para ver histórico de execuções:
SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;

-- Para remover um job:
SELECT cron.unschedule('ml-sync-every-5min');

-- Para pausar temporariamente:
UPDATE cron.job SET active = false WHERE jobname = 'ml-sync-every-5min';

-- Para reativar:
UPDATE cron.job SET active = true WHERE jobname = 'ml-sync-every-5min';

*/

-- =====================================================
-- ALTERNATIVA: Chamar via URL externa (sem service_role_key)
-- Use esta opção se preferir não expor a service_role_key
-- =====================================================

/*
-- Opção com anon key (requer que a função aceite anon key):

SELECT cron.schedule(
  'ml-sync-every-5min',
  '*/5 * * * *',
  $$
  SELECT
    net.http_post(
      url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/sync-ml-orders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer YOUR_ANON_KEY_HERE'
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);

*/

-- =====================================================
-- Tabela para log de sincronizações (opcional)
-- =====================================================

CREATE TABLE IF NOT EXISTS sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sync_type TEXT NOT NULL DEFAULT 'ml_orders',
  status TEXT NOT NULL, -- 'success', 'error', 'partial'
  orders_found INTEGER DEFAULT 0,
  orders_synced INTEGER DEFAULT 0,
  orders_skipped INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Index para buscar logs recentes
CREATE INDEX idx_sync_logs_started_at ON sync_logs(started_at DESC);

-- Limpar logs antigos (manter apenas últimos 30 dias)
-- Execute manualmente ou agende com cron
/*
DELETE FROM sync_logs WHERE started_at < NOW() - INTERVAL '30 days';
*/
