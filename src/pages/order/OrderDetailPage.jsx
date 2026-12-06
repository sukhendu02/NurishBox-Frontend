import OrderDetailsHeader from '../../components/order/OrderDetailsHeader'
import OrderStatusCard from '../../components/order/OrderStatusCard'
import OrderItemsCard from '../../components/order/OrderItemsCard'
import BillSummaryCard from '../../components/order/BillSummaryCard'
import CustomerDetailsCard from '../../components/order/CustomerDetailsCard'
import RefundDetailsCard from '../../components/order/RefundDetailsCard'
import OrderRatingCard from '../../components/order/OrderRatingCard'
import KitchenLicense from '../../components/order/KitchenLicense'
import InvoiceDownload from '../../components/order/InvoiceDownload'

function SkeletonLine({ width = 'max-w-full' }) {
    return <div className={`h-3 w-full rounded-full bg-brand-surface ${width}`} />
}

function OrderDetailSkeleton({ onBack }) {
    return (
        <div className="flex min-w-0 flex-col gap-4">
            <OrderDetailsHeader onBack={onBack} />
            <div role="status" aria-label="Loading order details" aria-busy="true"
                className="animate-pulse motion-reduce:animate-none">
                <span className="sr-only">Loading order details…</span>
                <div aria-hidden="true" className="space-y-4">
                    <section className="flex items-center gap-4 rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5">
                        <div className="h-12 w-12 shrink-0 rounded-full bg-brand-surface" />
                        <div className="w-full max-w-52 space-y-3">
                            <SkeletonLine width="max-w-36" />
                            <SkeletonLine width="w-full" />
                        </div>
                    </section>

                    <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                        <section className="min-w-0 rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5">
                            <div className="flex items-center gap-3 border-b border-brand-tint/60 pb-4">
                                <div className="h-10 w-10 shrink-0 rounded-full bg-brand-surface" />
                                <SkeletonLine width="max-w-32" />
                            </div>
                            <div className="space-y-3 border-b border-brand-tint/60 py-4">
                                <SkeletonLine width="max-w-48" />
                                <SkeletonLine width="max-w-28" />
                            </div>
                            {[1, 2].map((item) => (
                                <div key={item} className="flex items-center gap-3 py-4">
                                    <div className="h-14 w-14 shrink-0 rounded-xl bg-brand-surface" />
                                    <div className="flex-1 space-y-3">
                                        <SkeletonLine width="max-w-40" />
                                        <SkeletonLine width="max-w-24" />
                                    </div>
                                    <SkeletonLine width="max-w-14" />
                                </div>
                            ))}
                        </section>

                        <section className="min-w-0 space-y-5 rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5 lg:col-start-2 lg:row-span-2">
                            <div className="flex items-center gap-3 border-b border-brand-tint/60 pb-4">
                                <div className="h-10 w-10 shrink-0 rounded-full bg-brand-surface" />
                                <SkeletonLine width="max-w-32" />
                            </div>
                            {[1, 2, 3, 4].map((row) => (
                                <div key={row} className="flex justify-between gap-4">
                                    <SkeletonLine width="max-w-32" />
                                    <SkeletonLine width="max-w-16" />
                                </div>
                            ))}
                            <div className="flex justify-between gap-4 border-t border-brand-tint/60 pt-4">
                                <SkeletonLine width="max-w-28" />
                                <SkeletonLine width="max-w-20" />
                            </div>
                        </section>

                        <section className="min-w-0 space-y-5 rounded-2xl border border-brand-tint/60 bg-white p-4 sm:p-5 lg:col-start-1 lg:row-start-2">
                            {[1, 2, 3].map((row) => (
                                <div key={row} className="flex items-center gap-4">
                                    <div className="h-9 w-9 shrink-0 rounded-full bg-brand-surface" />
                                    <div className="flex-1 space-y-3">
                                        <SkeletonLine width="max-w-32" />
                                        <SkeletonLine width="max-w-48" />
                                    </div>
                                </div>
                            ))}
                        </section>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function OrderDetailPage({
    order,
    loading = false,
    onBack,
    onSupport,
    onRate,
    onDownloadInvoice,
    downloadingInvoice = false,
}) {
    if (loading) return <OrderDetailSkeleton onBack={onBack} />
    if (!order) return null

    const canShowRating = order.status === 'DELIVERED' || order.status === 'REFUNDED'
    const isPaid = order.paymentStatus === 'PAID'

    const canDownloadInvoice =
        order.actions?.canDownloadInvoice === true

    const downloadInvoice = canDownloadInvoice
        ? onDownloadInvoice
        : undefined

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <OrderDetailsHeader
                onBack={onBack}
                onSupport={onSupport}
            />

            <OrderStatusCard
                status={order.status}
                displayStatus={order.displayStatus}
                description={order.statusDescription}
            />

            <div
                className="
          grid min-w-0 grid-cols-1 items-start gap-4
          lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]
        "
            >
                {/* Order Items */}
                <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                    <OrderItemsCard
                        orderNumber={order.orderNumber}
                        placedAt={order.placedAt}
                        items={order.items}
                    />
                </div>

                {/* Bill Summary */}
                <div className="min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
                    <div className="flex flex-col gap-4">
                        <BillSummaryCard
                            subtotal={order.bill?.subtotal}
                            deliveryFee={order.bill?.deliveryFee}
                            originalDeliveryFee={order.bill?.originalDeliveryFee}
                            tax={order.bill?.tax}
                            packagingFee={order.bill?.packagingFee}
                            couponCode={order.bill?.couponCode}
                            couponDiscount={order.bill?.couponDiscount}
                            totalAmount={order.bill?.totalAmount}
                            totalSavings={order.bill?.totalSavings}
                            isPaid={isPaid}
                            onDownloadInvoice={downloadInvoice}
                            downloading={downloadingInvoice}
                        />

                        {canShowRating && (
                            <div className="hidden lg:block">
                                <OrderRatingCard
                                    isRated={order.isRated}
                                    rating={order.rating}
                                    onRate={onRate}
                                />
                            </div>
                        )}

                        {canDownloadInvoice && onDownloadInvoice && (
                            <div className="hidden lg:block">
                                <InvoiceDownload
                                    onDownload={onDownloadInvoice}
                                    downloading={downloadingInvoice}
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Customer Details */}
                <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-2">
                    <CustomerDetailsCard
                        customerName={order.customer?.name}
                        phone={order.customer?.phone}
                        paymentMethod={order.paymentMethod}
                        paymentStatus={order.paymentStatus}
                        paymentDate={order.paymentDate}
                        address={order.deliveryAddress}
                        specialInstructions={order.specialInstructions}
                    />

                    <RefundDetailsCard
                        cancellationReason={order.cancellationReason}
                        cancelledAt={order.cancelledAt}
                        refunds={order.refunds}
                    />

                    {canShowRating && (
                        <div className="lg:hidden">
                            <OrderRatingCard
                                isRated={order.isRated}
                                rating={order.rating}
                                onRate={onRate}
                            />
                        </div>
                    )}

                    <KitchenLicense
                        licenseNumber={order.fssaiLicenseNumber}
                    />
                </div>
            </div>

            {/* Mobile Invoice */}
            {canDownloadInvoice && onDownloadInvoice && (
                <div className="sticky bottom-0 z-20 lg:hidden">
                    <InvoiceDownload
                        onDownload={onDownloadInvoice}
                        downloading={downloadingInvoice}
                    />
                </div>
            )}
        </div>
    )
}
