import { Eye, Package, ShoppingCart, Star } from 'lucide-react'
import { formatUSD } from '../lib/storeInfo'

export default function ProductCard({
  product,
  cartQuantity = 0,
  onAddToCart,
  onNavigate,
}) {
  const productPath = `/producto/${product.id}`
  const isOutOfStock = product.in_stock === false

  const handleOpenProduct = (e) => {
    e.preventDefault()
    onNavigate(productPath)
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#00A8E8]/60 hover:shadow-lg hover:shadow-slate-200/70">
      {/* Centered Image Container */}
      <a
        href={productPath}
        onClick={handleOpenProduct}
        className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#F8FAFC] p-4 focus:outline-none"
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-contain transition duration-300 group-hover:scale-105 ${
              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-300">
            <Package className="h-10 w-10" />
            <span className="text-xs text-slate-400">Sin imagen</span>
          </div>
        )}

        {/* Category pill */}
        {product.category && (
          <span className="absolute top-3 left-3 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0A2540] shadow-2xs backdrop-blur-sm">
            {product.category}
          </span>
        )}

        {/* Featured & Out of stock badges */}
        {(product.is_featured === true || isOutOfStock) && (
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
            {product.is_featured === true && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50/95 px-2.5 py-1 text-[11px] font-bold text-amber-800 shadow-2xs backdrop-blur-sm">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                <span>Destacado</span>
              </span>
            )}
            {isOutOfStock && (
              <span className="rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-sm">
                Agotado
              </span>
            )}
          </div>
        )}
      </a>

      {/* Body */}
      <div className="flex flex-1 flex-col border-t border-slate-100 p-4">
        <a href={productPath} onClick={handleOpenProduct} className="focus:outline-none">
          <h3 className="line-clamp-2 text-base font-bold text-[#0A2540] transition group-hover:text-[#00A8E8]">
            {product.name}
          </h3>
        </a>

        <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
          {product.description || 'Consulta disponibilidad y especificaciones por WhatsApp.'}
        </p>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Precio USD
            </span>
            <span
              className={`text-xl font-extrabold ${
                isOutOfStock ? 'text-slate-400' : 'text-[#0A2540]'
              }`}
            >
              {formatUSD(product.price)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={productPath}
              onClick={handleOpenProduct}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0A2540] transition hover:border-[#00A8E8] hover:bg-white hover:text-[#00A8E8]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Ver detalles</span>
            </a>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product)}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                  : 'bg-[#0A2540] text-white hover:bg-[#00A8E8] active:scale-[0.99]'
              }`}
            >
              <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {isOutOfStock
                  ? 'Agotado'
                  : cartQuantity > 0
                    ? `Agregar (${cartQuantity})`
                    : 'Agregar'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
