
import { useEffect, useRef, useState } from "react";
import {
    ShoppingBag,
    Check,
    Clock,
    ArrowRight,
    CircleAlert,
    LoaderCircle,
    ShieldCheck,
} from "lucide-react";

const PROCESSING_STEPS = [
    "Validating your order",
    "Processing payment",
    "Confirming with the kitchen",
];

const COD_PROCESSING_STEPS = [
    "Validating your order",
    "Setting up cash on delivery",
    "Confirming with the kitchen",
];

const OrderPlacementStatus = ({
    status,
    isVerifying = false,
    paymentMethod,
    order = null,
    error = null,
    onRetry,
    onClose,
    onTrackOrder,
    onViewOrder,
}) => {
    const [showConfirmation, setShowConfirmation] = useState(false);

    useEffect(() => {
        if (status !== "success") return;

        const timer = setTimeout(() => {
            setShowConfirmation(true);
        }, 2500);

        return () => clearTimeout(timer);
    }, [status]);

    if (!status || status === "idle") return null;

    const isCelebrating =
        status === "success" && !showConfirmation;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Order placement status"
            className={`fixed inset-0 z-[100] overflow-y-auto
        ${isCelebrating ? "bg-brand-primary" : "bg-white"}`}
        >
            <div
                className="flex min-h-dvh w-full flex-col
          items-center justify-center px-6 py-10"
                aria-live="polite"
            >
                {status === "loading" && (
                    <LoadingScreen isVerifying={isVerifying} paymentMethod={paymentMethod} />
                )}

                {isCelebrating && <SuccessScreen />}

                {status === "success" && showConfirmation && (
                    <ConfirmationScreen
                        order={order}
                        onTrackOrder={onTrackOrder}
                        onViewOrder={onViewOrder}
                    />
                )}

                {status === "failed" && (
                    <FailureScreen
                        order={order}
                        error={error}
                        onRetry={onRetry}
                        onClose={onClose}
                        onTrackOrder={onTrackOrder}
                    />
                )}
            </div>
        </div>
    );
};

export default OrderPlacementStatus;


// ─────────────────────────────────────
// Loading Screen
// ─────────────────────────────────────

const LoadingScreen = ({ isVerifying, paymentMethod }) => {
    const steps = paymentMethod === 'COD' ? COD_PROCESSING_STEPS : PROCESSING_STEPS;
    const [currentStep, setCurrentStep] = useState(isVerifying ? 1 : 0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentStep((step) => Math.min(step + 1, steps.length - 1));
        }, 850);
        return () => clearInterval(timer);
    }, [steps.length]);

    const message = isVerifying
        ? "Verifying your payment"
        : paymentMethod === 'COD'
            ? "Placing your cash on delivery order"
            : "Preparing secure payment";

    return (
        <div className="w-full max-w-md text-center">

            {/* Animated loader */}
            <div className="relative mx-auto mb-8 flex size-24
        items-center justify-center">

                <div className="absolute inset-0 rounded-full
          border-[5px] border-brand-primary/10" />

                <div className="absolute inset-0 animate-spin
          rounded-full border-[5px] border-transparent
          border-t-brand-primary border-r-brand-primary" />

                <ShoppingBag
                    size={32}
                    strokeWidth={1.5}
                    className="text-brand-primary"
                />
            </div>

            <h1 className="text-2xl font-semibold tracking-tight
        text-brand-dark sm:text-3xl">
                {message}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-gray-500">
                {isVerifying ? "We're confirming your payment." : "We're confirming your order."}
                <br />
                This will only take a moment.
            </p>

            <ol className="mx-auto mt-8 w-fit space-y-5 text-left">
                {steps.map((label, index) => {
                    const completed = index < currentStep;
                    const active = index === currentStep;

                    return (
                        <li key={label} aria-current={active ? 'step' : undefined} className={`flex items-center gap-3 text-sm transition-colors duration-300 ${completed
                            ? 'text-brand-primary'
                            : active
                                ? 'font-medium text-brand-dark'
                                : 'text-gray-400'}`}>
                            {completed ? (
                                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-primary/10">
                                    <Check size={14} strokeWidth={2.5} />
                                </span>
                            ) : active ? (
                                <LoaderCircle size={24} className="shrink-0 animate-spin text-brand-primary" />
                            ) : (
                                <span className="size-6 shrink-0 rounded-full border border-gray-200" />
                            )}
                            <span>{label}</span>
                        </li>
                    );
                })}
            </ol>

            <p className="mt-10 text-xs text-gray-400">
                Please don&apos;t refresh or close this page.
            </p>
        </div>
    );
};


