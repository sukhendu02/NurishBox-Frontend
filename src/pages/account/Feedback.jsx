import { useEffect, useId, useRef, useState } from 'react'
import {
  Frown, Meh, Smile, Laugh, Heart, Star,
  UtensilsCrossed, Thermometer, Bike, FlaskConical, MonitorSmartphone,
  MessageSquareText, ImagePlus, X, Check, Send, LoaderCircle,
} from 'lucide-react'

const MOODS = [
  { value: 1, label: 'Poor', Icon: Frown },
  { value: 2, label: 'Fair', Icon: Meh },
  { value: 3, label: 'Good', Icon: Smile },
  { value: 4, label: 'Great', Icon: Laugh },
  { value: 5, label: 'Excellent', Icon: Heart },
]

const AREAS = [
  { value: 'TASTE', label: 'Food taste & quality', Icon: UtensilsCrossed },
  { value: 'PACKAGING', label: 'Packaging & temperature', Icon: Thermometer },
  { value: 'DELIVERY', label: 'Delivery & courier', Icon: Bike },
  { value: 'NUTRITION', label: 'Nutritional accuracy', Icon: FlaskConical },
  { value: 'APP', label: 'App experience', Icon: MonitorSmartphone },
  { value: 'GENERAL', label: 'General suggestions', Icon: MessageSquareText },
]

const ATTRIBUTES = [
  { key: 'freshness', label: 'Food freshness & hygiene' },
  { key: 'flavor', label: 'Taste & flavor balance' },
  { key: 'packaging', label: 'Packaging quality' },
  { key: 'punctual', label: 'Delivery punctuality' },
]

const MAX_MESSAGE = 500
const MAX_PHOTOS = 4
const MAX_PHOTO_SIZE = 10 * 1024 * 1024
const inputClass = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-text-brand outline-none placeholder:text-gray-400 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15'

