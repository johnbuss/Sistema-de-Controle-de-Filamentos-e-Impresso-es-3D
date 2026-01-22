// app/api/ml-auth/route.ts
import { NextRequest, NextResponse } from 'next/server'

/**
 * Retorna a URL de autorização do Mercado Livre
 * Isso evita expor o CLIENT_ID no frontend
 */
export async function GET(request: NextRequest) {
  const clientId = process.env.ML_CLIENT_ID
  const redirectUri = process.env.ML_REDIRECT_URI || `${request.nextUrl.origin}/api/ml-callback`

  if (!clientId) {
    return NextResponse.json(
      { error: 'ML_CLIENT_ID não configurado' },
      { status: 500 }
    )
  }

  const authUrl = new URL('https://auth.mercadolivre.com.br/authorization')
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)

  return NextResponse.json({ auth_url: authUrl.toString() })
}
