import { ArrowRight, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmptyCart() {
  return (
    <section aria-labelledby="empty-cart-heading" className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-lg items-center justify-center px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex w-full flex-col items-center text-center sm:rounded-3xl sm:border sm:border-gray-100 sm:bg-white sm:px-10 sm:py-12 sm:shadow-sm">
        <div aria-hidden="true" className="mb-6 flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-brand-surface ring-8 ring-brand-surface/50 sm:mb-8 sm:h-32 sm:w-32">
          <ShoppingCart className="h-12 w-12 text-brand-dark sm:h-14 sm:w-14" strokeWidth={1.5} />
        </div>

        <h2 id="empty-cart-heading" className="text-2xl font-bold leading-tight tracking-tight text-brand-deeper sm:text-3xl">
          Your cart is empty
        </h2>
        <p className="mt-3 max-w-[280px] text-sm leading-6 text-gray-600 sm:text-base">
          Find something fresh and delicious to add to your cart.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex min-h-12 w-full max-w-[320px] items-center justify-center gap-3 rounded-xl bg-brand-dark px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-deeper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-dark sm:w-auto sm:min-w-48"
        >
          Browse Menu <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
