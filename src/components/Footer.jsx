import { Clock, Lock, MapPin, MessageCircle } from 'lucide-react'
import { STORE_INFO, buildWhatsAppContactUrl } from '../lib/storeInfo'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-[#0A2540] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt={STORE_INFO.name}
                className="h-10 w-auto rounded-xl border border-slate-200 object-contain"
              />
              <div>
                <span className="block text-sm font-bold text-white">{STORE_INFO.name}</span>
                <span className="block text-xs font-medium text-[#00A8E8]">
                  {STORE_INFO.handle}
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              RIF: <span className="font-semibold text-white">{STORE_INFO.rif}</span>
            </p>
          </div>

          {/* Location & Hours */}
          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00A8E8]" />
              <span>
                {STORE_INFO.location}. {STORE_INFO.shipping}.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#00A8E8]" />
              <span>
                {STORE_INFO.hoursWeekday}
                <br />
                {STORE_INFO.hoursSaturday}
              </span>
            </div>
          </div>

          {/* Contact & Admin */}
          <div className="flex flex-col items-start gap-3 md:items-end">
            <a
              href={buildWhatsAppContactUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#00A8E8] hover:bg-[#00A8E8]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp: {STORE_INFO.whatsappDisplay}</span>
            </a>

            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault()
                onNavigate('/admin')
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-[#00A8E8]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Panel Administrativo</span>
            </a>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <span>
            © {CURRENT_YEAR} {STORE_INFO.name} ({STORE_INFO.handle}) — Maracaibo, Venezuela.
          </span>
          <a
            href="mailto:diegoguezm@gmail.com"
            className="text-xs text-slate-400/70 transition hover:text-slate-200"
          >
            Desarrollo web por diegoguezm@gmail.com
          </a>
        </div>
      </div>
    </footer>
  )
}
