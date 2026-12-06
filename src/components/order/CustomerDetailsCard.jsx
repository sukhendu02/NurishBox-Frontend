import {
    UserRound,
    Wallet,
    CalendarCheck,
    MapPin,
    NotebookPen,
} from 'lucide-react'

function DetailRow({ icon: Icon, title, children }) {
    return (
        <div className="flex items-start gap-4 px-4 py-5 sm:px-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-surface">
                <Icon
                    size={19}
                    strokeWidth={1.8}
                    className="text-text-brand/70"
                />
            </div>

            <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-brand-dark sm:text-base">
                    {title}
                </h3>

                <div className="mt-1 break-words text-sm leading-relaxed text-text-brand/70">
                    {children}
                </div>
            </div>
        </div>
    )
}

function maskPhone(phone) {
    if (!phone) return ''

    const digits = String(phone).replace(/\D/g, '')

    if (digits.length < 4) return 'XXXX'

    return `XXXXXX${digits.slice(-4)}`
}

export default function CustomerDetailsCard({
    customerName,
    phone,
    paymentMethod,
    paymentStatus,
    paymentDate,
    address,
    specialInstructions,
}) {
    return (
        <section className="divide-y divide-dashed divide-brand-tint/60 overflow-hidden rounded-2xl border border-brand-tint/60 bg-white">
            {customerName && (
                <DetailRow icon={UserRound} title={customerName}>
                    {phone && <p>{maskPhone(phone)}</p>}
                </DetailRow>
            )}

            <DetailRow icon={Wallet} title="Payment method">
                <p>{paymentMethod || 'Not available'}</p>

                {paymentStatus === 'PAID' && (
                    <span className="mt-1 inline-block text-xs font-medium text-brand-primary">
                        Payment completed
                    </span>
                )}
            </DetailRow>

            {paymentDate && (
                <DetailRow icon={CalendarCheck} title="Payment date">
                    {paymentDate}
                </DetailRow>
            )}

            {address && (
                <DetailRow icon={MapPin} title="Delivery address">
                    {address}
                </DetailRow>
            )}

            {specialInstructions && (
                <DetailRow icon={NotebookPen} title="Delivery instructions">
                    {specialInstructions}
                </DetailRow>
            )}
        </section>
    )
}
