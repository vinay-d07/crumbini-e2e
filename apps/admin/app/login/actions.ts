'use server'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { logIn } from '@crumbini/db'
import { SESSION_COOKIE } from '@/lib/auth'
import { text } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

export async function signIn(_previous: FormState, data: FormData): Promise<FormState> {
  const forwarded = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
  let result
  try {
    result = await logIn({
      email: text(data, 'email'),
      password: text(data, 'password'),
      address: forwarded || 'local',
    })
  } catch (error) {
    console.error(error)
    return { error: 'Sign-in is unavailable. Check the database connection and settings.' }
  }
  if (!result.ok) {
    return {
      error: result.reason === 'too_many'
        ? 'Too many attempts. Wait 15 minutes, then try again.'
        : 'Check your email and password, then try again.',
    }
  }
  ;(await cookies()).set(SESSION_COOKIE, result.token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: result.expiresAt,
  })
  redirect('/')
}
