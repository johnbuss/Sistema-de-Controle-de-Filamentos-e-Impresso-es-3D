// app/api/ml-sync/route.ts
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

export async function GET() {
  try {
    const supabase = getSupabaseClient()
    const accessToken = await getValidAccessToken()

    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()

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
        console.error('Error upserting order:', error)
        skipped++
      } else {
        synced++
      }
    }

    return NextResponse.json({
      success: true,
      total_found: allOrders.length,
      total_synced: synced,
      total_skipped: skipped,
      message: `Synced ${synced} orders from Mercado Livre`,
    })
  } catch (error) {
    console.error('ML Sync error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
