
import { ShieldCheck } from "lucide-react";

const DeliveryOTP = ({ otp }) => {
    if (otp == null || otp === "") return null;

    return (
        <section className="flex flex-wrap items-center
      justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-4 ring-1 ring-black/5">

            <div className="flex min-w-0 items-start gap-2.5">

                <ShieldCheck
                    size={22}
                    className="mt-0.5 shrink-0 text-brand-primary"
                />

                <div>
                    <h3 className="text-sm font-semibold text-brand-dark">
                        Delivery OTP
                    </h3>

                    <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Share only when you receive your order.
                    </p>
                </div>
            </div>

            <div
                aria-label={`Delivery OTP ${String(otp)}`}
                className="flex flex-wrap gap-1.5"
            >
                {String(otp).split("").map((digit, index) => (
                    <span
                        key={index}
                        className="flex size-9 items-center justify-center
              rounded-lg bg-white text-lg font-bold
              text-brand-primary"
                    >
                        {digit}
                    </span>
                ))}
            </div>
        </section>
    );
};

export default DeliveryOTP;