// ─────────────────────────────────────
// Full-screen Success Animation
// ─────────────────────────────────────

const SuccessScreen = () => {
    return (
        <div className="flex flex-col items-center text-center
      text-white">

            <div className="relative flex size-36 items-center
        justify-center sm:size-44">

                {/* Ripple animation */}
                <div className="absolute inset-0 animate-ping
          rounded-full border border-white/30
          motion-reduce:animate-none" />

                <div className="absolute inset-0 rounded-full
          bg-white/10" />

                <div className="relative flex size-28 items-center
          justify-center rounded-full bg-white
          sm:size-32">

                    <svg
                        viewBox="0 0 64 64"
                        className="size-16 text-brand-primary
              sm:size-20"
                        fill="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M14 32L26 44L50 20"
                            stroke="currentColor"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray="80"
                            strokeDashoffset="0"
                        >
                            <animate
                                attributeName="stroke-dashoffset"
                                from="80"
                                to="0"
                                dur="0.6s"
                                fill="freeze"
                            />
                        </path>
                    </svg>

                </div>
            </div>

            <h1 className="mt-8 text-3xl font-semibold
        tracking-tight sm:text-4xl">
                Order successful!
            </h1>

            <p className="mt-3 text-sm text-white/80 sm:text-base">
                Good food is on its way.
            </p>

            <div className="mt-10 flex items-center gap-2
        text-xs text-white/70">
                <LoaderCircle size={14} className="animate-spin" />
                Preparing your confirmation
            </div>
        </div>
    );
};


// ─────────────────────────────────────
// Order Confirmation Screen
// ─────────────────────────────────────

const ConfirmationScreen = ({
    order,
    onTrackOrder,
    onViewOrder,
}) => {
    const [secondsLeft, setSecondsLeft] = useState(3);
    const trackRef = useRef(onTrackOrder);
    const redirectRef = useRef(null);
    const countdownRef = useRef(null);
    const orderId = order?.id;
    const canTrack = Boolean(onTrackOrder);

    useEffect(() => {
        trackRef.current = onTrackOrder;
    }, [onTrackOrder]);

    useEffect(() => {
        if (!orderId || !canTrack) return;

        countdownRef.current = setInterval(() => {
            setSecondsLeft((seconds) => Math.max(0, seconds - 1));
        }, 1000);
        redirectRef.current = setTimeout(() => {
            trackRef.current?.(orderId);
        }, 3000);

        return () => {
            clearInterval(countdownRef.current);
            clearTimeout(redirectRef.current);
        };
    }, [orderId, canTrack]);

    const cancelRedirect = () => {
        clearInterval(countdownRef.current);
        clearTimeout(redirectRef.current);
    };

    const isPaid = order?.payment?.status === "PAID";

    const formattedAmount = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
    }).format(Number(order?.totalAmt ?? 0));

    return (
        <div className="w-full max-w-md">

            <div className="text-center">
                <div className="mx-auto flex size-14 items-center
          justify-center rounded-full bg-brand-primary/10">
                    <Check
                        size={28}
                        strokeWidth={2.5}
                        className="text-brand-primary"
                    />
                </div>

                <h1 className="mt-5 text-2xl font-semibold
          tracking-tight text-brand-dark sm:text-3xl">
                    Your order is placed
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    The kitchen will confirm it soon.
                </p>
            </div>

            {/* Order information */}
            <div className="mt-8 rounded-2xl border
        border-gray-200 p-5 sm:p-6">

                {order?.eta != null && <div className="flex items-center gap-4 rounded-xl
          bg-brand-primary/5 p-4">

                    <Clock
                        size={30}
                        strokeWidth={1.5}
                        className="shrink-0 text-brand-primary"
                    />

                    <div>
                        <p className="text-xs text-gray-500">
                            Estimated delivery
                        </p>

                        <p className="mt-1 text-2xl font-semibold
              tracking-tight text-brand-dark">
                            {order.eta}
                        </p>
                    </div>
                </div>}

                {order?.eta != null && <div className="my-5 border-t border-gray-100" />}

                <div className="space-y-4">
                    <DetailRow
                        label="Order number"
                        value={order?.orderNumber ?? "—"}
                    />

                    <DetailRow
                        label={isPaid ? "Amount paid" : "Order total"}
                        value={formattedAmount}
                    />

                    <DetailRow
                        label="Payment method"
                        value={order?.payment?.method === 'COD' ? 'Cash on delivery' : order?.payment?.method === 'RAZORPAY' ? 'Online payment' : '—'}
                    />

                    <DetailRow
                        label="Payment status"
                        value={
                            isPaid ? (
                                <span className="flex items-center gap-1.5
                  text-brand-primary">
                                    <ShieldCheck size={16} />
                                    Successful
                                </span>
                            ) : (
                                order?.payment?.method === "COD"
                                    ? "Pay on delivery"
                                    : order?.payment?.status ?? "Pending"
                            )
                        }
                    />
                </div>
            </div>

            {/* Actions */}
            {order?.id && onTrackOrder && (
                <p role="status" className="mt-5 text-center text-sm text-gray-500">
                    Redirecting to tracking in {secondsLeft}s
                </p>
            )}
            <div className="mt-5 space-y-3">
                <button
                    type="button"
                    onClick={() => {
                        cancelRedirect();
                        onTrackOrder?.(order?.id);
                    }}
                    disabled={!order?.id}
                    className="flex w-full items-center justify-center
            gap-2 rounded-xl bg-brand-primary px-5 py-4
            text-sm font-semibold text-white transition-colors
            hover:bg-brand-dark"
                >
                    Track my order
                    <ArrowRight size={18} />
                </button>

                <button
                    type="button"
                    onClick={() => {
                        cancelRedirect();
                        onViewOrder?.(order?.id);
                    }}
                    disabled={!order?.id}
                    className="w-full rounded-xl border border-gray-200
            px-5 py-4 text-sm font-medium text-brand-dark
            transition-colors hover:bg-gray-50"
                >
                    View all orders
                </button>
            </div>
        </div>
    );
};


