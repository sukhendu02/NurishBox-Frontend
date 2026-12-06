import { useState } from 'react'
import { Copy, Check, ShoppingBag } from 'lucide-react'

export default function OrderItemsCard({
    orderNumber,
    placedAt,
    items = [],
}) {
    const [copied, setCopied] = useState(false)

    const copyOrderId = async () => {
        if (!orderNumber) return

        try {
            await navigator.clipboard.writeText(orderNumber)
            setCopied(true)
        } catch {
            setCopied(false)
        }
    }

    return (
        <section className="overflow-hidden rounded-2xl border border-brand-tint/60 bg-white">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-brand-tint/60 p-4 sm:p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-surface">
                    <ShoppingBag size={20} className="text-brand-primary" />
                </div>

                <div>
                    <h2 className="font-semibold text-brand-dark sm:text-lg">
                        Order Items
                    </h2>

                    <p className="text-xs text-text-brand/70">
                        {items.length} {items.length === 1 ? 'product' : 'products'}
                    </p>
                </div>
            </div>

            {/* Order information */}
            <div className="border-b border-brand-tint/60 p-4 sm:px-5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-text-brand/70">Order ID:</span>

                    <span className="break-all text-sm font-medium text-brand-dark">
                        #{orderNumber}
                    </span>

                    <button
                        type="button"
                        onClick={copyOrderId}
                        aria-label="Copy order ID"
                        className="rounded-md p-1 text-text-brand/50 hover:bg-brand-surface hover:text-brand-primary"
                    >
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                </div>

                {placedAt && (
                    <p className="mt-1 text-xs text-text-brand/50">
                        Placed on {placedAt}
                    </p>
                )}
            </div>

            {/* Items */}
            <div className="divide-y divide-brand-tint/60 px-4 sm:px-5">
                {items.map((item, index) => (
                    <div
                        key={item.id ?? index}
                        className="flex items-center gap-3 py-4"
                    >
                        {item.imageUrl && (
                            <img
                                src={item.imageUrl}
                                alt={item.name}
                                loading="lazy"
                                className="h-14 w-14 shrink-0 rounded-xl object-cover sm:h-16 sm:w-16"
                            />
                        )}

                        <div className="min-w-0 flex-1">
                            <h3 className="break-words text-sm font-medium text-brand-dark sm:text-base">
                                {item.name}
                            </h3>

                            <p className="mt-1 text-xs text-text-brand/70 sm:text-sm">
                                {item.quantity} × ₹{Number(item.unitPrice).toFixed(2)}
                            </p>
                        </div>

                        <span className="shrink-0 text-sm font-semibold text-brand-dark sm:text-base">
                            ₹{Number(item.total).toFixed(2)}
                        </span>
                    </div>
                ))}
            </div>
        </section>
    )
}
