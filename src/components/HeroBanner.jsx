import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'

const SLIDES = [
  { id: 'banner-1', image: '/banner1.jpeg', alt: 'Dr Home Tech Banner 1' },
  { id: 'banner-2', image: '/banner2.jpeg', alt: 'Dr Home Tech Banner 2' },
  { id: 'banner-3', image: '/banner3.jpeg', alt: 'Dr Home Tech Banner 3' },
  { id: 'banner-4', image: '/banner4.jpeg', alt: 'Dr Home Tech Banner 4' },
  { id: 'banner-5', image: '/banner5.jpeg', alt: 'Dr Home Tech Banner 5' },
  { id: 'banner-6', image: '/banner6.jpeg', alt: 'Dr Home Tech Banner 6' },
]

export default function HeroBanner() {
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
      className="relative w-full overflow-hidden bg-[#0A2540]"
    >
      {/* Slides Track */}
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {SLIDES.map((slide, idx) => (
          <div key={slide.id} className="w-full shrink-0">
            <img
              src={slide.image}
              alt={slide.alt}
              loading={idx === 0 ? 'eager' : 'lazy'}
              className="block aspect-[1280/466] w-full object-cover"
            />
          </div>
        ))}
      </div>

      {/* Left / Right Arrows */}
      <button
        type="button"
        onClick={goToPrev}
        aria-label="Banner anterior"
        className="absolute top-1/2 left-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#0A2540]/55 text-white backdrop-blur-sm transition hover:border-[#00A8E8] hover:bg-[#00A8E8] sm:left-4 sm:h-9 sm:w-9"
      >
        <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
      </button>

      <button
        type="button"
        onClick={goToNext}
        aria-label="Siguiente banner"
        className="absolute top-1/2 right-2.5 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#0A2540]/55 text-white backdrop-blur-sm transition hover:border-[#00A8E8] hover:bg-[#00A8E8] sm:right-4 sm:h-9 sm:w-9"
      >
        <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
      </button>

      {/* Bottom Indicator Dots */}
      <div
        className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-4 sm:gap-2"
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
              aria-label={`Ir al banner ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-2 rounded-full transition-all sm:h-2.5 ${
                isActive
                  ? 'w-6 bg-[#00A8E8] sm:w-7'
                  : 'w-2 bg-white/60 hover:bg-white/90 sm:w-2.5'
              }`}
            />
          )
        })}
      </div>
    </section>
  )
}
