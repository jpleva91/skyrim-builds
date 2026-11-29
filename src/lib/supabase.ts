import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Null until the two VITE_SUPABASE_* values are set; the app then runs on local saves only. */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } }) : null

export type Provider = 'github' | 'google' | 'discord'

export const PROVIDERS: Provider[] = ((import.meta.env.VITE_AUTH_PROVIDERS as string | undefined) ?? 'github,google')
  .split(',')
  .map((p) => p.trim())
  .filter((p): p is Provider => p === 'github' || p === 'google' || p === 'discord')

export const PROVIDER_LABEL: Record<Provider, string> = { github: 'GitHub', google: 'Google', discord: 'Discord' }

export function redirectUrl(): string {
  return window.location.origin + import.meta.env.BASE_URL
}
