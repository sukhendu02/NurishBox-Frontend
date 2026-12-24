import { useState, useEffect, useRef, useId } from "react";
import {
  User, Phone, Mail, Cake, Salad, Beef, Leaf, Infinity as InfinityIcon,
  MapPin, LifeBuoy, MessageSquareText, Trash2, Gift, Info,
  Check, X, Pencil, ChevronRight, Loader, AlertCircle, SlidersHorizontal, ShieldCheck,
  
} from "lucide-react";
import useUserStore from "../../store/userStore";
import { Link } from "react-router-dom";
/* ------------------------------------------------------------------ */
/*  Field configuration                                                */
/* ------------------------------------------------------------------ */

const DIET_OPTIONS = [
  { value: "veg",      label: "Veg",          Icon: Salad },
  { value: "non_veg",  label: "Non-Veg",      Icon: Beef },
  { value: "vegan",    label: "Vegan",        Icon: Leaf },
  { value: "no_pref",  label: "No Preference", Icon: InfinityIcon },
];

const GOAL_OPTIONS = [
  { value: "muscle_gain", label: "Muscle Gain" },
  { value: "weight_loss", label: "Weight Loss" },
  { value: "clean_eating", label: "Clean Eating / Detox" },
  { value: "high_protein", label: "High Protein" },
  { value: "maintenance", label: "Maintenance" },
];

const validateName = (v) => (!v ? "Name can't be empty" : v.length < 2 ? "Name is too short" : "");
const validateDob = (v) => {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "Enter a valid date";
  if (d > new Date()) return "Date of birth can't be in the future";
  return "";
};
const validatePhone = (v) =>
  !v ? "Mobile number is required" : !/^[6-9]\d{9}$/.test(v) ? "Enter a valid 10-digit number" : "";
const validateEmail = (v) =>
  !v ? "Email is required" : !/^\S+@\S+\.\S+$/.test(v) ? "Enter a valid email address" : "";

const formatPhone = (v) => (v ? `+91 ${v.slice(0, 5)} ${v.slice(5)}` : "");

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const str = (v) => (v === null || v === undefined ? "" : String(v));

const maskEmail = (email) => {
  if (!email) return "your email";
  const [user, domain] = email.split("@");
  const head = user.slice(0, 2);
  return `${head}${"•".repeat(Math.max(user.length - 2, 2))}@${domain}`;
};

const maskPhone = (phone) => {
  const digits = str(phone).replace(/\D/g, "");
  if (!digits) return "your mobile number";
  return `+91 •••••${digits.slice(-5)}`;
};

/* ------------------------------------------------------------------ */
/*  Shared bits                                                        */
/* ------------------------------------------------------------------ */

// Small uppercase label used above every field, with optional trailing action/badge
function SectionLabel({ children, trailing, htmlFor }) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      {htmlFor ? <label htmlFor={htmlFor} className="text-xs font-semibold text-gray-700">{children}</label> : <p className="text-xs font-semibold text-gray-700">{children}</p>}
      {trailing}
    </div>
  );
}

function SettingsSection({ Icon, title, children }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
      <div className="mb-5 flex items-center gap-3 border-b border-gray-100 pb-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-surface text-brand-dark"><Icon size={20} aria-hidden="true" /></span>
        <h2 className="text-base font-bold text-text-brand">{title}</h2>
      </div>
      {children}
    </section>
  );
}

// A muted note row with a leading icon — used for helper copy and OTP explainers
function InfoNote({ Icon = Info, children }) {
  return (
    <div className="mt-2 flex items-start gap-2 rounded-lg bg-brand-surface px-3 py-2.5">
      <Icon size={15} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden="true" />
      <p className="text-xs leading-relaxed text-gray-700">{children}</p>
    </div>
  );
}

