
import { Phone, Star, UserRound, Info } from "lucide-react";

const DeliveryPartnerCard = ({ driver, onCall }) => {
    if (!driver) return null;

    return (
        <section className="border-b border-gray-100 py-4">

            <div className="flex items-center gap-3 sm:gap-4">

                {/* Driver avatar */}
                <div className="flex size-14 shrink-0 items-center
          justify-center overflow-hidden rounded-full
          bg-brand-primary/10 sm:size-16">

                    {driver.avatar ? (
                        <img
                            src={driver.avatar}
                            alt={driver.name}
                            loading="lazy"
                            className="size-full object-cover"
                        />
                    ) : (
                        <UserRound
                            size={28}
                            className="text-brand-primary"
                        />
                    )}
                </div>

                {/* Driver information */}
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold
            text-brand-dark">
                        {driver.name}
                    </h3>

                    {driver.rating != null && (
                        <div className="mt-1 flex flex-wrap items-center
              gap-1.5 text-sm">

                            <Star
                                size={15}
                                className="fill-amber-400 text-amber-400"
                            />

                            <span className="font-semibold">
                                {driver.rating}
                            </span>

                            {driver.totalDeliveries != null && (
                                <span className="text-xs text-gray-500">
                                    ({driver.totalDeliveries} deliveries)
                                </span>
                            )}
                        </div>
                    )}

                    <p className="mt-1 text-xs text-gray-500">
                        Your delivery partner
                    </p>
                </div>

                {/* Call button */}
                {onCall && (
                    <button
                        type="button"
                        aria-label="Call delivery partner"
                        onClick={() => onCall(driver)}
                        className="flex size-12 shrink-0 items-center
              justify-center rounded-full bg-brand-primary/10
              text-brand-primary transition-colors
              hover:bg-brand-primary/20"
                    >
                        <Phone size={21} />
                    </button>
                )}
            </div>

            <div className="mt-4 flex items-start gap-2
        text-xs leading-relaxed text-gray-500">
                <Info size={15} className="mt-0.5 shrink-0" />

                <span>
                    Delivery partners are not penalized for
                    delivery delays.
                </span>
            </div>
        </section>
    );
};

export default DeliveryPartnerCard;
