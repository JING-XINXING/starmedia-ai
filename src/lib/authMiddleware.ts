import { NextRequest } from 'next/server'
import { verifyToken, TokenPayload } from '@/lib/auth'

export function getUserId(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.replace('Bearer ', '') || null

  if (!token) {
    return null
  }

  const payload = verifyToken(token)
  return payload?.userId || null
}

export function requireAuth(request: NextRequest): string {
  const userId = getUserId(request)
  if (!userId) {
    throw new Error('Unauthorized')
  }
  return userId
}
