import {
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  DELIVERY_OPTIONS,
  STORE_INFO,
  buildWhatsAppOrderUrl,
  formatUSD,
} from '../lib/storeInfo'

const DELIVERY_ICONS = {
  retiro: Store,
  delivery: MapPin,
  nacional: Truck,
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) {
  const [deliveryId, setDeliveryId] = useState(DELIVERY_OPTIONS[0].id)
  const [customerName, setCustomerName] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  useEffect(() => {
    if (!isOpen) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * item.quantity,
    0
  )

  const selectedDelivery =
    DELIVERY_OPTIONS.find((opt) => opt.id === deliveryId) || DELIVERY_OPTIONS[0]

  const whatsappUrl = buildWhatsAppOrderUrl({
    items,
    deliveryMethod: selectedDelivery.label,
    customerName,
    customerNote,
  })

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0A2540]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#00A8E8]" />
            <h2 className="text-base font-bold text-[#0A2540]">Tu Pedido</h2>
            <span className="rounded-full bg-[#0A2540] px-2.5 py-0.5 text-xs font-semibold text-white">
              {items.reduce((sum, item) => sum + item.quantity, 0)} items
            </span>
          </div>

          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                Vaciar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0A2540]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-[#F8FAFC] text-slate-400">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0A2540]">
                Tu carrito está vacío
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-slate-500">
                Agrega productos del catálogo para armar tu pedido y enviarlo por WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-full bg-[#0A2540] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00A8E8]"
              >
                Explorar productos
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Items list */}
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-slate-300" />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-2 text-sm font-bold text-[#0A2540]">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Eliminar ${item.name}`}
                          className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                            aria-label="Disminuir cantidad"
                            className="p-1.5 text-slate-600 transition hover:text-[#0A2540]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-bold text-[#0A2540]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                            aria-label="Aumentar cantidad"
                            className="p-1.5 text-slate-600 transition hover:text-[#0A2540]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="block text-sm font-extrabold text-[#0A2540]">
                            {formatUSD((Number(item.price) || 0) * item.quantity)}
                          </span>
                          {item.quantity > 1 && (
                            <span className="block text-[11px] text-slate-400">
                              {formatUSD(item.price)} c/u
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Delivery selector */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tipo de Entrega
                </h3>
                <div className="mt-2.5 space-y-2">
                  {DELIVERY_OPTIONS.map((option) => {
                    const Icon = DELIVERY_ICONS[option.id] || Truck
                    const isSelected = deliveryId === option.id
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setDeliveryId(option.id)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? 'border-[#00A8E8] bg-[#00A8E8]/5'
                            : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isSelected
                              ? 'bg-[#00A8E8] text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-[#0A2540]">
                            {option.label}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {option.description}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Optional customer info */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Datos para tu pedido (opcional)
                </h3>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tu nombre"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder={
                    deliveryId === 'retiro'
                      ? 'Horario estimado de retiro o comentario...'
                      : 'Dirección de entrega, ciudad o agencia de envío...'
                  }
                  className="w-full resize-none rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder-slate-400 focus:border-[#00A8E8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-[#F8FAFC] p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-500">Total estimado</span>
              <div className="text-right">
                <span className="text-2xl font-extrabold text-[#0A2540]">
                  {formatUSD(subtotal)}
                </span>
                <span className="ml-1.5 text-xs font-bold text-[#00A8E8]">USD</span>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A8E8] px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-[#00A8E8]/25 transition hover:bg-[#0090C7]"
            >
              <MessageCircle className="h-5 w-5" />
              <span>Enviar Pedido por WhatsApp</span>
            </a>

            <p className="mt-2.5 text-center text-[11px] text-slate-500">
              Atención directa al {STORE_INFO.whatsappDisplay}
            </p>
          </div>
        )}
      </aside>
    </div>
  )
}
