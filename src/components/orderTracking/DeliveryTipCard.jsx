
import { useState } from "react";
import {
    Cookie,
    Coffee,
    Sandwich,
    Utensils,
    Plus,
    HeartHandshake,
    LoaderCircle,
} from "lucide-react";

const TIP_OPTIONS = [
    { amount: 10, icon: Cookie },
    { amount: 20, icon: Coffee },
    { amount: 40, icon: Sandwich },
    { amount: 50, icon: Utensils },
];

const DeliveryTipCard = ({ onAddTip, maxTip = 500 }) => {
    const [selected, setSelected] = useState(null);
    const [customAmount, setCustomAmount] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [addedTip, setAddedTip] = useState(null);

    const amount =
        selected === "custom" ? Number(customAmount) : selected;

    const isValid =
        Number.isInteger(amount) &&
        amount > 0 &&
        amount <= maxTip;

    const handleAddTip = async () => {
        if (!isValid || loading || !onAddTip) return;

        try {
            setLoading(true);
            setError("");

            await onAddTip(amount);

            setAddedTip(amount);
        } catch {
            setError("Unable to add tip. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const selectAmount = (value) => {
        setSelected(value);
        setError("");
    };

    return (
        <section className="overflow-hidden rounded-2xl
      bg-gray-50">

            {/* Header */}
            <div className="flex items-center gap-4
        bg-brand-primary/10 p-4 sm:p-5">

                <div className="flex-1">
                    <h3 className="font-semibold text-brand-dark">
                        Reward your delivery hero
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed
            text-gray-600 sm:text-sm">
                        100% of your tip goes directly to
                        your delivery partner.
                    </p>
                </div>

                <HeartHandshake
                    size={42}
                    strokeWidth={1.5}
                    className="shrink-0 text-brand-primary"
                />
            </div>

            <div className="p-3 sm:p-4">
                {addedTip !== null ? (
                    <p className="py-3 text-center text-sm
            font-medium text-brand-primary">
                        Thank you for your ₹{addedTip} tip!
                    </p>
                ) : (
                    <>
                        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">

                            {TIP_OPTIONS.map(({ amount, icon: Icon }) => (
                                <button
                                    key={amount}
                                    type="button"
                                    disabled={loading}
                                    aria-pressed={selected === amount}
                                    onClick={() => selectAmount(amount)}
                                    className={`flex min-w-0 flex-col items-center
                    justify-center gap-2 rounded-xl border
                    px-1 py-4 transition-colors ${selected === amount
                                            ? "border-brand-primary bg-brand-primary/10"
                                            : "border-transparent bg-white"
                                        }`}
                                >
                                    <Icon
                                        size={23}
                                        strokeWidth={1.6}
                                        className="text-brand-primary"
                                    />

                                    <span className="text-xs font-semibold
                    text-brand-dark sm:text-sm">
                                        ₹{amount}
                                    </span>
                                </button>
                            ))}

                            <button
                                type="button"
                                disabled={loading}
                                aria-pressed={selected === "custom"}
                                onClick={() => selectAmount("custom")}
                                className={`flex flex-col items-center
                  justify-center gap-2 rounded-xl border
                  px-1 py-4 ${selected === "custom"
                                        ? "border-brand-primary bg-brand-primary/10"
                                        : "border-transparent bg-white"
                                    }`}
                            >
                                <Plus size={23} className="text-brand-primary" />

                                <span className="text-[10px] font-medium
                  text-brand-dark sm:text-xs">
                                    Custom
                                </span>
                            </button>
                        </div>

                        {selected === "custom" && (
                            <input
                                type="number"
                                min={1}
                                max={maxTip}
                                step={1}
                                disabled={loading}
                                value={customAmount}
                                onChange={(e) => setCustomAmount(e.target.value)}
                                placeholder="Enter tip amount"
                                aria-label="Custom tip amount in rupees"
                                className="mt-3 w-full rounded-xl border
                  border-gray-200 bg-white px-4 py-3
                  text-sm outline-none
                  focus:border-brand-primary"
                            />
                        )}

                        {selected !== null && (
                            <button
                                type="button"
                                disabled={!isValid || loading || !onAddTip}
                                onClick={handleAddTip}
                                className="mt-3 flex w-full items-center
                  justify-center gap-2 rounded-xl
                  bg-brand-primary py-3 text-sm font-semibold
                  text-white hover:bg-brand-dark
                  disabled:cursor-not-allowed
                  disabled:opacity-50"
                            >
                                {loading ? (
                                    <LoaderCircle size={18} className="animate-spin" />
                                ) : (
                                    `Add ₹${isValid ? amount : 0} tip`
                                )}
                            </button>
                        )}

                        {error && (
                            <p role="alert" className="mt-2 text-xs text-red-500">
                                {error}
                            </p>
                        )}
                    </>
                )}
            </div>
        </section>
    );
};

export default DeliveryTipCard;
