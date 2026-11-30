import { MessageCircle, Store, Truck } from 'lucide-react'
import { STORE_INFO } from '../lib/storeInfo'

const BENEFITS = [
  {
    icon: Store,
    title: 'Retiro en Tienda (Maracaibo)',
    description: 'Retira tu compra personalmente en nuestra sede física.',
  },
  {
    icon: Truck,
    title: 'Envíos Nacionales (Todo el país)',
    description: 'Despachos seguros a toda Venezuela por tu agencia preferida.',
  },
  {
    icon: MessageCircle,
    title: `Atención Directa (${STORE_INFO.whatsappDisplay})`,
    description: 'Asesoría personalizada y confirmación rápida vía WhatsApp.',
  },
]

export default function BenefitsBar() {
  return (
    <section
      aria-label="Beneficios de compra"
      className="border-b border-slate-200 bg-[#F8FAFC]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3 md:gap-6">
          {BENEFITS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A8E8]/10 text-[#00A8E8]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0A2540]">{item.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
