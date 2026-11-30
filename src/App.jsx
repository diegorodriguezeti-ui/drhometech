import { CheckCircle2, MessageCircle, ShoppingCart } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import CartDrawer from './components/CartDrawer'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import {
  DEFAULT_SEO,
  buildWhatsAppContactUrl,
  formatUSD,
  setPageMeta,
} from './lib/storeInfo'
import Admin from './pages/Admin'
import ProductDetail from './pages/ProductDetail'
import Storefront from './pages/Storefront'

const CART_STORAGE_KEY = 'drhometech_cart_v1'

function getNormalizedPath() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  return path
}

function loadSavedCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function App() {
  const [currentPath, setCurrentPath] = useState(getNormalizedPath)
  const [searchQuery, setSearchQuery] = useState('')
  const [cartItems, setCartItems] = useState(loadSavedCart)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(getNormalizedPath())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems))
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(''), 2200)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const productRouteMatch = currentPath.match(/^\/producto\/([^/]+)$/)
  const productId = productRouteMatch ? decodeURIComponent(productRouteMatch[1]) : null
  const isAdminRoute = currentPath === '/admin'

  // Set default / admin page meta when not on a product detail route
  useEffect(() => {
    if (productId) return
    if (isAdminRoute) {
      setPageMeta({
        title: 'Panel Administrativo | Dr Home Tech',
        description: 'Gestión de catálogo e inventario de Dr Home Tech.',
      })
    } else {
      setPageMeta(DEFAULT_SEO)
    }
  }, [isAdminRoute, productId])

  const navigate = useCallback((to) => {
    const target = to.replace(/\/+$/, '') || '/'
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target)
    }
    setCurrentPath(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleSearchChange = useCallback(
    (nextQuery) => {
      setSearchQuery(nextQuery)
      if (productId && nextQuery.trim()) {
        navigate('/')
      }
    },
    [productId, navigate]
  )

  const handleAddToCart = useCallback((product, quantityToAdd = 1) => {
    if (!product || product.in_stock === false) return
    const qty = Math.max(1, Number(quantityToAdd) || 1)
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + qty } : item
        )
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          image_url: product.image_url || '',
          quantity: qty,
        },
      ]
    })
    setToastMessage(
      qty > 1
        ? `${qty}x "${product.name}" agregados al carrito`
        : `"${product.name}" agregado al carrito`
    )
  }, [])

  const handleUpdateQuantity = useCallback((productIdToUpdate, nextQuantity) => {
    if (nextQuantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.id !== productIdToUpdate))
      return
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productIdToUpdate ? { ...item, quantity: nextQuantity } : item
      )
    )
  }, [])

  const handleRemoveItem = useCallback((productIdToRemove) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productIdToRemove))
  }, [])

  const handleClearCart = useCallback(() => {
    setCartItems([])
  }, [])

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  )

  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * item.quantity,
        0
      ),
    [cartItems]
  )

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={navigate}
        isAdminRoute={isAdminRoute}
      />

      {isAdminRoute ? (
        <Admin />
      ) : productId ? (
        <ProductDetail
          key={productId}
          productId={productId}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />
      ) : (
        <Storefront
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />
      )}

      <Footer onNavigate={navigate} />

      {!isAdminRoute && (
        <>
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
          />

          {/* Aligned bottom-right floating actions (Cart + WhatsApp) */}
          <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3">
            {cartCount > 0 && (
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label="Abrir carrito flotante"
                className="inline-flex items-center gap-3 rounded-full bg-[#0A2540] px-4 py-2.5 text-white shadow-xl shadow-[#0A2540]/25 ring-1 ring-white/15 transition hover:-translate-y-0.5 hover:bg-[#10365c]"
              >
                <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#00A8E8] text-white">
                  <ShoppingCart className="h-4 w-4" />
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-[#0A2540] shadow-xs">
                    {cartCount}
                  </span>
                </span>
                <span className="text-left leading-tight">
                  <span className="block text-[11px] font-medium text-slate-200">
                    {cartCount} {cartCount === 1 ? 'ítem' : 'ítems'}
                  </span>
                  <span className="block text-sm font-extrabold text-white">
                    {formatUSD(cartTotal)}
                  </span>
                </span>
              </button>
            )}

            <a
              href={buildWhatsAppContactUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Escribir por WhatsApp"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-white shadow-xl shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-[#20BD5A]"
            >
              <MessageCircle className="h-5 w-5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          </div>
        </>
      )}

      {/* Add-to-cart toast positioned below navbar so it never overlaps floating actions */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 right-5 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#0A2540] shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-[#00A8E8]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  )
}

export default App
