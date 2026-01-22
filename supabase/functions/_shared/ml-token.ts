// supabase/functions/_shared/ml-token.ts
// Utilitário compartilhado para gerenciar tokens do Mercado Livre

interface TokenData {
  access_token: string
  refresh_token: string
  expires_at: number
}

interface MLTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  scope: string
  user_id: number
  refresh_token: string
}

/**
 * Obtém um token válido do ML, renovando se necessário
 */
export async function getValidAccessToken(): Promise<string> {
  const refreshToken = Deno.env.get('ML_REFRESH_TOKEN')
  const clientId = Deno.env.get('ML_CLIENT_ID')
  const clientSecret = Deno.env.get('ML_CLIENT_SECRET')

  if (!refreshToken || !clientId || !clientSecret) {
    throw new Error('ML credentials not configured (ML_REFRESH_TOKEN, ML_CLIENT_ID, ML_CLIENT_SECRET)')
  }

  // Sempre renovar o token para garantir que está válido
  const tokenData = await refreshAccessToken(refreshToken, clientId, clientSecret)
  return tokenData.access_token
}

/**
 * Renova o access token usando o refresh token
 */
async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<TokenData> {
  const response = await fetch('https://api.mercadolibre.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to refresh token: ${error}`)
  }

  const data: MLTokenResponse = await response.json()

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
  }
}

/**
 * Extrai a cor do pedido ML
 */
export function extractColor(order: any): string {
  const item = order.order_items?.[0]
  const colorAttr = item?.item?.variation_attributes?.find(
    (attr: any) => attr.name.toLowerCase() === 'cor'
  )
  return colorAttr?.value_name || ''
}

/**
 * Calcula o deadline de envio baseado na data de impressão
 */
export function extractShippingDeadline(order: any): string | null {
  if (order.shipping?.date_first_printed) {
    const deadline = new Date(order.shipping.date_first_printed)
    deadline.setDate(deadline.getDate() + 2) // +2 dias para envio
    return deadline.toISOString()
  }
  return null
}