// ─────────────────────────────────────
// Failure Screen
// ─────────────────────────────────────

const FailureScreen = ({ order, error, onRetry, onClose, onTrackOrder }) => {
    return (
        <div className="w-full max-w-md">

            <div className="text-center">
                <div className="relative mx-auto flex size-24
          items-center justify-center rounded-full bg-red-50">

                    <div className="absolute -inset-3 rounded-full
            border border-red-100" />

                    <CircleAlert
                        size={48}
                        strokeWidth={1.5}
                        className="text-red-500"
                    />
                </div>

                <h1 className="mt-8 text-2xl font-semibold
          tracking-tight text-brand-dark sm:text-3xl">
                    {order?.id ? "Couldn't confirm your payment" : "Couldn't place your order"}
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-gray-500">
                    {order?.id ? "Your order was created, but payment is not confirmed." : "We couldn't complete your order."}
                    <br />
                    {order?.id ? "Check its status before trying to pay again." : "Please try again."}
                </p>
            </div>

            <div className="mt-8 rounded-2xl border
        border-gray-200 p-5 sm:p-6">

                <h3 className="text-sm font-semibold text-brand-dark">
                    {order?.id ? 'Payment confirmation failed' : 'Order placement failed'}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                    {error ??
                        "Something went wrong while processing your order."}
                </p>

                {error?.referenceId && (
                    <>
                        <div className="my-4 border-t border-gray-100" />

                        <DetailRow
                            label="Reference ID"
                            value={error.referenceId}
                        />
                    </>
                )}

                <div className="mt-4">
                    <DetailRow
                        label="Order status"
                        value={<span className="text-red-500">Failed</span>}
                    />
                </div>
            </div>

            <div className="mt-5 space-y-3">
                {order?.id && onTrackOrder && (
                    <button type="button" onClick={() => onTrackOrder(order.id)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-4 text-sm font-semibold text-white">
                        View order status <ArrowRight size={18} />
                    </button>
                )}
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="flex w-full items-center justify-center
              gap-2 rounded-xl bg-brand-primary px-5 py-4
              text-sm font-semibold text-white
              transition-colors hover:bg-brand-dark"
                    >
                        Try again
                        <ArrowRight size={18} />
                    </button>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-xl border border-gray-200
            px-5 py-4 text-sm font-medium text-brand-dark
            transition-colors hover:bg-gray-50"
                >
                    {order?.id ? 'View all orders' : 'Return to checkout'}
                </button>
            </div>

            <p className="mt-6 text-center text-xs
        leading-relaxed text-gray-400">
                If money was deducted, verify your payment status
                before attempting another payment.
            </p>
        </div>
    );
};


// ─────────────────────────────────────
// Reusable Detail Row
// ─────────────────────────────────────

const DetailRow = ({ label, value }) => (
    <div className="flex items-center justify-between
    gap-4 text-sm">
        <span className="shrink-0 text-gray-500">
            {label}
        </span>

        <span className="min-w-0 break-words text-right
      font-medium text-brand-dark">
            {value}
        </span>
    </div>
);
