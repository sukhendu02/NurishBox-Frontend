
import {
    Zap,
    Bike,
    ChefHat,
    ShoppingBag,
    PackageCheck,
    CircleCheck,
    CircleX,
} from "lucide-react";

const STATUS_CONFIG = {
    PENDING: {
        title: "Order pending",
        description: "Waiting for payment or order placement.",
        icon: ShoppingBag,
    },
    FAILED: {
        title: "Order failed",
        description: "Payment could not be completed.",
        icon: CircleX,
    },
    PLACED: {
        title: "Order placed",
        description: "Waiting for kitchen confirmation.",
        icon: ShoppingBag,
    },
    CONFIRMED: {
        title: "Order confirmed",
        description: "Your order has been accepted.",
        icon: CircleCheck,
    },
    PREPARING: {
        title: "Preparing your order",
        description: "Your meal is being freshly prepared.",
        icon: ChefHat,
    },
    PREPARED: {
        title: "Ready for pickup",
        description: "Waiting for your delivery partner.",
        icon: PackageCheck,
    },
    OUT_FOR_DELIVERY: {
        title: "Order on the way",
        description: "Your fresh meal is almost here.",
        icon: Bike,
    },
    DELIVERED: {
        title: "Order delivered",
        description: "Enjoy your fresh and healthy meal!",
        icon: CircleCheck,
    },
    CANCELLED: {
        title: "Order cancelled",
        description: "This order has been cancelled.",
        icon: CircleX,
    },
    REFUNDED: {
        title: "Order refunded",
        description: "This order has been refunded.",
        icon: CircleX,
    },
};

const DeliveryETACard = ({ status, eta }) => {
    const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
    const Icon = config.icon;

    const isDelivered = status === "DELIVERED";
    const isCancelled = status === "CANCELLED" || status === "REFUNDED" || status === "FAILED";
    const isCompleted = isDelivered || isCancelled;

    return (
        <div
            className="flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-black/5 sm:p-6"
        >
            <div className="min-w-0">
                <h2 className="text-sm font-semibold
          text-brand-dark sm:text-base">
                    {config.title}
                </h2>

                {(eta != null || isCompleted) && <div
                    className={`mt-2 flex items-center gap-2
            text-3xl font-bold tracking-tight sm:text-4xl ${isCancelled
                            ? "text-red-600"
                            : "text-brand-primary"
                        }`}
                >
                    {!isCompleted && (
                        <Zap size={27} fill="currentColor" />
                    )}

                    {isDelivered
                        ? "Delivered"
                        : isCancelled
                            ? status === "FAILED" ? "Failed" : status === "REFUNDED" ? "Refunded" : "Cancelled"
                            : eta}
                </div>
                }

                <p className="mt-2 text-xs leading-relaxed
          text-gray-600 sm:text-sm">
                    {config.description}
                </p>
            </div>

            <div
                className={`flex size-20 shrink-0 items-center
          justify-center rounded-full sm:size-24 ${isCancelled
                        ? "bg-red-100 text-red-500"
                        : "bg-brand-primary/10 text-brand-primary"
                    }`}
            >
                <Icon size={44} strokeWidth={1.5} />
            </div>
        </div>
    );
};

export default DeliveryETACard;
