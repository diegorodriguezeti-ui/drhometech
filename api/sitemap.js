import { createClient } from '@supabase/supabase-js'

const SITE_URL = 'https://drhometechve.com'
const BATCH_SIZE = 1000

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export default async function handler(_req, res) {
  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim()
  const supabaseKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim()

  if (!supabaseUrl || !supabaseKey) {
    res.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.send('Missing Supabase environment variables')
    return
  }

  const supabase = createClient(supabaseUrl, supabaseKey)
  const products = []
  let from = 0

  while (true) {
    const to = from + BATCH_SIZE - 1
    const { data, error } = await supabase
      .from('products')
      .select('id, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, to)

    if (error) {
      res.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.send(`Error fetching products: ${error.message}`)
      return
    }

    const batch = data || []
    products.push(...batch)

    if (batch.length < BATCH_SIZE) {
      break
    }

    from += BATCH_SIZE
  }

  const urlsXml = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
  ]

  for (const item of products) {
    const loc = `${SITE_URL}/producto/${encodeURIComponent(item.id)}`
    const lastmod = item.created_at ? String(item.created_at).slice(0, 10) : ''
    urlsXml.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.8</priority>',
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n')
    )
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlsXml,
    '</urlset>',
  ].join('\n')

  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
  res.status(200).send(xml)
}
