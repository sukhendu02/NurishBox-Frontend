import { PartyPopper } from 'lucide-react'

export default function SavingsBanner({ amount = 0 }) {
    if (Number(amount) <= 0) return null

    return (
        <div className="bg-brand-surface px-4 py-4">

            <div className="flex items-center justify-center gap-2 text-center">
                <PartyPopper
                    size={20}
                    className="shrink-0 text-brand-primary"
                />

                <p className="text-sm font-semibold text-brand-primary sm:text-base">
                    You saved ₹{Number(amount).toFixed(2)} on this order!
                </p>
            </div>
        </div>
    )
}
