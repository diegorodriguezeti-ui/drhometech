import {
  AlertTriangle,
  Check,
  MessageCircle,
  PackageOpen,
  RefreshCw,
  SearchX,
  SlidersHorizontal,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import BenefitsBar from '../components/BenefitsBar'
import HeroBanner from '../components/HeroBanner'
import ProductCard from '../components/ProductCard'
import { buildWhatsAppContactUrl } from '../lib/storeInfo'
import { filtrarProductosPorBusqueda } from '../lib/search'
import { fetchAllProducts, isSupabaseConfigured, supabase } from '../lib/supabase'

const ALL_CATEGORY = 'Todas'
const PAGE_SIZE = 24
const MISSING_ENV_MSG =
  'Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env.'

export default function Storefront({
  searchQuery,
  onSearchChange,
  cartItems,
  onAddToCart,
  onNavigate,
}) {
  const [products, setProducts] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY)
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [pagination, setPagination] = useState({ filterKey: '', limit: PAGE_SIZE })
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured && Boolean(supabase))
  const [errorMessage, setErrorMessage] = useState(
    isSupabaseConfigured && supabase ? '' : MISSING_ENV_MSG
  )

  const queryProducts = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { data: [], error: MISSING_ENV_MSG }
    }

    const { data, error } = await fetchAllProducts('*')

    if (error) {
      return {
        data: [],
        error: error.message || 'No se pudo cargar el catálogo desde Supabase.',
      }
    }
    return { data: data || [], error: '' }
  }, [])

  const refreshProducts = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')
    const result = await queryProducts()
    setProducts(result.data)
    setErrorMessage(result.error)
    setIsLoading(false)
  }, [queryProducts])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true

    queryProducts().then((result) => {
      if (!active) return
      setProducts(result.data)
      setErrorMessage(result.error)
      setIsLoading(false)
    })

    return () => {
      active = false
    }
  }, [queryProducts])

  // Build dynamic categories solely from Supabase products
  const categories = useMemo(() => {
    const unique = new Set()
    for (const item of products) {
      const cat = item.category?.trim()
      if (cat) unique.add(cat)
    }
    return [ALL_CATEGORY, ...Array.from(unique).sort((a, b) => a.localeCompare(b, 'es'))]
  }, [products])

  const activeCategory = categories.includes(selectedCategory) ? selectedCategory : ALL_CATEGORY

  const filteredProducts = useMemo(() => {
    const byCategoryAndStock = products.filter((product) => {
      if (onlyAvailable && product.in_stock === false) {
        return false
      }
      return (
        activeCategory === ALL_CATEGORY ||
        (product.category?.trim() || '') === activeCategory
      )
    })

    const matched = filtrarProductosPorBusqueda(byCategoryAndStock, searchQuery)

    return [...matched].sort((a, b) => {
      const aFeatured = a.is_featured === true
      const bFeatured = b.is_featured === true
      if (aFeatured !== bFeatured) {
        return aFeatured ? -1 : 1
      }
      if (aFeatured && bFeatured) {
        const aTime = Date.parse(a.updated_at || a.created_at || 0) || 0
        const bTime = Date.parse(b.updated_at || b.created_at || 0) || 0
        return bTime - aTime
      }
      return 0
    })
  }, [products, activeCategory, searchQuery, onlyAvailable])

  const currentFilterKey = `${activeCategory}::${onlyAvailable}::${searchQuery.trim().toLowerCase()}`
  const visibleLimit =
    pagination.filterKey === currentFilterKey ? pagination.limit : PAGE_SIZE
  const visibleProducts = filteredProducts.slice(0, visibleLimit)
  const hasMoreProducts = filteredProducts.length > visibleLimit

  const cartQtyMap = useMemo(() => {
    const map = new Map()
    for (const item of cartItems) {
      map.set(item.id, item.quantity)
    }
    return map
  }, [cartItems])

  return (
    <div className="flex-1 bg-white">
      <HeroBanner
        categories={categories}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
      />
      <BenefitsBar />

      <main id="catalogo" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Catalog Header & Dynamic Category Pills */}
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00A8E8]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Catálogo Online</span>
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0A2540] sm:text-3xl">
                Productos Disponibles
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyAvailable((prev) => !prev)}
                  aria-pressed={onlyAvailable}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    onlyAvailable
                      ? 'border-[#00A8E8] bg-[#00A8E8]/10 text-[#0A2540]'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                      onlyAvailable ? 'bg-[#00A8E8] text-white' : 'bg-slate-200'
                    }`}
                  >
                    {onlyAvailable && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span>Solo disponibles</span>
                </button>
              )}

              {!isLoading && !errorMessage && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-600">
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'producto' : 'productos'}
                </span>
              )}
              <button
                type="button"
                onClick={refreshProducts}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:border-[#00A8E8] hover:text-[#00A8E8] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          {/* Dynamic Category Pills */}
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Categorías">
              {categories.map((category) => {
                const isActive = activeCategory === category
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-[#0A2540] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-[#0A2540]'
                    }`}
                  >
                    {category}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Content States */}
        <div className="mt-8">
          {errorMessage ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#0A2540]">
                Conexión con Supabase pendiente
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">{errorMessage}</p>
              <button
                type="button"
                onClick={refreshProducts}
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-[#0A2540] shadow-2xs transition hover:border-[#00A8E8]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reintentar conexión</span>
              </button>
            </div>
          ) : isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
                >
                  <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                  <div className="space-y-3 p-4">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                    <div className="flex items-center justify-between pt-3">
                      <div className="h-6 w-20 animate-pulse rounded bg-slate-200" />
                      <div className="h-9 w-28 animate-pulse rounded-full bg-slate-200" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-[#F8FAFC] px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#00A8E8]/10 text-[#00A8E8]">
                <PackageOpen className="h-8 w-8" />
              </div>
              <h3 className="mt-5 text-xl font-bold text-[#0A2540]">
                ¡Pronto tendremos nuevos productos!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                Nuestro catálogo en línea está siendo actualizado en este momento. Mientras tanto,
                puedes consultarnos directamente por WhatsApp para cotizaciones o disponibilidad en
                tienda.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildWhatsAppContactUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#00A8E8] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0090C7]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Consultar por WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={refreshProducts}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2540] transition hover:border-[#00A8E8]"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Recargar catálogo</span>
                </button>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-2xs">
                <SearchX className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#0A2540]">
                No encontramos coincidencias
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                No hay productos que coincidan con tu búsqueda o categoría seleccionada.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('')
                  setSelectedCategory(ALL_CATEGORY)
                  setOnlyAvailable(false)
                }}
                className="mt-5 rounded-full bg-[#0A2540] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#00A8E8]"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    cartQuantity={cartQtyMap.get(product.id) || 0}
                    onAddToCart={onAddToCart}
                    onNavigate={onNavigate}
                  />
                ))}
              </div>

              {hasMoreProducts && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setPagination({
                        filterKey: currentFilterKey,
                        limit: visibleLimit + PAGE_SIZE,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-[#0A2540]/20 bg-white px-7 py-3 text-sm font-bold text-[#0A2540] shadow-xs transition hover:border-[#00A8E8] hover:bg-[#0A2540] hover:text-white"
                  >
                    <span>Ver más productos</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
