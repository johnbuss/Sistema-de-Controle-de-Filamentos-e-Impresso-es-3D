// supabase/functions/get-ml-billing/index.ts
// Edge Function para buscar dados de billing do Mercado Livre
// Versão otimizada - não faz chamadas individuais para billing_info

import { getValidAccessToken } from '../_shared/ml-token.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface BillingPeriod {
  period_type: '30d' | 'month' | 'year'
  gross_amount: number
  net_amount: number
  ml_fees: number
  shipping_costs: number
  orders_count: number
  period_start: string
  period_end: string
}

async function fetchMLBilling(
  accessToken: string,
  userId: string,
  dateFrom: string,
  dateTo: string
): Promise<Omit<BillingPeriod, 'period_type' | 'period_start' | 'period_end'>> {
  const url = new URL('https://api.mercadolibre.com/orders/search')
  url.searchParams.set('seller', userId)
  url.searchParams.set('order.date_created.from', dateFrom)
  url.searchParams.set('order.date_created.to', dateTo)
  url.searchParams.set('limit', '50')
  url.searchParams.set('sort', 'date_desc')

  let totalGross = 0
  let totalPaid = 0
  let totalShipping = 0
  let ordersCount = 0
  let offset = 0
  let hasMore = true

  while (hasMore) {
    url.searchParams.set('offset', String(offset))

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!response.ok) {
      throw new Error(`ML API error: ${response.status}`)
    }

    const data = await response.json()
    const orders = data.results || []

    for (const order of orders) {
      if (order.status === 'cancelled') continue

      // Usar dados do próprio pedido (sem chamada extra)
      totalGross += order.total_amount || 0
      totalPaid += order.paid_amount || 0
      totalShipping += order.shipping_cost || order.shipping?.cost || 0
      ordersCount++
    }

    hasMore = orders.length === 50
    offset += 50

    // Limitar para evitar timeout
    if (offset > 1000) break
  }

  // Estimar taxas ML (~11-13% do valor bruto)
  const estimatedFees = totalGross * 0.12

  return {
    gross_amount: totalGross,
    ml_fees: estimatedFees,
    shipping_costs: totalShipping,
    net_amount: totalPaid - totalShipping,
    orders_count: ordersCount,
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Obter token válido do ML
    const accessToken = await getValidAccessToken()

    // Buscar informações do usuário
    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()
    const userId = user.id

    const now = new Date()

    // Calcular datas
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const yearStart = new Date(now.getFullYear(), 0, 1)

    // Buscar os 3 períodos em paralelo
    const [billing30d, billingMonth, billingYear] = await Promise.all([
      fetchMLBilling(accessToken, userId, thirtyDaysAgo.toISOString(), now.toISOString()),
      fetchMLBilling(accessToken, userId, monthStart.toISOString(), now.toISOString()),
      fetchMLBilling(accessToken, userId, yearStart.toISOString(), now.toISOString()),
    ])

    const periods: BillingPeriod[] = [
      {
        period_type: '30d',
        period_start: thirtyDaysAgo.toISOString(),
        period_end: now.toISOString(),
        ...billing30d,
      },
      {
        period_type: 'month',
        period_start: monthStart.toISOString(),
        period_end: now.toISOString(),
        ...billingMonth,
      },
      {
        period_type: 'year',
        period_start: yearStart.toISOString(),
        period_end: now.toISOString(),
        ...billingYear,
      },
    ]

    return new Response(
      JSON.stringify({
        periods,
        cached_at: now.toISOString(),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Billing API error:', error)

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
