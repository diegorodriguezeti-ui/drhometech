import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const PRODUCTS_BUCKET = 'productos'
const PRODUCTS_PAGE_SIZE = 1000

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

/**
 * Ensures the Supabase client is initialized before performing database or storage operations.
 */
export function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase no está configurado. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env.'
    )
  }
  return supabase
}

/**
 * Fetches all rows from the products table in 1,000-row batches using .range()
 * to bypass Supabase's default 1,000-row response limit.
 */
export async function fetchAllProducts(columns = '*') {
  if (!isSupabaseConfigured || !supabase) {
    return { data: [], error: new Error('Supabase no está configurado.') }
  }

  const allRows = []
  let from = 0

  while (true) {
    const to = from + PRODUCTS_PAGE_SIZE - 1
    const { data, error } = await supabase
      .from('products')
      .select(columns)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to)

    if (error) {
      return { data: [], error }
    }

    const batch = data || []
    allRows.push(...batch)

    if (batch.length < PRODUCTS_PAGE_SIZE) {
      break
    }

    from += PRODUCTS_PAGE_SIZE
  }

  return { data: allRows, error: null }
}
