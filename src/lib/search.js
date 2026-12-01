/**
 * Normaliza un texto a minúsculas, sin acentos/tildes ni caracteres especiales.
 */
export function normalizarTexto(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Filtra productos por tokens de búsqueda (en cualquier orden dentro de name + category + description)
 * y ordena poniendo primero los que coinciden directamente en el título (name).
 */
export function filtrarProductosPorBusqueda(products, query) {
  const normalizedQuery = normalizarTexto(query)
  if (!normalizedQuery) return products

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return products

  const matches = []
  for (const product of products) {
    const normalizedName = normalizarTexto(product.name)
    const haystack = `${normalizedName} ${normalizarTexto(product.category)} ${normalizarTexto(
      product.description
    )}`

    if (!tokens.every((token) => haystack.includes(token))) {
      continue
    }

    let nameMatchCount = 0
    for (const token of tokens) {
      if (normalizedName.includes(token)) {
        nameMatchCount += 1
      }
    }
    const allInName = nameMatchCount === tokens.length
    const score = (allInName ? 1000 : 0) + nameMatchCount

    matches.push({ product, score })
  }

  matches.sort((a, b) => b.score - a.score)
  return matches.map((entry) => entry.product)
}
