import { MapPin } from 'lucide-react'

export default function LiveTrackingMap() {
  return (
    <div className="flex h-[340px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white text-gray-400 ring-1 ring-black/5 sm:h-[440px] lg:h-[calc(100dvh-120px)] lg:min-h-[500px]">
      <MapPin size={32} strokeWidth={1.5} />
      <span className="text-sm">Map unavailable</span>
    </div>
  )
}
