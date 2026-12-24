import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Tag } from 'lucide-react'
import { formatDateTime } from '../../helpers/formatDateTime.js'

function discountLabel(offer) {
  const value = Number(offer.discountValue)
  switch (offer.discountType) {
    case 'FLAT': return `₹${value} off`
    case 'PERCENT': return `${value}% off`
    case 'FREE_DELIVERY': return 'Free delivery'
    case 'PERCENT_FREE_DELIVERY': return `${value}% off`
    default: return 'Special offer'
  }
}

export default function CouponCard({ offer, onApply, isApplied = false, isApplyingCoupon = false }) {
  const [expanded, setExpanded] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const descriptionRef = useRef(null)
  const copyTimer = useRef(null)
  const descriptionId = useId()
  const description = offer.description || ''

  // Measure the actual rendered text at the current card width.
  useLayoutEffect(() => {
    const element = descriptionRef.current
    if (!element || expanded) return
    const measure = () => setHasMore(element.scrollHeight > element.clientHeight + 1)
    measure()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    observer?.observe(element)
    return () => observer?.disconnect()
  }, [description, expanded])

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  async function handleCopy() {
    clearTimeout(copyTimer.current)
    try {
      await navigator.clipboard.writeText(offer.code)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Copy failed')
    }
    copyTimer.current = setTimeout(() => setCopyStatus(''), 1800)
  }

  return (
    <article className="min-w-0 rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-surface text-brand-dark"><Tag size={19} /></div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-brand-dark">{discountLabel(offer)}</p>
            <h3 className="mt-0.5 text-sm font-semibold text-gray-900 break-words">{offer.title || offer.code}</h3>
          </div>
        </div>
        {description && (
          <div className="mt-3">
            <p ref={descriptionRef} id={descriptionId} className={`whitespace-pre-wrap break-words text-xs leading-5 text-gray-600 ${expanded ? '' : 'line-clamp-3'}`}>{description}</p>
            {(hasMore || expanded) && <button type="button" aria-expanded={expanded} aria-controls={descriptionId} onClick={() => setExpanded(value => !value)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-dark cursor-pointer">
              {expanded ? 'Read less' : 'Read more'}<ChevronDown size={13} className={expanded ? 'rotate-180' : ''} />
            </button>}
          </div>
        )}
        <div className="mt-3 space-y-1 text-[11px] text-gray-500">
          <p>{Number(offer.minOrderValue) > 0 ? `Min. order ₹${Number(offer.minOrderValue)}` : 'No minimum order value'}</p>
          {Number(offer.maxDiscountAmount) > 0 && ['PERCENT', 'PERCENT_FREE_DELIVERY'].includes(offer.discountType) && <p>Maximum discount ₹{Number(offer.maxDiscountAmount)}</p>}
          {offer.firstOrderOnly && <p>First order only</p>}
          <p>{offer.endAt ? `Expires ${formatDateTime(offer.endAt)}` : 'No expiry date'}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-gray-200 px-4 py-3">
        <span className="min-w-0 break-all rounded-md border border-dashed border-brand-primary bg-brand-surface px-2 py-1 text-xs font-bold tracking-wide text-brand-dark select-all">{offer.code}</span>
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleCopy} aria-label={`Copy ${offer.code}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-dark cursor-pointer">
            {copyStatus === 'Copied' ? <Check size={14} /> : <Copy size={14} />}
            <span aria-live="polite">{copyStatus || 'Copy'}</span>
          </button>
          {onApply && <button type="button" onClick={() => onApply(offer.code)} disabled={isApplyingCoupon || isApplied} className="rounded-lg px-2 py-1 text-xs font-semibold uppercase text-brand-dark cursor-pointer disabled:cursor-default disabled:opacity-60">{isApplyingCoupon ? 'Applying…' : isApplied ? 'Applied' : 'Apply'}</button>}
        </div>
      </div>
    </article>
  )
}
