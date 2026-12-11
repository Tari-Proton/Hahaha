const MISTRAL_URL = 'https://api.mistral.ai/v1/chat/completions'
const ALLOWED_PATH = '/v1/chat/completions'
const FALLBACK_ORIGIN = 'https://tari-proton.github.io/Hahaha'

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || FALLBACK_ORIGIN
    const origin = request.headers.get('Origin') || ''
    if (origin !== allowedOrigin) {
      return new Response('Forbidden', { status: 403 })
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': allowedOrigin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      })
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 })
    }

    const url = new URL(request.url)
    if (url.pathname !== ALLOWED_PATH) {
      return new Response('Not Found', { status: 404 })
    }

    const upstream = await fetch(MISTRAL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: request.headers.get('Authorization') || '',
      },
      body: request.body,
    })

    const headers = new Headers(upstream.headers)
    headers.set('Access-Control-Allow-Origin', allowedOrigin)
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    return new Response(upstream.body, { status: upstream.status, headers })
  },
}
