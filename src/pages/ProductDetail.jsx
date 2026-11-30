import {
  ArrowLeft,
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_SEO,
  STORE_INFO,
  buildWhatsAppContactUrl,
  formatUSD,
  setPageMeta,
} from '../lib/storeInfo'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export default function ProductDetail({ productId, onAddToCart, onNavigate }) {
  const [product, setProduct] = useState(null)
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured && Boolean(supabase))
  const [errorMessage, setErrorMessage] = useState(
    isSupabaseConfigured && supabase
      ? ''
      : 'Supabase no está configurado en el archivo .env.'
  )
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !productId) return
    let active = true

    supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setErrorMessage(error.message || 'No se pudo cargar este producto.')
          setProduct(null)
        } else if (!data) {
          setErrorMessage('Producto no encontrado o ya no está disponible.')
          setProduct(null)
        } else {
          setErrorMessage('')
          setProduct(data)
          setSelectedImageIndex(0)
        }
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [productId])

  // Dynamic SEO title and meta description
  useEffect(() => {
    if (product) {
      const desc = product.description?.trim()
        ? `${product.description.trim().slice(0, 145)} — ${formatUSD(product.price)} USD en ${STORE_INFO.name} Maracaibo.`
        : `Compra ${product.name} por ${formatUSD(product.price)} USD en ${STORE_INFO.name} (${STORE_INFO.location}).`

      setPageMeta({
        title: `${product.name} | ${STORE_INFO.name}`,
        description: desc,
      })
    } else if (!isLoading) {
      setPageMeta(DEFAULT_SEO)
    }

    return () => {
      setPageMeta(DEFAULT_SEO)
    }
  }, [product, isLoading])

  const galleryImages = useMemo(() => {
    if (!product) return []
    const list = []
    if (Array.isArray(product.images)) {
      for (const url of product.images) {
        if (typeof url === 'string' && url.trim() && !list.includes(url)) {
          list.push(url)
        }
      }
    }
    if (
      typeof product.image_url === 'string' &&
      product.image_url.trim() &&
      !list.includes(product.image_url)
    ) {
      list.unshift(product.image_url)
    }
    return list
  }, [product])

  const activeImageUrl = galleryImages[selectedImageIndex] || galleryImages[0] || ''
  const isOutOfStock = product?.in_stock === false

  async function handleCopyLink() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2200)
  }

  const productInquiryUrl = product
    ? buildWhatsAppContactUrl(
        isOutOfStock
          ? `Hola ${STORE_INFO.name}, vi *${product.name}* marcado como agotado. ¿Cuándo vuelve a estar disponible?\nEnlace: ${
              typeof window !== 'undefined' ? window.location.href : ''
            }`
          : `Hola ${STORE_INFO.name}, estoy interesado en *${product.name}* (${formatUSD(
              product.price
            )} USD). ¿Está disponible?\nEnlace: ${
              typeof window !== 'undefined' ? window.location.href : ''
            }`
      )
    : buildWhatsAppContactUrl()

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 bg-white px-4 py-8 sm:px-6 lg:px-8">
      {/* Back to catalog */}
      <div className="mb-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            onNavigate('/')
          }}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0A2540] transition hover:border-[#00A8E8] hover:bg-white hover:text-[#00A8E8]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al catálogo</span>
        </a>
      </div>

      {isLoading ? (
        <div className="grid gap-8 rounded-3xl border border-[#E2E8F0] bg-white p-6 md:grid-cols-2 md:p-10">
          <div className="aspect-square animate-pulse rounded-2xl bg-slate-100" />
          <div className="space-y-4 py-4">
            <div className="h-6 w-28 animate-pulse rounded-full bg-slate-100" />
            <div className="h-9 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-8 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
          </div>
        </div>
      ) : errorMessage || !product ? (
        <div className="rounded-3xl border border-[#E2E8F0] bg-[#F8FAFC] px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-2xs">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0A2540]">
            No encontramos este producto
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            {errorMessage || 'El enlace puede haber expirado o el producto fue retirado.'}
          </p>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              onNavigate('/')
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0A2540] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#00A8E8]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ir a la tienda</span>
          </a>
        </div>
      ) : (
        <div className="grid gap-8 rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-8 lg:grid-cols-12 lg:gap-10">
          {/* High-res Image & Interactive Thumbnail Gallery */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-[#F8FAFC] p-6">
              {activeImageUrl ? (
                <img
                  src={activeImageUrl}
                  alt={product.name}
                  className={`h-full w-full object-contain transition duration-300 ${
                    isOutOfStock ? 'opacity-65 grayscale-[30%]' : ''
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-300">
                  <Package className="h-16 w-16" />
                  <span className="text-xs text-slate-400">Sin imagen disponible</span>
                </div>
              )}

              {isOutOfStock && (
                <span className="absolute top-4 right-4 rounded-full bg-rose-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm">
                  Agotado
                </span>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div
                className="grid grid-cols-5 gap-2.5"
                role="tablist"
                aria-label="Galería de fotos del producto"
              >
                {galleryImages.map((imgUrl, idx) => {
                  const isActive = idx === selectedImageIndex
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Ver foto ${idx + 1} de ${product.name}`}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`aspect-square overflow-hidden rounded-xl border bg-[#F8FAFC] p-1.5 transition ${
                        isActive
                          ? 'border-[#00A8E8] ring-2 ring-[#00A8E8]/25'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} miniatura ${idx + 1}`}
                        className="h-full w-full object-contain"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Product Details & Actions */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {product.category && (
                    <span className="inline-block rounded-full bg-[#00A8E8]/10 px-3.5 py-1 text-xs font-bold text-[#00A8E8]">
                      {product.category}
                    </span>
                  )}
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                      isOutOfStock
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {isOutOfStock ? 'Agotado' : 'Disponible'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0A2540] transition hover:border-[#00A8E8] hover:text-[#00A8E8]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span className="text-emerald-700">¡Enlace copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar enlace</span>
                    </>
                  )}
                </button>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0A2540] sm:text-3xl">
                {product.name}
              </h1>

              <div className="mt-3 flex items-baseline gap-2">
                <span
                  className={`text-3xl font-extrabold ${
                    isOutOfStock ? 'text-slate-400' : 'text-[#00A8E8]'
                  }`}
                >
                  {formatUSD(product.price)}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  USD
                </span>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Descripción
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {product.description ||
                    'Producto disponible en Dr Home Tech. Escríbenos por WhatsApp para asesoría técnica, compatibilidad y garantía.'}
                </p>
              </div>

              {/* Trust Strip */}
              <div className="mt-6 grid gap-2.5 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 text-xs text-slate-600 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#00A8E8]" />
                  <span>Retiro en Maracaibo</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-[#00A8E8]" />
                  <span>Envíos a toda Venezuela</span>
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#00A8E8]" />
                  <span>
                    {STORE_INFO.name} ({STORE_INFO.handle}) • RIF: {STORE_INFO.rif}
                  </span>
                </div>
              </div>
            </div>

            {/* Quantity + CTAs */}
            <div className="mt-8 space-y-3 border-t border-slate-100 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC]">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Disminuir cantidad"
                    className="p-3 text-slate-600 transition hover:text-[#0A2540] disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-10 text-center text-sm font-extrabold text-[#0A2540]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Aumentar cantidad"
                    className="p-3 text-slate-600 transition hover:text-[#0A2540] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => onAddToCart(product, quantity)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                    isOutOfStock
                      ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                      : 'bg-[#0A2540] text-white shadow-sm hover:bg-[#00A8E8]'
                  }`}
                >
                  <ShoppingCart className="h-4.5 w-4.5" />
                  <span>{isOutOfStock ? 'Producto agotado' : 'Agregar al carrito'}</span>
                </button>
              </div>

              <a
                href={productInquiryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex w-full items-center justify-center gap-2 rounded-xl border border-[#00A8E8]/40 bg-[#00A8E8]/10 px-5 py-3 text-sm font-bold text-[#0A2540] transition hover:bg-[#00A8E8] hover:text-white"
              >
                <MessageCircle className="h-4.5 w-4.5 text-[#00A8E8] transition group-hover:text-white" />
                <span>
                  {isOutOfStock
                    ? 'Consultar reposición por WhatsApp'
                    : 'Consultar este producto por WhatsApp'}
                </span>
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