// Plain editable field: icon + input inside a soft rounded box (Full name, Date of birth)
function InputRow({ id, Icon, value, onChange, error, type = "text", placeholder, max }) {
  return (
    <div>
      <div
        className={`flex min-h-12 items-center gap-3 rounded-xl border bg-white px-3.5 transition-colors ${
          error ? "border-red-500" : "border-gray-200 focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/15"
        }`}
      >
        <Icon size={17} className="shrink-0 text-gray-500" aria-hidden="true" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          type={type}
          value={value}
          max={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full min-w-0 bg-transparent text-sm font-medium text-text-brand
                     outline-none placeholder:text-gray-400"
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
          <AlertCircle size={11} />
          {error}
        </p>
      )}
    </div>
  );
}

// Read-only contact row (mobile / email) — value is only changed via its own OTP-backed flow
function ContactRow({ Icon, display, placeholder }) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3">
      <Icon size={17} className="shrink-0 text-gray-500" aria-hidden="true" />
      <p className="min-w-0 break-all text-sm font-medium text-text-brand">
        {display || <span className="font-medium text-gray-400">{placeholder}</span>}
      </p>
    </div>
  );
}

function ChangeLink({ onClick, label = "Change" }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-1 text-xs font-semibold text-brand-dark transition-colors hover:text-brand-deeper focus-visible:outline-2 focus-visible:outline-brand-dark"
    >
      {label}
      <Pencil size={11} />
    </button>
  );
}

function VerifiedPill({ verified, onVerify }) {
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-surface px-2.5 py-1 text-xs font-semibold text-brand-dark">
        <Check size={11} strokeWidth={3} />
        Verified
      </span>
    );
  }
  return (
    <button
      onClick={onVerify}
      type="button"
      className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-200"
    >
      <AlertCircle size={11} />
      Verify now
    </button>
  );
}

function BirthdayBanner() {
 
  return (
    <div className="flex items-start gap-2 rounded-lg bg-brand-surface px-3 py-2.5">
      <div className="mt-0.5 flex shrink-0 items-center justify-center text-brand-dark">
        <Gift size={20} />
      </div>
      <div>
        <p className="text-xs leading-relaxed text-gray-700">
          Add your Date of Birth for exclusive birthday rewards.
        </p>
      </div>
    </div>
  );
}

