import { Search, ShoppingCart, X } from 'lucide-react'
import { STORE_INFO } from '../lib/storeInfo'

export default function Navbar({
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onNavigate,
  isAdminRoute = false,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-md">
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
              <label htmlFor="desktop-search" className="sr-only">
                Buscar productos
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="desktop-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar productos, categorías, marcas..."
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#00A8E8] focus:bg-white focus:ring-2 focus:ring-[#00A8E8]/20 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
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
            <label htmlFor="mobile-search" className="sr-only">
              Buscar productos
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="mobile-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar productos o categorías..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#00A8E8] focus:bg-white focus:ring-2 focus:ring-[#00A8E8]/20 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
