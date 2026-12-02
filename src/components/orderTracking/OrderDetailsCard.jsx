
import { useState } from "react";
import {
    ChevronRight,
    ChevronUp,
    ReceiptText,
    House,
    Utensils,
} from "lucide-react";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
});

const formatPrice = (value) =>
    value == null ? "—" : currencyFormatter.format(value);

const OrderDetailsCard = ({ order }) => {
    const [expanded, setExpanded] = useState(false);

    const items = order?.items ?? [];
    const isPaid = order?.payment?.status === "PAID";

    return (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-black/5 sm:p-6">

            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold
          tracking-tight text-brand-dark">
                    Order details
                </h3>

                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((prev) => !prev)}
                    className="flex cursor-pointer items-center gap-1 text-sm
            font-medium text-brand-primary"
                >
                    {expanded ? "View less" : "View more"}

                    {expanded ? (
                        <ChevronUp size={17} />
                    ) : (
                        <ChevronRight size={17} />
                    )}
                </button>
            </div>

            {/* Compact product preview */}
            {!expanded && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    {items.slice(0, 5).map((item) => (
                        <ProductImage key={item.id} item={item} />
                    ))}

                    {items.length > 5 && (
                        <button
                            type="button"
                            onClick={() => setExpanded(true)}
                            className="flex size-14 cursor-pointer items-center
                justify-center rounded-xl bg-gray-100
                text-sm font-medium text-gray-600"
                        >
                            +{items.length - 5}
                        </button>
                    )}
                </div>
            )}

            {/* Expanded order details */}
            {expanded && (
                <div className="mt-4 space-y-4">

                    {items.map((item) => (
                        <div key={item.id} className="flex items-center gap-3">

                            <ProductImage item={item} />

                            <div className="min-w-0 flex-1">
                                <h4 className="text-sm font-medium
                  text-brand-dark">
                                    {item.productName}
                                </h4>

                                <p className="mt-1 text-xs text-gray-500">
                                    Qty {item.quantity}
                                </p>
                            </div>

                            <span className="shrink-0 text-sm font-semibold">
                                {formatPrice(item.totalPrice)}
                            </span>
                        </div>
                    ))}

                    <div className="space-y-3 border-t
            border-gray-100 pt-4 text-sm">

                        <PriceRow
                            label="Subtotal"
                            value={formatPrice(order.subtotal)}
                        />

                        <PriceRow
                            label="Delivery fee"
                            value={
                                Number(order.deliveryFee) === 0
                                    ? "Free"
                                    : formatPrice(order.deliveryFee)
                            }
                        />

                        {Number(order.discountAmt) > 0 && (
                            <PriceRow
                                label="Discount"
                                value={`− ${formatPrice(order.discountAmt)}`}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Total */}
            <div className="mt-5 flex items-center
        justify-between gap-3">

                <div className="flex items-center gap-2">
                    <ReceiptText size={20} className="text-gray-500" />

                    <span className="text-sm font-semibold
            text-brand-dark sm:text-base">
                        {isPaid ? "Total amount paid" : "Order total"}
                    </span>
                </div>

                <span className="shrink-0 font-semibold text-brand-dark">
                    {formatPrice(order.totalAmt)}
                </span>
            </div>

            {/* Delivery address */}
            {order.address && (
                <div className="mt-4 flex items-start gap-2.5">

                    <House
                        size={19}
                        className="mt-0.5 shrink-0 text-gray-500"
                    />

                    <div className="min-w-0">
                        <p className="text-sm font-medium text-brand-dark">
                            {order.address.label ?? "Delivery address"}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed
              text-gray-500 sm:text-sm">
                            {[order.address.line1, order.address.line2, order.address.landmark, order.address.city, order.address.state, order.address.pincode].filter(Boolean).join(', ')}
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
};

const ProductImage = ({ item }) => (
    <div className="flex size-14 shrink-0 items-center
    justify-center overflow-hidden rounded-xl bg-gray-100">

        {item.productImage ? (
            <img
                src={item.productImage}
                alt={item.productName}
                loading="lazy"
                className="size-full object-cover"
            />
        ) : (
            <Utensils size={22} className="text-gray-400" />
        )}
    </div>
);

const PriceRow = ({ label, value }) => (
    <div className="flex items-center justify-between gap-3">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-brand-dark">{value}</span>
    </div>
);

export default OrderDetailsCard;
