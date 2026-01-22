// supabase/functions/sync-ml-orders/index.ts
// Edge Function para sincronização automática de pedidos do Mercado Livre
// Chamada pelo pg_cron a cada X minutos

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getValidAccessToken, extractColor, extractShippingDeadline } from '../_shared/ml-token.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface MLOrder {
  id: number
  status: string
  total_amount: number
  paid_amount: number
  date_created: string
  date_closed: string
  shipping: {
    status: string
    date_first_printed?: string
  }
  order_items: Array<{
    item: {
      id: string
      title: string
      seller_sku: string
      variation_attributes?: Array<{ name: string; value_name: string }>
    }
    quantity: number
    unit_price: number
  }>
  buyer: {
    nickname: string
  }
  shipping_cost?: number
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Criar cliente Supabase com service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Obter token válido do ML
    const accessToken = await getValidAccessToken()

    // Buscar informações do usuário
    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()

    // Buscar pedidos dos últimos 30 dias
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const ordersUrl = new URL('https://api.mercadolibre.com/orders/search')
    ordersUrl.searchParams.set('seller', user.id)
    ordersUrl.searchParams.set('order.date_created.from', thirtyDaysAgo.toISOString())
    ordersUrl.searchParams.set('sort', 'date_desc')
    ordersUrl.searchParams.set('limit', '50')

    let allOrders: MLOrder[] = []
    let offset = 0
    let hasMore = true

    // Paginar resultados (máximo 200 pedidos)
    while (hasMore && offset < 200) {
      ordersUrl.searchParams.set('offset', String(offset))

      const ordersRes = await fetch(ordersUrl.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!ordersRes.ok) throw new Error('Failed to fetch orders')

      const data = await ordersRes.json()
      allOrders = [...allOrders, ...(data.results || [])]
      hasMore = data.results?.length === 50
      offset += 50
    }

    let synced = 0
    let skipped = 0
    let errors: string[] = []

    // Processar cada pedido
    for (const mlOrder of allOrders) {
      const item = mlOrder.order_items?.[0]
      if (!item) {
        skipped++
        continue
      }

      const orderData = {
        ml_order_id: mlOrder.id,
        sku: item.item.seller_sku || `ML-${mlOrder.id}`,
        title: item.item.title,
        ml_data: {
          title: item.item.title,
          seller_sku: item.item.seller_sku,
          quantity: item.quantity,
          price: item.unit_price,
          color: extractColor(mlOrder),
          status: mlOrder.status,
          shipping_status: mlOrder.shipping?.status || '',
          buyer_nickname: mlOrder.buyer?.nickname || '',
          date_created: mlOrder.date_created,
          date_shipped: mlOrder.date_closed,
          total_amount: mlOrder.total_amount,
          paid_amount: mlOrder.paid_amount,
        },
        ml_cached_at: new Date().toISOString(),
        shipping_deadline: extractShippingDeadline(mlOrder),
      }

      const { error } = await supabase
        .from('orders')
        .upsert(orderData, { onConflict: 'ml_order_id' })

      if (error) {
        errors.push(`Order ${mlOrder.id}: ${error.message}`)
        skipped++
      } else {
        synced++
      }
    }

    // Registrar log da sincronização
    await supabase.from('settings').upsert({
      key: 'last_sync',
      value: {
        timestamp: new Date().toISOString(),
        total_found: allOrders.length,
        synced,
        skipped,
        errors: errors.slice(0, 5), // Guardar apenas os 5 primeiros erros
      },
    })

    return new Response(
      JSON.stringify({
        success: true,
        total_found: allOrders.length,
        total_synced: synced,
        total_skipped: skipped,
        errors: errors.length > 0 ? errors.slice(0, 5) : undefined,
        message: `Synced ${synced} orders from Mercado Livre`,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('ML Sync error:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
