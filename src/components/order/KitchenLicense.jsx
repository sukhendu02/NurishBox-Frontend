import { ShieldCheck } from 'lucide-react'

export default function KitchenLicense({ licenseNumber }) {
    if (!licenseNumber) return null

    return (
        <section className="flex items-center gap-3 px-1 py-3">
            <ShieldCheck
                size={28}
                strokeWidth={1.5}
                className="shrink-0 text-text-brand/50"
            />

            <div>
                <p className="text-base font-semibold italic text-text-brand/70">
                    fssai
                </p>

                <p className="mt-0.5 text-xs text-text-brand/50 sm:text-sm">
                    Lic. No. {licenseNumber}
                </p>
            </div>
        </section>
    )
}
