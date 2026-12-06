import {
    PackageCheck,
    Package,
    Clock3,
    CookingPot,
    Bike,
    CircleX,
    Wallet,
    CircleCheck,
} from 'lucide-react'

const STATUS_CONFIG = {
    PENDING: {
        title: 'Awaiting payment',
        icon: Clock3,
        style: 'bg-accent-energy/15 text-text-brand',
    },
    PLACED: {
        title: 'Order placed',
        icon: Package,
        style: 'bg-brand-surface text-brand-primary',
    },
    CONFIRMED: {
        title: 'Order confirmed',
        icon: CircleCheck,
        style: 'bg-brand-surface text-brand-primary',
    },
    PREPARING: {
        title: 'Your meal is being prepared',
        icon: CookingPot,
        style: 'bg-brand-surface text-brand-dark',
    },
    PREPARED: {
        title: 'Your meal is ready',
        icon: PackageCheck,
        style: 'bg-brand-surface text-brand-dark',
    },
    OUT_FOR_DELIVERY: {
        title: 'Order out for delivery',
        icon: Bike,
        style: 'bg-brand-surface text-brand-dark',
    },
    DELIVERED: {
        title: 'Order was delivered',
        icon: PackageCheck,
        style: 'bg-brand-surface text-brand-primary',
    },
    CANCELLED: {
        title: 'Order was cancelled',
        icon: CircleX,
        style: 'bg-accent-energy/15 text-text-brand',
    },
    REFUNDED: {
        title: 'Order refunded',
        icon: Wallet,
        style: 'bg-brand-surface text-text-brand/70',
    },
}

export default function OrderStatusCard({
    status,
    displayStatus,
    description,
}) {
    const config = STATUS_CONFIG[status] ?? {
        title: status || 'Order status',
        icon: Package,
        style: 'bg-brand-surface text-text-brand/70',
    }

    const Icon = config.icon

    return (
        <section className="rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-4">
                <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full sm:h-14 sm:w-14 ${config.style}`}
                >
                    <Icon size={26} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                    <h2 className="text-base font-semibold text-brand-dark sm:text-lg">
                        {displayStatus || config.title}
                    </h2>

                    {description && (
                        <p className="mt-1 text-sm text-text-brand/70">
                            {description}
                        </p>
                    )}
                </div>
            </div>
        </section>
    )
}
