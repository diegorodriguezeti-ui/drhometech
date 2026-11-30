export const STORE_INFO = {
  name: 'Dr Home Tech',
  handle: '@drhome_tech',
  location: 'Tienda Física en Maracaibo, Venezuela',
  shipping: 'Envíos a nivel nacional',
  hoursWeekday: 'Lunes a Viernes 9:00 am - 4:00 pm',
  hoursSaturday: 'Sábados 10:30 am - 3:30 pm',
  hoursFull: 'Lunes a Viernes 9:00 am - 4:00 pm | Sábados 10:30 am - 3:30 pm',
  rif: 'J-50469356-0',
  whatsappDisplay: '+58 412-1666644',
  whatsappNumber: '584121666644',
}

export const DELIVERY_OPTIONS = [
  {
    id: 'retiro',
    label: 'Retiro en Tienda Maracaibo',
    description: 'Retira personalmente en nuestra tienda física.',
  },
  {
    id: 'delivery',
    label: 'Delivery',
    description: 'Entrega directa en Maracaibo.',
  },
  {
    id: 'nacional',
    label: 'Envío Nacional',
    description: 'Despacho asegurado a toda Venezuela.',
  },
]

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formats a numeric value as USD currency (e.g., $29.99).
 */
export function formatUSD(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '$0.00'
  return usdFormatter.format(numeric)
}

/**
 * Builds the https://wa.me URL containing the formatted order summary in USD.
 */
export function buildWhatsAppOrderUrl({ items, deliveryMethod, customerName, customerNote }) {
  const lines = [
    `Hola *${STORE_INFO.name}* (${STORE_INFO.handle}), quiero realizar el siguiente pedido:`,
    '',
    '*Detalle del Pedido:*',
  ]

  let total = 0
  items.forEach((item, index) => {
    const unitPrice = Number(item.price) || 0
    const lineTotal = unitPrice * item.quantity
    total += lineTotal
    lines.push(
      `${index + 1}. *${item.name}* x${item.quantity} — ${formatUSD(unitPrice)} c/u = *${formatUSD(lineTotal)}*`
    )
  })

  lines.push('')
  lines.push(`*Total:* ${formatUSD(total)} USD`)
  lines.push(`*Tipo de entrega:* ${deliveryMethod}`)

  if (customerName?.trim()) {
    lines.push(`*Cliente:* ${customerName.trim()}`)
  }
  if (customerNote?.trim()) {
    lines.push(`*Nota / Dirección:* ${customerNote.trim()}`)
  }

  lines.push('')
  lines.push(`Enviado desde la tienda web de ${STORE_INFO.name} (RIF: ${STORE_INFO.rif})`)

  const text = encodeURIComponent(lines.join('\n'))
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${text}`
}

/**
 * Builds a general inquiry WhatsApp link.
 */
export function buildWhatsAppContactUrl(message = `Hola ${STORE_INFO.name}, me gustaría recibir asesoría sobre sus productos.`) {
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`
}

export const DEFAULT_SEO = {
  title: 'Dr Home Tech | Tecnología y Hogar Inteligente',
  description:
    'Dr Home Tech (@drhome_tech) — Marketplace de tecnología en Maracaibo, Venezuela. Envíos a nivel nacional.',
}

/**
 * Updates document.title and meta[name="description"] dynamically for SEO.
 */
export function setPageMeta({ title, description }) {
  if (typeof document === 'undefined') return
  document.title = title || DEFAULT_SEO.title
  const metaDesc = document.querySelector('meta[name="description"]')
  if (metaDesc) {
    metaDesc.setAttribute('content', description || DEFAULT_SEO.description)
  }
}

