import { Package, Search, ShoppingCart, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { STORE_INFO, formatUSD } from '../lib/storeInfo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

function SearchBox({
  id,
  placeholder,
  searchQuery,
  onSearchChange,
  suggestions,
  onSelectProduct,
  onSubmitSearch,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const inputRef = useRef(null)

  const trimmedQuery = searchQuery.trim()
  const showDropdown = isOpen && trimmedQuery.length >= 3

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [])

  const handleFormSubmit = (e) => {
    e.preventDefault()
    setIsOpen(false)
    inputRef.current?.blur()
    onSubmitSearch()
  }

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleFormSubmit} role="search">
        <label htmlFor={id} className="sr-only">
          Buscar productos
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            id={id}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={searchQuery}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value)
              setIsOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsOpen(false)
                inputRef.current?.blur()
              }
            }}
            placeholder={placeholder}
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#00A8E8] focus:bg-white focus:ring-2 focus:ring-[#00A8E8]/20 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('')
                setIsOpen(false)
                inputRef.current?.focus()
              }}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </form>

      {showDropdown && (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {suggestions.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {suggestions.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false)
                      inputRef.current?.blur()
                      onSelectProduct(product.id)
                    }}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-50 active:bg-slate-100"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Package className="h-5 w-5 text-slate-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0A2540]">
                        {product.name}
                      </p>
                      <p className="text-xs font-bold text-[#00A8E8]">
                        {formatUSD(product.price)} USD
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 py-3 text-center text-xs text-slate-500">
              No hay coincidencias para &ldquo;{trimmedQuery}&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function Navbar({
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onNavigate,
  isAdminRoute = false,
}) {
  const [products, setProducts] = useState([])

  useEffect(() => {
    if (isAdminRoute || !isSupabaseConfigured || !supabase) return
    let active = true

    supabase
      .from('products')
      .select('id, name, price, category, image_url')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active || error || !data) return
        setProducts(data)
      })

    return () => {
      active = false
    }
  }, [isAdminRoute])

  const suggestions = useMemo(() => {
    const term = searchQuery.trim().toLowerCase()
    if (term.length < 3) return []
    return products
      .filter((product) => {
        const name = (product.name || '').toLowerCase()
        const category = (product.category || '').toLowerCase()
        return name.includes(term) || category.includes(term)
      })
      .slice(0, 5)
  }, [products, searchQuery])

  const handleSelectProduct = (productId) => {
    onNavigate(`/producto/${encodeURIComponent(productId)}`)
  }

  const handleSubmitSearch = () => {
    const scrollToCatalog = () => {
      const el = document.getElementById('catalogo')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }

    if (window.location.pathname !== '/') {
      onNavigate('/')
      setTimeout(scrollToCatalog, 80)
    } else {
      scrollToCatalog()
    }
  }

  return (
    <header className="relative z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3 sm:gap-6">
          {/* Brand */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onNavigate('/')
            }}
            className="group flex shrink-0 items-center gap-2.5 focus:outline-none"
          >
            <img
              src="/logo.png"
              alt={STORE_INFO.name}
              className="h-10 w-auto rounded-xl border border-slate-200 object-contain transition group-hover:opacity-90"
            />
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-[#0A2540] sm:text-lg">
                Dr Home <span className="text-[#00A8E8]">Tech</span>
              </span>
              <span className="block text-[11px] font-semibold text-slate-500">
                {STORE_INFO.handle}
              </span>
            </div>
          </a>

          {/* Live Search (Desktop) */}
          {!isAdminRoute && (
            <div className="hidden max-w-md flex-1 md:block">
              <SearchBox
                id="desktop-search"
                placeholder="Buscar productos, categorías, marcas..."
                searchQuery={searchQuery}
                onSearchChange={onSearchChange}
                suggestions={suggestions}
                onSelectProduct={handleSelectProduct}
                onSubmitSearch={handleSubmitSearch}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            {isAdminRoute ? (
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate('/')
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-[#0A2540] transition hover:border-[#00A8E8] hover:bg-white"
              >
                Ver Tienda
              </a>
            ) : (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Abrir carrito de compras"
                className="relative inline-flex items-center gap-2 rounded-full bg-[#0A2540] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#10365c] focus:ring-2 focus:ring-[#00A8E8]/40 focus:outline-none"
              >
                <ShoppingCart className="h-4 w-4 text-[#00A8E8]" />
                <span className="hidden sm:inline">Carrito</span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#00A8E8] px-1.5 py-0.5 text-xs font-bold text-white">
                  {cartCount}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Live Search (Mobile) */}
        {!isAdminRoute && (
          <div className="pb-3 md:hidden">
            <SearchBox
              id="mobile-search"
              placeholder="Buscar productos o categorías..."
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
              suggestions={suggestions}
              onSelectProduct={handleSelectProduct}
              onSubmitSearch={handleSubmitSearch}
            />
          </div>
        )}
      </div>
    </header>
  )
}
