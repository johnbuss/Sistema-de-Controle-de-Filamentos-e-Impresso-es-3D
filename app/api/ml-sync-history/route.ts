// app/api/ml-sync-history/route.ts
// Sincroniza TODOS os pedidos da história do Mercado Livre
// ATENÇÃO: Este endpoint deve ser chamado manualmente apenas uma vez!

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getValidAccessToken } from '@/lib/ml-token'

function getSupabaseClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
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

function extractColor(order: MLOrder): string {
  const item = order.order_items?.[0]
  const colorAttr = item?.item?.variation_attributes?.find(
    (attr) => attr.name.toLowerCase() === 'cor'
  )
  return colorAttr?.value_name || ''
}

function extractShippingDeadline(order: MLOrder): string | null {
  if (order.shipping?.date_first_printed) {
    const deadline = new Date(order.shipping.date_first_printed)
    deadline.setDate(deadline.getDate() + 2)
    return deadline.toISOString()
  }
  return null
}

export async function POST() {
  try {
    const supabase = getSupabaseClient()
    const accessToken = await getValidAccessToken()

    // Buscar informações do usuário
    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()

    // Buscar TODOS os pedidos (sem filtro de data)
    const ordersUrl = new URL('https://api.mercadolibre.com/orders/search')
    ordersUrl.searchParams.set('seller', user.id)
    ordersUrl.searchParams.set('sort', 'date_desc')
    ordersUrl.searchParams.set('limit', '50')

    let allOrders: MLOrder[] = []
    let offset = 0
    let hasMore = true
    let totalFetched = 0

    // Buscar todos os pedidos (limite de 10000 para evitar problemas)
    while (hasMore && offset < 10000) {
      ordersUrl.searchParams.set('offset', String(offset))

      const ordersRes = await fetch(ordersUrl.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!ordersRes.ok) {
        const errorText = await ordersRes.text()
        console.error(`ML API error at offset ${offset}:`, errorText)
        break
      }

      const data = await ordersRes.json()
      const orders = data.results || []

      allOrders = [...allOrders, ...orders]
      totalFetched += orders.length
      hasMore = orders.length === 50
      offset += 50

      // Log progress
      console.log(`Fetched ${totalFetched} orders so far...`)
    }

    console.log(`Total orders fetched: ${allOrders.length}`)

    let synced = 0
    let skipped = 0
    let errors: string[] = []

    // Processar em lotes de 50 para não sobrecarregar
    for (let i = 0; i < allOrders.length; i++) {
      const mlOrder = allOrders[i]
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

      // Log progress a cada 100 pedidos
      if ((i + 1) % 100 === 0) {
        console.log(`Processed ${i + 1}/${allOrders.length} orders...`)
      }
    }

    // Registrar log da sincronização
    await supabase.from('settings').upsert({
      key: 'last_full_sync',
      value: {
        timestamp: new Date().toISOString(),
        total_found: allOrders.length,
        synced,
        skipped,
        errors: errors.slice(0, 10),
      },
    })

    return NextResponse.json({
      success: true,
      total_found: allOrders.length,
      total_synced: synced,
      total_skipped: skipped,
      errors_count: errors.length,
      errors_sample: errors.slice(0, 5),
      message: `Synced ${synced} orders from complete Mercado Livre history`,
    })
  } catch (error) {
    console.error('Full history sync error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET retorna instruções
export async function GET() {
  return NextResponse.json({
    message: 'Este endpoint sincroniza TODOS os pedidos do histórico do Mercado Livre.',
    warning: 'Use apenas uma vez! Pode demorar vários minutos dependendo do volume de pedidos.',
    usage: 'Faça uma requisição POST para iniciar a sincronização.',
    curl: 'curl -X POST http://localhost:3000/api/ml-sync-history',
  })
}
