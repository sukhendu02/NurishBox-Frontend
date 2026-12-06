import { ReceiptText, Download, LoaderCircle } from 'lucide-react'
import SavingsBanner from './SavingsBanner'

const formatAmount = (amount) =>
    `₹${Number(amount ?? 0).toFixed(2)}`

function BillRow({
    label,
    amount,
    highlight = false,
    children,
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span
                className={`text-sm ${highlight ? 'text-brand-primary' : 'text-text-brand/70'
                    }`}
            >
                {label}
            </span>

            <span
                className={`shrink-0 text-sm font-medium ${highlight ? 'text-brand-primary' : 'text-brand-dark'
                    }`}
            >
                {children ?? formatAmount(amount)}
            </span>
        </div>
    )
}

export default function BillSummaryCard({
    subtotal = 0,
    deliveryFee = 0,
    originalDeliveryFee = 0,
    tax = 0,
    packagingFee = 0,
    couponDiscount = 0,
    couponCode,
    totalAmount = 0,
    totalSavings = 0,
    isPaid = false,
    onDownloadInvoice,
    downloading = false,
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-brand-tint/60 bg-white">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-brand-tint/60 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-surface">
                        <ReceiptText size={21} className="text-brand-primary" />
                    </div>

                    <h2 className="font-semibold text-brand-dark sm:text-lg">
                        Bill Summary
                    </h2>
                </div>

                {onDownloadInvoice && (
                    <button
                        type="button"
                        aria-label="Download invoice"
                        disabled={downloading}
                        onClick={onDownloadInvoice}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-tint/60 text-brand-primary transition hover:bg-brand-surface disabled:opacity-50"
                    >
                        {downloading ? (
                            <LoaderCircle size={19} className="animate-spin" />
                        ) : (
                            <Download size={19} />
                        )}
                    </button>
                )}
            </div>

            {/* Charges */}
            <div className="space-y-4 p-4 sm:p-5">
                <BillRow label="Item total" amount={subtotal} />

                {Number(tax) > 0 && (
                    <BillRow label="GST (government taxes)" amount={tax} />
                )}

                {Number(packagingFee) > 0 && (
                    <BillRow label="Packaging charges" amount={packagingFee} />
                )}

                <BillRow label="Delivery fee">
                    {Number(deliveryFee) === 0 ? (
                        <span className="flex items-center gap-2">
                            {Number(originalDeliveryFee) > 0 && (
                                <span className="text-text-brand/50 line-through">
                                    {formatAmount(originalDeliveryFee)}
                                </span>
                            )}

                            <span className="font-semibold text-brand-primary">
                                FREE
                            </span>
                        </span>
                    ) : (
                        formatAmount(deliveryFee)
                    )}
                </BillRow>

                {Number(couponDiscount) > 0 && (
                    <BillRow
                        label={
                            <span className="block">
                                Coupon applied

                                {couponCode && (
                                    <span className="mt-1 block break-all text-xs font-semibold">
                                        {couponCode}
                                    </span>
                                )}
                            </span>
                        }
                        highlight
                    >
                        − {formatAmount(couponDiscount)}
                    </BillRow>
                )}

                <div className="border-t border-dashed border-brand-tint/60 pt-4">
                    <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-brand-dark">
                            Grand Total
                        </span>

                        <span className="text-lg font-bold text-brand-dark sm:text-xl">
                            {formatAmount(totalAmount)}
                        </span>
                    </div>

                    {isPaid && (
                        <div className="mt-3 flex items-center justify-between">
                            <span className="text-sm font-medium text-brand-primary">
                                Paid
                            </span>

                            <span className="font-semibold text-brand-primary">
                                {formatAmount(totalAmount)}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            <SavingsBanner amount={totalSavings} />
        </section>
    )
}
