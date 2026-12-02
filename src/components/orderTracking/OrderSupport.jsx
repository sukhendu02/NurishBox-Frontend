
import { Headset, ChevronRight } from "lucide-react";

const OrderSupport = ({ onClick }) => {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-3
        rounded-xl py-4 text-left transition-colors
        hover:bg-gray-50 sm:gap-4"
        >
            <Headset
                size={26}
                strokeWidth={1.6}
                className="shrink-0 text-brand-dark"
            />

            <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold
          text-brand-dark sm:text-base">
                    Need help with this order?
                </h3>

                <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                    Chat with NurishBox support
                </p>
            </div>

            <ChevronRight
                size={21}
                className="shrink-0 text-gray-400"
            />
        </button>
    );
};

export default OrderSupport;
