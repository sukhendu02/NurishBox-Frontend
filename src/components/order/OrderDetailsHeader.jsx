import { ArrowLeft, Headset } from 'lucide-react'

export default function OrderDetailsHeader({
    onBack,
    onSupport,
}) {
    return (
        <header className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Go back"
                    className="shrink-0 rounded-full p-2 transition hover:bg-brand-surface"
                >
                    <ArrowLeft size={21} className="text-brand-dark" />
                </button>

                <h1 className="text-xl font-semibold text-brand-dark sm:text-2xl">
                    Order Details
                </h1>
            </div>

            {onSupport && (
                <button
                    type="button"
                    onClick={onSupport}
                    className="flex shrink-0 items-center gap-2 text-sm font-medium text-brand-primary"
                >
                    <Headset size={19} />
                    Support
                </button>
            )}
        </header>
    )
}
