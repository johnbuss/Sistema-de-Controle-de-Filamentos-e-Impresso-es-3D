// app/api/ml-billing/route.ts
import { NextResponse } from 'next/server'
import { getValidAccessToken } from '@/lib/ml-token'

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

async function fetchMLBilling(accessToken: string, userId: string, dateFrom: string, dateTo: string) {
  const url = new URL(`https://api.mercadolibre.com/orders/search`)
  url.searchParams.set('seller', userId)
  url.searchParams.set('order.date_created.from', dateFrom)
  url.searchParams.set('order.date_created.to', dateTo)
  url.searchParams.set('limit', '50')
  url.searchParams.set('sort', 'date_desc')

  let totalGross = 0
  let totalFees = 0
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

      totalGross += order.total_amount || 0
      ordersCount++

      try {
        const billingRes = await fetch(
          `https://api.mercadolibre.com/orders/${order.id}/billing_info`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )

        if (billingRes.ok) {
          const billingData = await billingRes.json()
          totalFees += billingData.billing_info?.total_charges || 0
          totalShipping += billingData.billing_info?.shipping_cost || 0
        }
      } catch {
        // Ignore individual billing errors
      }
    }

    hasMore = orders.length === 50
    offset += 50

    if (offset > 500) break
  }

  return {
    gross_amount: totalGross,
    ml_fees: totalFees,
    shipping_costs: totalShipping,
    net_amount: totalGross - totalFees - totalShipping,
    orders_count: ordersCount,
  }
}

export async function GET() {
  try {
    const accessToken = await getValidAccessToken()

    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()
    const userId = user.id

    const now = new Date()
    const periods: BillingPeriod[] = []

    // Last 30 days
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const billing30d = await fetchMLBilling(
      accessToken,
      userId,
      thirtyDaysAgo.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: '30d',
      period_start: thirtyDaysAgo.toISOString(),
      period_end: now.toISOString(),
      ...billing30d,
    })

    // Current month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const billingMonth = await fetchMLBilling(
      accessToken,
      userId,
      monthStart.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: 'month',
      period_start: monthStart.toISOString(),
      period_end: now.toISOString(),
      ...billingMonth,
    })

    // Current year
    const yearStart = new Date(now.getFullYear(), 0, 1)
    const billingYear = await fetchMLBilling(
      accessToken,
      userId,
      yearStart.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: 'year',
      period_start: yearStart.toISOString(),
      period_end: now.toISOString(),
      ...billingYear,
    })

    return NextResponse.json({
      periods,
      cached_at: now.toISOString(),
    })
  } catch (error) {
    console.error('Billing API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