function StarRow({ value, onChange, label }) {
  const [hover, setHover] = useState(0)

  return (
    <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label={label} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          aria-label={`${label}: ${n} ${n === 1 ? 'star' : 'stars'}`}
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-brand-dark"
        >
          <Star size={21} className={(hover || value) >= n ? 'fill-accent-energy text-accent-energy' : 'text-gray-300'} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

function FeedbackSection({ title, subtitle, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-bold text-text-brand">{title}</h2>
        {subtitle && <p className="mt-1 text-xs leading-relaxed text-gray-600">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

export default function Feedback({ recentOrder = null, onSubmit }) {
  const [mood, setMood] = useState(0)
  const [overallStars, setOverallStars] = useState(0)
  const [areas, setAreas] = useState([])
  const [topic, setTopic] = useState('')
  const [message, setMessage] = useState('')
  const [attrs, setAttrs] = useState({ freshness: 0, flavor: 0, packaging: 0, punctual: 0 })
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const fileInput = useRef(null)
  const previewUrls = useRef(new Set())
  const topicId = useId()
  const messageId = useId()

  useEffect(() => () => {
    previewUrls.current.forEach(url => URL.revokeObjectURL(url))
    previewUrls.current.clear()
  }, [])

  function pickMood(value) {
    setMood(value)
    setOverallStars(value)
    setError('')
  }

  function toggleArea(value) {
    setAreas(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value])
  }

  function addPhotos(fileList) {
    const files = Array.from(fileList || [])
    const remaining = MAX_PHOTOS - photos.length
    const valid = files.filter(file => ['image/png', 'image/jpeg'].includes(file.type) && file.size <= MAX_PHOTO_SIZE)
    setPhotoError(valid.length !== files.length ? 'Choose PNG or JPG images up to 10 MB each.' : valid.length > remaining ? 'You can add up to four photos.' : '')
    const added = valid.slice(0, remaining).map(file => {
      const url = URL.createObjectURL(file)
      previewUrls.current.add(url)
      return { name: file.name, url }
    })
    setPhotos(current => [...current, ...added])
    if (fileInput.current) fileInput.current.value = ''
  }

  function removePhoto(index) {
    const photo = photos[index]
    URL.revokeObjectURL(photo.url)
    previewUrls.current.delete(photo.url)
    setPhotos(current => current.filter((_, i) => i !== index))
    setPhotoError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!mood || !message.trim() || submitting) return
    setError('')
    if (!onSubmit) {
      setError('Feedback submission is currently unavailable. Please try again later.')
      return
    }
    setSubmitting(true)
    try {
      const result = await onSubmit({
        mood,
        overallStars,
        areas,
        orderId: recentOrder?.id ?? null,
        topic: topic.trim(),
        message: message.trim(),
        attributes: attrs,
        photoCount: photos.length,
        followUp: false,
        channels: null,
      })
      if (result?.ok === false) setError(result.error || "Couldn't send your feedback. Try again.")
      else setDone(true)
    } catch {
      setError("Couldn't send your feedback. Try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (done) return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-12 text-center" role="status">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-surface text-brand-dark"><Check size={30} /></span>
      <h1 className="text-xl font-bold text-text-brand">Thank you for your feedback</h1>
      <p className="mt-2 text-sm leading-6 text-gray-600">Your feedback has been submitted.</p>
    </section>
  )

  return (
    <div className="mx-auto w-full min-w-0 space-y-4 pb-8 pt-2 lg:pb-24 lg:pt-0">
      <h1 className="text-2xl font-bold tracking-tight text-text-brand lg:hidden">Feedback</h1>
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        <FeedbackSection title="Overall experience" subtitle="How was your experience with NurishBox?">
          <div className="grid grid-cols-3 gap-2 min-[360px]:grid-cols-5 min-[360px]:gap-1 sm:gap-2">
            {MOODS.map(({ value, label, Icon }) => {
              const selected = mood === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => pickMood(value)}
                  className={`flex min-h-18 min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 text-[10px] font-semibold transition-colors sm:min-h-24 sm:gap-3 sm:text-sm ${selected ? 'border-brand-primary bg-brand-surface text-brand-dark ring-1 ring-brand-primary' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  <Icon className="h-5 w-5 shrink-0 sm:h-7 sm:w-7" strokeWidth={1.7} aria-hidden="true" />
                  <span className="leading-tight">{label}</span>
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <span className="text-sm font-medium text-gray-700">Overall rating</span>
            <StarRow label="Overall rating" value={overallStars} onChange={setOverallStars} />
          </div>
        </FeedbackSection>

        <FeedbackSection title="What is your feedback about?" subtitle="Select all that apply.">
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-3">
            {AREAS.map(({ value, label, Icon }) => {
              const selected = areas.includes(value)
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleArea(value)}
                  className={`flex min-h-14 min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-semibold transition-colors ${selected ? 'border-brand-primary bg-brand-surface text-brand-dark' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`}
                >
                  <Icon size={19} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 leading-snug">{label}</span>
                  {selected && <Check size={15} className="shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </FeedbackSection>

        <FeedbackSection title="Tell us more">
          <div className="space-y-4">
            <div>
              <label htmlFor={topicId} className="mb-2 block text-xs font-semibold text-gray-700">Topic (optional)</label>
              <input id={topicId} value={topic} onChange={event => setTopic(event.target.value)} placeholder="e.g. Food quality, packaging or delivery" className={`${inputClass} h-12`} />
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={messageId} className="text-xs font-semibold text-gray-700">Your message</label>
                <span className="text-xs text-gray-500">{message.length}/{MAX_MESSAGE}</span>
              </div>
              <textarea id={messageId} value={message} onChange={event => setMessage(event.target.value)} maxLength={MAX_MESSAGE} required rows={5} placeholder="What did you enjoy? What could we improve?" className={`${inputClass} min-h-32 resize-y py-3`} />
            </div>
          </div>
        </FeedbackSection>

        <FeedbackSection title="Rate specific aspects" subtitle="Optional">
          <div className="grid gap-2 sm:grid-cols-2">
            {ATTRIBUTES.map(({ key, label }) => (
              <div key={key} className="min-w-0 rounded-xl border border-gray-100 bg-gray-50 px-3 py-3">
                <p className="text-sm font-semibold text-text-brand">{label}</p>
                <div className="mt-1"><StarRow label={label} value={attrs[key]} onChange={value => setAttrs(current => ({ ...current, [key]: value }))} /></div>
              </div>
            ))}
          </div>
        </FeedbackSection>

        <FeedbackSection title="Add photos" subtitle="Optional. Up to four meal photos or screenshots.">
          <input ref={fileInput} type="file" accept="image/png,image/jpeg" multiple hidden onChange={event => addPhotos(event.target.files)} />
          <button
            type="button"
            disabled={photos.length >= MAX_PHOTOS}
            onDragOver={event => event.preventDefault()}
            onDrop={event => { event.preventDefault(); if (photos.length < MAX_PHOTOS) addPhotos(event.dataTransfer.files) }}
            onClick={() => fileInput.current?.click()}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-brand-tint bg-brand-surface/40 px-4 py-6 text-center transition-colors hover:bg-brand-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-dark"><ImagePlus size={22} aria-hidden="true" /></span>
            <span className="text-sm font-semibold text-brand-dark">{photos.length === MAX_PHOTOS ? 'Photo limit reached' : 'Choose photos'}</span>
            <span className="text-xs text-gray-600">PNG or JPG, up to 10 MB each</span>
          </button>
          {photoError && <p role="alert" className="mt-2 text-xs text-red-600">{photoError}</p>}
          {photos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {photos.map((photo, index) => (
                <div key={photo.url} className="relative h-20 w-20 overflow-hidden rounded-xl border border-gray-200">
                  <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" />
                  <button type="button" aria-label={`Remove ${photo.name}`} onClick={() => removePhoto(index)} className="absolute right-1 top-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-gray-950/75 text-white"><X size={15} /></button>
                </div>
              ))}
            </div>
          )}
        </FeedbackSection>

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={!mood || !message.trim() || submitting} className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-dark px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-deeper disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-48">
          {submitting ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} aria-hidden="true" />}
          {submitting ? 'Sending…' : 'Submit feedback'}
        </button>
      </form>
    </div>
  )
}