function DietGrid({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {DIET_OPTIONS.map(({ value: v, label, Icon }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={active}
            className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "border-brand-primary bg-brand-surface text-brand-dark ring-1 ring-brand-primary"
                            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                        }`}
          >
            <Icon size={21} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

function GoalPills({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {GOAL_OPTIONS.map(({ value: v, label }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onChange(v)}
            aria-pressed={active}
            className={`min-h-11 max-w-full cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
              active ? "border-brand-primary bg-brand-surface text-brand-dark ring-1 ring-brand-primary" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Change mobile / email dialog (enter new value, then verify OTP)    */
/* ------------------------------------------------------------------ */

function ChangeContactDialog({
  type, otherDestination, onRequestOtp, onVerifyOtp, onClose, onDone,
  reverify = false, initialValue = "",
}) {
  const isPhone = type === "phone";
  const otherChannel = isPhone ? "email" : "phone";
  const label = isPhone ? "mobile number" : "email address";

  const [step, setStep] = useState(reverify ? "sending" : "input"); // "input" | "sending" | "otp"
  const [value, setValue] = useState(initialValue);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(30);
  const timer = useRef(null);

  // Reverifying an address we already have: send straight to that same channel and skip the input step.
  useEffect(() => {
    if (!reverify) return;
    (async () => {
      const res = await onRequestOtp({ field: type, newValue: initialValue, channel: type, destination: initialValue });
      if (res?.ok === false) { setError(res.error || "Couldn't send the code. Try again."); setStep("input"); return; }
      setStep("otp");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (step !== "otp") return;
    timer.current = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer.current);
  }, [step]);

  const submitValue = async () => {
    const cleaned = isPhone ? value.replace(/\D/g, "").slice(0, 10) : value.trim().toLowerCase();
    const err = isPhone ? validatePhone(cleaned) : validateEmail(cleaned);
    if (err) { setError(err); return; }

    setBusy(true);
    const res = await onRequestOtp({ field: type, newValue: cleaned, channel: otherChannel, destination: otherDestination });
    setBusy(false);
    if (res?.ok === false) { setError(res.error || "Couldn't send the code. Try again."); return; }

    setValue(cleaned);
    setError("");
    setSeconds(30);
    setStep("otp");
  };

  const submitOtp = async () => {
    if (code.length !== 6) { setError("Enter the 6-digit code"); return; }
    setBusy(true);
    const res = await onVerifyOtp({ field: type, newValue: value, otp: code });
    setBusy(false);
    if (res?.ok === false) { setError(res.error || "That code didn't match. Try again."); return; }
    onDone(value);
  };

  const resend = async () => {
    setError("");
    setCode("");
    if (reverify) {
      await onRequestOtp({ field: type, newValue: initialValue, channel: type, destination: initialValue });
    } else {
      await onRequestOtp({ field: type, newValue: value, channel: otherChannel, destination: otherDestination });
    }
    setSeconds(30);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-gray-950/40 sm:items-center sm:px-4">
      <div role="dialog" aria-modal="true" aria-label={`Change ${label}`} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-brand">
              {step === "input" ? `Change ${label}` : "Confirm it's you"}
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
              {step === "input" &&
                `Enter your new ${label}. We'll send a code to confirm the change.`}
              {step === "sending" && `Sending a verification code to ${initialValue}…`}
              {step === "otp" && (
                <>We sent a 6-digit code to{" "}
                  <span className="font-semibold text-gray-700">{reverify ? initialValue : otherDestination}</span>.
                </>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Close dialog"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition-colors hover:text-gray-800"
          >
            <X size={18} />
          </button>
        </div>

        {step === "sending" && (
          <div className="flex items-center justify-center py-6 text-brand-dark">
            <Loader size={20} className="animate-spin" />
          </div>
        )}

        {step === "input" ? (
          <input
            type={isPhone ? "tel" : "email"}
            value={value}
            autoFocus
            onChange={(e) => { setValue(e.target.value); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && submitValue()}
            placeholder={isPhone ? "10-digit number" : "you@example.com"}
            className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5
                       text-[14px] font-semibold text-text-brand outline-none transition-colors
                       placeholder:text-gray-400 focus:border-brand-primary"
          />
        ) : step === "otp" ? (
          <input
            value={code}
            inputMode="numeric"
            autoFocus
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && submitOtp()}
            placeholder="••••••"
            className="h-12 w-full rounded-xl border border-gray-200 bg-gray-50 text-center
                       text-[18px] font-bold tracking-[0.5em] text-text-brand outline-none
                       transition-colors placeholder:tracking-[0.4em] placeholder:text-gray-400 focus:border-brand-primary"
          />
        ) : null}

        {error && (
          <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-red-400">
            <AlertCircle size={11} />
            {error}
          </p>
        )}

        {step !== "sending" && (
          <button
            onClick={step === "input" ? submitValue : submitOtp}
            disabled={busy}
            className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl
                       bg-brand-dark text-sm font-semibold text-white transition-opacity
                       hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader size={14} className="animate-spin" /> : <Check size={14} />}
            {step === "input" ? "Send code" : "Verify and save"}
          </button>
        )}

        {step === "otp" && (
          <p className="mt-3 text-center text-[11.5px] text-gray-500">
            {seconds > 0 ? (
              <>Resend code in {seconds}s</>
            ) : (
              <button onClick={resend} className="cursor-pointer font-semibold text-brand-primary hover:underline">
                Send a new code
              </button>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Delete dialog                                                      */
/* ------------------------------------------------------------------ */

function DeleteDialog({ onClose, onConfirm }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    const res = await onConfirm();
    setBusy(false);
    if (res?.ok === false) setError(res.error || "We couldn't delete the account. Try again.");
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-gray-950/40 sm:items-center sm:px-4">
      <div role="dialog" aria-modal="true" aria-label="Delete your account" className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500">
          <Trash2 size={18} />
        </div>
        <h3 className="text-lg font-bold text-text-brand">Delete your account</h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-gray-600">
          Your orders, saved addresses and coupons will be removed and can't be restored. Type{" "}
          <span className="font-bold text-gray-700">DELETE</span> to continue.
        </p>

        <input
          value={text}
          autoFocus
          onChange={(e) => { setText(e.target.value); setError(""); }}
          placeholder="DELETE"
          className="mt-4 h-12 w-full rounded-xl border border-red-200 bg-red-50 px-3
                     text-[13px] font-semibold tracking-wide text-text-brand outline-none
                     transition-colors placeholder:font-medium placeholder:text-gray-400 focus:border-red-300"
        />

        {error && <p className="mt-2 text-[11px] font-medium text-red-400">{error}</p>}

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
          <button
            onClick={onClose}
            disabled={busy}
            className="min-h-12 flex-1 cursor-pointer rounded-xl bg-gray-100 px-3 text-sm font-semibold
                       text-gray-600 transition-colors hover:text-gray-800 disabled:opacity-50"
          >
            Keep my account
          </button>
          <button
            onClick={confirm}
            disabled={text !== "DELETE" || busy}
            className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl
                       bg-red-600 px-3 text-sm font-semibold text-white transition-opacity
                       hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy && <Loader size={13} className="animate-spin" />}
            Delete account
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings page                                                      */
/* ------------------------------------------------------------------ */

export default function SettingsPage({
  onRequestOtp = async () => ({ ok: false, error: 'Contact changes are currently unavailable.' }),
  onVerifyOtp = async () => ({ ok: false, error: 'Contact changes are currently unavailable.' }),
  onDeleteAccount = async () => ({ ok: false, error: 'Account deletion is currently unavailable.' }),
  onNavigate = () => {},
}) {
  const profile = useUserStore((s) => s.profile);
  const isLoadingProfile = useUserStore((s) => s.isLoadingProfile);
  const isSaving = useUserStore((s) => s.isSaving);
  const fetchProfile = useUserStore((s) => s.fetchProfile);
  const updateProfile = useUserStore((s) => s.updateProfile);

  const emptyDraft = { name: "", dob: "", dietaryPreference: "", fitnessGoal: "" };
  const [draft, setDraft] = useState(emptyDraft);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [changeType, setChangeType] = useState(null); // "phone" | "email" | null
  const [deleting, setDeleting] = useState(false);
  const nameId = useId();
  const dobId = useId();

  // Fetch the profile once on mount if the store doesn't already have it
  // (e.g. a hard refresh landing straight on /settings).
  useEffect(() => {
    if (!profile) fetchProfile();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Seed the draft from the store exactly once, the moment the real profile
  // arrives. After that, the draft is only ever driven by the user (or by
  // `discard`) — we never overwrite it out from under an in-progress edit.

  const toDateInput = (v) => {
    if (!v) return "";
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
  };
  
  const normEnum = (v) => (v || "").toString().trim().toUpperCase();


  useEffect(() => {
    if (profile && !hasLoadedOnce) {
      
      setDraft({
        name: str(profile.name),
        dob: toDateInput(profile.dob),
        dietaryPreference: profile.dietary_pref || "",
        fitnessGoal: profile.fitness_goal || "",
      });
      setHasLoadedOnce(true);
    }
  }, [profile, hasLoadedOnce]);

  const dirty =
    !!profile &&
    (draft.name !== str(profile.name) ||
      draft.dob !== toDateInput(profile.dob) ||
      draft.dietaryPreference !== (profile.dietary_pref || "") ||
      draft.fitnessGoal !== (profile.fitness_goal || ""));

  const setField = (key, value) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
    setFormError("");
  };

  const discard = () => {
    if (!profile) return;
    setDraft({
      name: str(profile.name),
      dob: toDateInput(profile.dob),
      dietaryPreference: profile.dietary_pref || "",
      fitnessGoal: profile.fitness_goal || "",
    });
    setErrors({});
    setFormError("");
  };

  const handleSave = async () => {
    const nextErrors = {
      name: validateName(draft.name),
      dob: validateDob(draft.dob),
    };
    if (Object.values(nextErrors).some(Boolean)) { setErrors(nextErrors); return; }

    // updateProfile() in the store applies this patch optimistically before
    // the request even resolves, and rolls back automatically on failure —
    // so the UI reflects the new values immediately, with no local echo needed here.
    const res = await updateProfile({
      name: draft.name,
      dob: draft.dob || null,
      dietary_pref: draft.dietaryPreference || null,
      fitness_goal: draft.fitnessGoal || null,
    });

    if (res?.ok === false) {
      setFormError(typeof res.error === "string" ? res.error : "Couldn't save your changes. Try again.");
    }
  };

  /* --- change mobile / email dialogs -------------------------------- */

  const openChange = (type) => setChangeType(type);
  const closeChange = () => setChangeType(null);

  // The dialog itself calls onRequestOtp/onVerifyOtp; onDone just signals success so we can close.
  // The parent app is expected to update `profile` (and its verified flags) once onVerifyOtp resolves.
  const handleChangeDone = () => setChangeType(null);

  const verifyExistingEmail = () => {
    // Re-uses the same dialog, pre-armed to resend a code to the existing address.
    setChangeType("email-reverify");
  };

  const links = [
    { key: "addresses", label: "Saved addresses", note: "Home, work and other delivery spots", Icon: MapPin,href:'/account/manage-address' },
    { key: "support",   label: "Help and support", note: "Order issues, refunds, account help", Icon: LifeBuoy,href:'/account/feedback' },
    { key: "feedback",  label: "Share feedback",   note: "Tell us what to fix or build next",   Icon: MessageSquareText,href:'/account/feedback' },
  ];

  if (!profile) {
    return (
      <div className="space-y-4 pt-2">
        <h1 className="text-2xl font-bold text-text-brand lg:sr-only">Settings</h1>
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-16 text-center text-gray-600">
          {isLoadingProfile ? <><Loader size={24} className="animate-spin text-brand-dark" /><p className="text-sm" role="status">Loading your settings…</p></> : <><p className="text-sm">Unable to load your settings.</p><button type="button" onClick={fetchProfile} className="rounded-xl border border-brand-primary px-5 py-2 text-sm font-semibold text-brand-dark cursor-pointer">Try again</button></>}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 space-y-4 pb-8 pt-2 sm:space-y-5 lg:pb-24 lg:pt-0">
      <h1 className="text-2xl font-bold tracking-tight text-text-brand lg:hidden">Settings</h1>

      <SettingsSection Icon={User} title="Personal details">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <SectionLabel htmlFor={nameId}>Full name</SectionLabel>
            <InputRow id={nameId} Icon={User} value={draft.name} onChange={(v) => setField("name", v)} error={errors.name} placeholder="Your name" />
          </div>
          <div className="min-w-0">
            <SectionLabel htmlFor={dobId}>Date of birth</SectionLabel>
            <InputRow
              id={dobId}
              Icon={Cake}
              type="date"
              value={draft.dob}
              max={new Date(new Date().setFullYear(new Date().getFullYear() - 13)).toISOString().split("T")[0]}
              onChange={(v) => setField("dob", v)}
              error={errors.dob}
            />
            {!draft.dob && <div className="mt-2"><BirthdayBanner /></div>}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection Icon={ShieldCheck} title="Contact & security">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <SectionLabel trailing={<ChangeLink onClick={() => openChange("phone")} label="Change Mobile" />}>Mobile number</SectionLabel>
            <ContactRow Icon={Phone} display={formatPhone(profile.phone)} placeholder="No number added" />
            <InfoNote>To change your number, we'll send a verification code to <span className="break-all font-semibold">{maskEmail(profile.email)}</span>.</InfoNote>
          </div>
          <div className="min-w-0">
            <SectionLabel trailing={profile.email ? <VerifiedPill verified={!!profile.isEmailVerified} onVerify={verifyExistingEmail} /> : null}>Email address</SectionLabel>
            {profile.email ? (
              <>
                <ContactRow Icon={Mail} display={profile.email} placeholder="No email added" />
                <div className="mt-1 flex justify-end"><ChangeLink onClick={() => openChange("email")} label="Change email" /></div>
              </>
            ) : (
              <button type="button" onClick={() => openChange("email")} className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed border-brand-tint bg-white px-3.5 py-3 text-left text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-surface">
                <Mail size={17} className="shrink-0" /> Add an email address
              </button>
            )}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection Icon={SlidersHorizontal} title="Food preferences">
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-text-brand">Dietary preference</h3>
            <p className="mb-3 mt-1 text-xs leading-relaxed text-gray-600">Choose the meals you prefer.</p>
            <DietGrid value={draft.dietaryPreference} onChange={(v) => setField("dietaryPreference", v)} />
          </div>
          <div className="border-t border-gray-100 pt-5">
            <h3 className="text-sm font-semibold text-text-brand">Wellness &amp; fitness goal</h3>
            <p className="mb-3 mt-1 text-xs leading-relaxed text-gray-600">Choose the goal that best fits you.</p>
            <GoalPills value={draft.fitnessGoal} onChange={(v) => setField("fitnessGoal", v)} />
          </div>
        </div>
        {formError && <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700"><AlertCircle size={16} className="shrink-0" />{formError}</p>}
      </SettingsSection>

      {dirty && (
        <div className="sticky bottom-24 z-10 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-gray-600">You have unsaved changes.</p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button type="button" onClick={discard} disabled={isSaving} className="min-h-11 cursor-pointer rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50">Discard</button>
              <button type="button" onClick={handleSave} disabled={isSaving} className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-dark px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-deeper disabled:opacity-50">{isSaving && <Loader size={14} className="animate-spin" />}Save Changes</button>
            </div>
          </div>
        </div>
      )}

      <SettingsSection Icon={LifeBuoy} title="Account & support">
        <div className="divide-y divide-gray-100">
          {links.map(({ key, label, note, Icon, href }) => (
            <Link key={key} to={href} className="group flex min-h-16 items-center gap-3 rounded-lg py-3 transition-colors hover:bg-gray-50 sm:px-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 transition-colors group-hover:bg-brand-surface group-hover:text-brand-dark"><Icon size={19} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-text-brand">{label}</p><p className="mt-1 text-xs leading-relaxed text-gray-600">{note}</p></div>
              <ChevronRight size={18} className="shrink-0 text-gray-400 group-hover:text-brand-dark" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </SettingsSection>

      <section className="rounded-2xl border border-red-200 bg-white p-4 sm:p-6" aria-label="Delete account">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600"><Trash2 size={19} aria-hidden="true" /></span>
            <div className="min-w-0"><h2 className="text-sm font-bold text-text-brand">Delete account</h2><p className="mt-1 text-xs leading-relaxed text-gray-600">Permanently removes your profile, order history and saved addresses.</p></div>
          </div>
          <button type="button" onClick={() => setDeleting(true)} className="min-h-11 shrink-0 cursor-pointer rounded-xl border border-red-200 px-5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50">Delete</button>
        </div>
      </section>
      {(changeType === "phone" || changeType === "email") && (
        <ChangeContactDialog
          type={changeType}
          otherDestination={changeType === "phone" ? maskEmail(profile.email) : maskPhone(profile.phone)}
          onRequestOtp={onRequestOtp}
          onVerifyOtp={onVerifyOtp}
          onClose={closeChange}
          onDone={handleChangeDone}
        />
      )}

      {changeType === "email-reverify" && (
        <ChangeContactDialog
          type="email"
          reverify
          initialValue={profile.email}
          otherDestination={profile.email}
          onRequestOtp={onRequestOtp}
          onVerifyOtp={onVerifyOtp}
          onClose={closeChange}
          onDone={handleChangeDone}
        />
      )}

      {deleting && (
        <DeleteDialog onClose={() => setDeleting(false)} onConfirm={() => onDeleteAccount?.()} />
      )}
    </div>
  );
}
