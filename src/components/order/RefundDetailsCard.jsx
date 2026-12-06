import { Wallet, CircleX } from 'lucide-react'

const REFUND_STATUS = {
    PENDING: {
        label: 'Refund pending',
    },
    PROCESSING: {
        label: 'Refund processing',
    },
    PROCESSED: {
        label: 'Refund completed',
    },
    FAILED: {
        label: 'Refund pending resolution',
    },
}

export default function RefundDetailsCard({
    cancellationReason,
    cancelledAt,
    refunds = [],
}) {
    if (!cancellationReason && !refunds.length) return null

    return (
        <section className="space-y-4 rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5">
            {cancellationReason && (
                <div className="flex items-start gap-3">
                    <CircleX
                        size={22}
                        className="shrink-0 text-text-brand"
                    />

                    <div>
                        <h2 className="font-semibold text-brand-dark">
                            Cancellation Details
                        </h2>

                        <p className="mt-1 text-sm text-text-brand/70">
                            {cancellationReason}
                        </p>

                        {cancelledAt && (
                            <p className="mt-1 text-xs text-text-brand/50">
                                {cancelledAt}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {refunds.length > 0 && (
                <div>
                    <div className="flex items-center gap-3">
                        <Wallet size={22} className="text-brand-primary" />

                        <h2 className="font-semibold text-brand-dark">
                            Refund Details
                        </h2>
                    </div>

                    <div className="mt-4 divide-y divide-brand-tint/60">
                        {refunds.map((refund) => {
                            const config = REFUND_STATUS[refund.status] ?? {
                                label: refund.status,
                            }

                            return (
                                <div
                                    key={refund.id}
                                    className="space-y-3 py-4 first:pt-0 last:pb-0"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-lg font-semibold text-brand-dark">
                                            ₹{Number(refund.amount).toFixed(2)}
                                        </span>

                                        <span
                                            className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600"
                                        >
                                            {config.label}
                                        </span>
                                    </div>

                                    {refund.reason && (
                                        <p className="text-sm text-text-brand/70">
                                            {refund.reason}
                                        </p>
                                    )}

                                    {refund.reference && (
                                        <p className="break-all text-xs text-text-brand/50">
                                            Refund reference: {refund.reference}
                                        </p>
                                    )}

                                    {refund.processedAt && (
                                        <p className="text-xs text-text-brand/50">
                                            Processed on {refund.processedAt}
                                        </p>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </section>
    )
}
