import { ChevronLeft, ChevronRight, MessageCircle, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { buildWhatsAppContactUrl } from '../lib/storeInfo'

const SLIDES = [
  {
    id: 'satelital',
    badge: 'CONECTIVIDAD SATELITAL',
    title: 'Internet de alta velocidad donde estés',
    subtitle:
      'Kits Starlink Mini, accesorios y respaldo para que nunca te desconectes.',
    image:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Conectividad satelital y redes de alta velocidad',
    categoryKeywords: ['starlink', 'satelital', 'conectividad', 'internet', 'redes', 'router'],
    whatsappPrompt:
      'Hola Dr Home Tech, me interesa información sobre Kits Starlink Mini y conectividad satelital.',
    filterCtaLabel: 'Ver Conectividad',
    whatsappCtaLabel: 'Cotizar por WhatsApp',
  },
  {
    id: 'energia',
    badge: 'ENERGÍA Y RESPALDO',
    title: 'Que un apagón no detenga tu trabajo',
    subtitle:
      'Estaciones de energía portátiles, Mini UPS para routers y baterías recargables.',
    image:
      'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Soluciones de energía portátil y respaldo eléctrico',
    categoryKeywords: ['energia', 'energía', 'ups', 'respaldo', 'bateria', 'batería', 'estacion'],
    whatsappPrompt:
      'Hola Dr Home Tech, quiero consultar sobre estaciones de energía portátiles y Mini UPS.',
    filterCtaLabel: 'Ver Energía y Respaldo',
    whatsappCtaLabel: 'Consultar por WhatsApp',
  },
  {
    id: 'gaming',
    badge: 'GAMING Y PRODUCTIVIDAD',
    title: 'Equipa tu setup al mejor nivel',
    subtitle:
      'Monitores, almacenamiento SSD, laptops y accesorios con garantía en Maracaibo.',
    image:
      'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Setup moderno de gaming y productividad con monitor y laptop',
    categoryKeywords: ['gaming', 'productividad', 'setup', 'monitor', 'ssd', 'laptop', 'accesorio'],
    whatsappPrompt:
      'Hola Dr Home Tech, me gustaría ver opciones de monitores, SSD, laptops y accesorios.',
    filterCtaLabel: 'Explorar Setup',
    whatsappCtaLabel: 'Asesoría por WhatsApp',
  },
]

function normalizeText(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function findMatchingCategory(categories, keywords) {
  if (!Array.isArray(categories) || categories.length === 0) return null
  for (const cat of categories) {
    if (!cat || cat === 'Todas') continue
    const normalizedCat = normalizeText(cat)
    if (keywords.some((kw) => normalizedCat.includes(normalizeText(kw)))) {
      return cat
    }
  }
  return null
}

export default function HeroBanner({ categories = [], onSelectCategory }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [isPaused])

  const goToPrev = () => {
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
  }

  const goToNext = () => {
    setActiveIndex((prev) => (prev + 1) % SLIDES.length)
  }

  return (
    <section
      aria-label="Promociones destacadas"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative h-[360px] w-full overflow-hidden bg-[#0A2540] md:h-[400px]"
    >
      {/* Slides Track */}
      <div
        className="flex h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {SLIDES.map((slide) => {
          const matchedCategory = findMatchingCategory(categories, slide.categoryKeywords)

          return (
            <div key={slide.id} className="relative h-full w-full shrink-0">
              {/* Crisp Unsplash background image */}
              <img
                src={slide.image}
                alt={slide.imageAlt}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />

              {/* Soft lateral gradient so the right side stays clear */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#0A2540]/90 via-[#0A2540]/50 to-transparent"
              />

              {/* Slide Content */}
              <div className="relative mx-auto flex h-full max-w-7xl items-center px-12 sm:px-14 lg:px-16">
                <div className="max-w-xl">
                  <span className="inline-block rounded-full bg-[#00A8E8] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-white uppercase shadow-sm">
                    {slide.badge}
                  </span>

                  <h1 className="mt-3.5 text-2xl font-extrabold tracking-tight text-white drop-shadow-xs sm:text-4xl sm:leading-[1.12]">
                    {slide.title}
                  </h1>

                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-slate-100 sm:text-base">
                    {slide.subtitle}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {matchedCategory && onSelectCategory ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCategory(matchedCategory)
                          document
                            .getElementById('catalogo')
                            ?.scrollIntoView({ behavior: 'smooth' })
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#00A8E8] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#00A8E8]/30 transition hover:bg-[#0090C7]"
                      >
                        <SlidersHorizontal className="h-4 w-4" />
                        <span>{slide.filterCtaLabel}</span>
                      </button>
                    ) : (
                      <a
                        href={buildWhatsAppContactUrl(slide.whatsappPrompt)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-[#00A8E8] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#00A8E8]/30 transition hover:bg-[#0090C7]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{slide.whatsappCtaLabel}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Left / Right Arrows */}
      <button
        type="button"
        onClick={goToPrev}
        aria-label="Banner anterior"
        className="absolute top-1/2 left-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0A2540]/60 text-white backdrop-blur-sm transition hover:border-[#00A8E8] hover:bg-[#00A8E8]"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={goToNext}
        aria-label="Siguiente banner"
        className="absolute top-1/2 right-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0A2540]/60 text-white backdrop-blur-sm transition hover:border-[#00A8E8] hover:bg-[#00A8E8]"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Bottom Indicator Dots */}
      <div
        className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2"
        role="tablist"
        aria-label="Selector de banner"
      >
        {SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Ir al banner ${idx + 1}: ${slide.badge}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-2.5 rounded-full transition-all ${
                isActive
                  ? 'w-7 bg-[#00A8E8]'
                  : 'w-2.5 bg-white/55 hover:bg-white/90'
              }`}
            />
          )
        })}
      </div>
    </section>
  )
}
