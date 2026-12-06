import { Star, MessageSquareText } from 'lucide-react'

export default function OrderRatingCard({
    isRated = false,
    rating,
    onRate,
}) {
    if (!isRated && !onRate) return null

    return (
        <section className="rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5">
            <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-energy/15">
                    <Star size={23} className="text-accent-energy" />
                </div>

                <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-brand-dark">
                        {isRated ? 'Your feedback' : 'How was your meal?'}
                    </h2>

                    <p className="mt-1 text-sm text-text-brand/70">
                        {isRated
                            ? 'Thank you for sharing your experience.'
                            : 'Your feedback helps us improve.'}
                    </p>
                </div>
            </div>

            {isRated ? (
                typeof rating === 'number' && (
                    <div className="mt-4 flex items-center gap-1">
                        {Array.from({ length: 5 }, (_, index) => (
                            <Star
                                key={index}
                                size={20}
                                className={
                                    index < rating
                                        ? 'fill-accent-energy text-accent-energy'
                                        : 'text-brand-tint'
                                }
                            />
                        ))}

                        <span className="ml-2 text-sm font-medium text-text-brand/70">
                            {rating}/5
                        </span>
                    </div>
                )
            ) : (
                <button
                    type="button"
                    onClick={onRate}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-brand-primary py-3 text-sm font-semibold text-brand-primary transition hover:bg-brand-surface"
                >
                    <MessageSquareText size={18} />
                    Rate Order
                </button>
            )}
        </section>
    )
}
