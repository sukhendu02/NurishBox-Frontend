import {
    Download,
    LoaderCircle,
    FileText,
} from 'lucide-react'

export default function InvoiceDownload({
    onDownload,
    downloading = false,
    disabled = false,
}) {
    return (
        <section
            className="
        sticky bottom-0 z-20
        border-t border-brand-tint/60 bg-white p-3
        lg:static lg:rounded-2xl lg:border lg:p-5
      "
            style={{
                paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            }}
        >
            <div className="mb-4 hidden items-center gap-3 lg:flex">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface">
                    <FileText size={22} className="text-brand-primary" />
                </div>

                <div>
                    <h2 className="font-semibold text-brand-dark">
                        Order Invoice
                    </h2>

                    <p className="mt-1 text-xs text-text-brand/70">
                        Download your invoice as a PDF.
                    </p>
                </div>
            </div>

            <button
                type="button"
                onClick={onDownload}
                disabled={disabled || downloading}
                className="
          flex min-h-12 w-full items-center justify-center gap-2
          rounded-xl bg-brand-primary px-4 py-3
          text-sm font-semibold text-white
          transition hover:opacity-90
          disabled:cursor-not-allowed disabled:opacity-50
        "
            >
                {downloading ? (
                    <LoaderCircle size={19} className="animate-spin" />
                ) : (
                    <Download size={19} />
                )}

                {downloading ? 'Downloading...' : 'Download Invoice'}
            </button>
        </section>
    )
}
