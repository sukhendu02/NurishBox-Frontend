import { useRef } from "react";
import {
  AlertTriangle,
  Flame,
  Minus,
  Plus,
  Scale,
  ShoppingBag,
  Star,
  Timer,
  UtensilsCrossed,
} from "lucide-react";
import Popup from "../ui/Popup";
import FoodBadge from "./FoodBadge";
import { formatPrice, getDiscount, isInStock } from "../../utils/productUtils";

export default function ProductDetailPopup({ product, onClose, qty, canOrder, message, onAdd, onMinus, onPlus }) {
  // Keep the product visible while the popup animates closed.
  const lastProduct = useRef(product);
  if (product) lastProduct.current = product;
  const p = product || lastProduct.current;

  return (
    <Popup
      open={Boolean(product)}
      onClose={onClose}
      labelledBy="product-detail-title"
      footer={
        p && (
          <PopupFooter
            product={p}
            qty={qty}
            canOrder={canOrder}
            message={message}
            onAdd={onAdd}
            onMinus={onMinus}
            onPlus={onPlus}
          />
        )
      }
    >
      {p && <ProductDetail product={p} />}
    </Popup>
  );
}

function ProductDetail({ product: p }) {
  const discount = getDiscount(p);
  const inStock = isInStock(p);

  return (
    <div className="grid gap-5 px-4 pb-6 sm:gap-6 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8 lg:p-7">
      {/* Product photo */}
      <div className="min-w-0 lg:sticky lg:top-0 lg:self-start">
        <div className="relative aspect-[16/10] max-h-80 overflow-hidden rounded-2xl bg-brand-surface lg:aspect-square lg:max-h-none">
          {p.image ? (
            <img
              src={p.image}
              alt={p.name}
              className={`h-full w-full object-cover ${inStock ? "" : "grayscale opacity-80"}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-brand-dark">
              <UtensilsCrossed size={48} strokeWidth={1.5} />
            </div>
          )}

          <div className="absolute left-3 top-3">
            {p.type && <FoodBadge type={p.type} />}
          </div>

          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {(p.sourcing || p.cookTime || p.spiceLevel) && (
          <div className="mt-4 space-y-3 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
            {p.sourcing && (
              <div>
                <h3 className="mb-1 font-semibold text-gray-900">Sourcing</h3>
                <p className="leading-relaxed">{p.sourcing}</p>
              </div>
            )}
            {p.cookTime && <ProductFact icon={Timer} value={`Cook time: ${p.cookTime}`} />}
            {p.spiceLevel && <ProductFact icon={Flame} value={`Spice level: ${p.spiceLevel}`} />}
          </div>
        )}
      </div>

      {/* Product information */}
      <div className="min-w-0 space-y-5 lg:pt-1">
        <header className="lg:pr-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
            {p.category && <span className="capitalize text-brand-dark">{p.category}</span>}
            {p.goal && (
              <span className="rounded-md bg-brand-surface px-2 py-1 text-brand-dark">
                {p.goal}
              </span>
            )}
            {p.sku && <span className="text-gray-500">SKU #{p.sku}</span>}
          </div>

          <h2 id="product-detail-title" className="mt-2 break-words text-2xl font-bold leading-tight tracking-tight text-gray-900 sm:text-3xl">
            {p.name}
          </h2>

          {p.tags?.length > 0 && (
            <p className="mt-1 text-sm text-gray-500">{p.tags.join(" · ")}</p>
          )}

          {(p.weight || p.rating) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-600">
              {p.weight && <ProductFact icon={Scale} value={p.weight} />}
              {p.rating && (
                <span className="inline-flex items-center gap-1.5">
                  <Star size={16} className="fill-accent-energy text-accent-energy" />
                  <span className="font-semibold text-gray-800">{p.rating}</span>
                  {p.ratingCount ? `(${p.ratingCount} ratings)` : ""}
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-2xl font-bold tracking-tight text-text-brand">
              {formatPrice(p.sellingPrice)}
            </span>
            {discount && (
              <>
                <span className="text-sm font-medium text-gray-500 line-through">{formatPrice(p.price)}</span>
                <span className="rounded-md bg-brand-surface px-2 py-1 text-xs font-semibold text-brand-dark">
                  {discount.percent}% off
                </span>
              </>
            )}
          </div>
        </header>

        {p.description && (
          <section className="border-t border-gray-100 pt-4">
            <h3 className="mb-2 text-base font-semibold text-gray-900">About this meal</h3>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-600">
              {p.description}
            </p>
          </section>
        )}

        <section className="rounded-2xl border border-brand-tint/60 bg-brand-surface/60 p-3.5 sm:p-4">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-text-brand">Nutrition</h3>
            <p className="mt-0.5 text-xs text-gray-600">Per serving{p.weight ? ` (${p.weight})` : ""}</p>
          </div>

          <dl className="grid grid-cols-4 overflow-hidden rounded-xl bg-white ring-1 ring-brand-tint/40">
            <MacroTile label="Calories" value={p.calories} unit="kcal" />
            <MacroTile label="Protein" value={p.protein} unit="g" />
            <MacroTile label="Carbs" value={p.carbs} unit="g" />
            <MacroTile label="Fat" value={p.fat} unit="g" />
          </dl>

          {(p.fiber || p.micronutrients?.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
              {p.fiber && <span>Fibre: {p.fiber}g</span>}
              {p.micronutrients?.map((m) => (
                <span key={m.label}>{m.label}: {m.value}</span>
              ))}
            </div>
          )}
        </section>

        {p.ingredients?.length > 0 && (
          <section>
            <h3 className="mb-2 text-base font-semibold text-gray-900">Ingredients</h3>
            <div className="flex flex-wrap gap-2">
              {p.ingredients.map((item) => (
                <span key={item} className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700">
                  {item}
                </span>
              ))}
            </div>
          </section>
        )}

        {p.allergens && (
          <div className="flex items-start gap-3 rounded-xl border border-accent-energy/30 bg-accent-energy/10 p-3.5">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-accent-energy" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">Allergen notice</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-700">{p.allergens}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PopupFooter({ product, qty = 0, canOrder, message, onAdd, onMinus, onPlus }) {
  const inStock = isInStock(product);
  const unavailable = !canOrder || !inStock;

  return (
    <div className="flex items-center justify-between gap-3 sm:gap-6">
      <div className="min-w-0 shrink-0">
        <p className="text-xs font-medium text-gray-500">
          {qty > 0 ? `Total · ${qty} in cart` : "Total price"}
        </p>
        <p className="text-xl font-bold tabular-nums tracking-tight text-gray-900 sm:text-2xl">
          {formatPrice(product.sellingPrice * Math.max(qty, 1))}
        </p>
      </div>

      {unavailable ? (
        <button
          type="button"
          disabled
          className="min-h-12 min-w-0 rounded-xl bg-gray-100 px-3 py-3 text-center text-sm font-semibold text-gray-500 sm:px-6"
        >
          {!canOrder ? message || "Currently unavailable" : "Out of Stock"}
        </button>
      ) : qty === 0 ? (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-dark px-3 py-3 text-sm font-semibold text-white transition hover:bg-brand-deeper active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark sm:max-w-65 sm:px-6"
        >
          <ShoppingBag size={18} className="shrink-0" />
          Add to Cart
        </button>
      ) : (
        <div className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-dark p-1 text-white sm:gap-4">
          <button
            type="button"
            onClick={onMinus}
            aria-label="Decrease quantity"
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg transition hover:bg-white/15 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Minus size={18} />
          </button>
          <span className="min-w-8 text-center text-base font-semibold tabular-nums">{qty}</span>
          <button
            type="button"
            onClick={onPlus}
            aria-label="Increase quantity"
            className="flex size-11 cursor-pointer items-center justify-center rounded-lg transition hover:bg-white/15 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Plus size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

function ProductFact({ icon: Icon, value }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={16} className="shrink-0 text-brand-dark" />
      {value}
    </span>
  );
}

function MacroTile({ label, value, unit }) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center border-r border-brand-tint/40 px-1 py-3 text-center last:border-r-0">
      <dt className="text-xs font-medium text-gray-600">{label}</dt>
      <dd className="mt-1 break-words text-base font-bold leading-none tabular-nums text-text-brand sm:text-xl">
        {value ?? "—"}
        <span className="mt-1 block text-[11px] font-medium text-gray-500">{unit}</span>
      </dd>
    </div>
  );
}
