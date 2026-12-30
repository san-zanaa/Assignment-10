"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  BottleWine,
  Check,
  CheckCircle2,
  FileText,
  Leaf,
  Loader2,
  MapPin,
  Package,
  Recycle,
  Trash2,
  Truck,
  Wallet,
} from "lucide-react"
import {
  estimatePickupRequest,
  submitPickupRequest,
} from "@/app/dashboard/request-pickup/actions"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { ActionToast, toast } from "@/components/ui/toast"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  pickupMoney,
  type PickupConfirmation,
  type PickupEstimate,
  type PickupInput,
  type PickupOptions,
} from "@/lib/pickup-types"
import { cn } from "@/lib/utils"

type WasteLine = { key: number; categoryId: string; weight: string; notes: string; image?: string }
type PickupDetails = {
  contactName: string
  phone: string
  serviceAreaId: string
  address: string
  preferredDate: string
  preferredTime: string
  instructions: string
}
type Errors = Record<string, string>

const steps = [
  { label: "Materials", title: "What would you like us to collect?", icon: Recycle },
  { label: "Pickup details", title: "Where and when should we come?", icon: MapPin },
  { label: "Review", title: "Review your collection request", icon: FileText },
]

const timeSlots = [
  { value: "09:00", label: "Morning · 9:00 AM" },
  { value: "12:00", label: "Midday · 12:00 PM" },
  { value: "15:00", label: "Afternoon · 3:00 PM" },
  { value: "18:00", label: "Evening · 6:00 PM" },
]

function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const value = name.toLowerCase()
  const Icon = /organic|food|garden|green/.test(value)
    ? Leaf
    : /glass|bottle/.test(value)
      ? BottleWine
      : /paper|cardboard/.test(value)
        ? FileText
        : /metal|can|aluminium|aluminum/.test(value)
          ? Boxes
          : /plastic/.test(value)
            ? Recycle
            : Package
  return <Icon aria-hidden="true" className={className} />
}

function validWeight(value: string, maxWeight: number) {
  const amount = Number(value)
  return /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value) && Number.isFinite(amount) && amount >= 0.01 && amount <= maxWeight
}

function validateMaterials(lines: WasteLine[], options: PickupOptions): Errors {
  const errors: Errors = {}
  if (!lines.length) errors.materials = "Select at least one material to continue."
  const photoBytes = lines.reduce((total, line) => total + (line.image ? Math.ceil((line.image.split(",")[1]?.length ?? 0) * 0.75) : 0), 0)
  if (photoBytes > 2 * 1024 * 1024) errors.materials = "Photos must total 2 MB or less. Remove a photo to continue."
  for (const line of lines) {
    if (!validWeight(line.weight, options.maxWeight))
      errors[`weight-${line.key}`] = `Enter a weight from 0.01 to ${options.maxWeight} kg, up to two decimal places.`
    if (line.notes.length > 500) errors[`notes-${line.key}`] = "Use 500 characters or fewer."
  }
  return errors
}

function validatePickup(details: PickupDetails, options: PickupOptions): Errors {
  const errors: Errors = {}
  if (details.contactName.trim().length < 2 || details.contactName.trim().length > 100) errors.contactName = "Enter a name between 2 and 100 characters."
  const digits = details.phone.replace(/\D/g, "")
  if (!/^\+?[0-9][0-9 ()-]{6,19}$/.test(details.phone.trim()) || digits.length < 7 || digits.length > 15) errors.phone = "Enter a valid phone number."
  if (!options.serviceAreas.some((area) => area.id === details.serviceAreaId)) errors.serviceAreaId = "Choose an active service area."
  if (details.address.trim().length < 10 || details.address.trim().length > 500) errors.address = "Enter your full pickup address (10–500 characters)."
  if (!details.preferredDate) errors.preferredDate = "Choose your preferred pickup date."
  if (!timeSlots.some((slot) => slot.value === details.preferredTime)) errors.preferredTime = "Choose a preferred time slot."
  if (details.preferredDate && details.preferredTime) {
    const pickupAt = new Date(`${details.preferredDate}T${details.preferredTime}:00+06:00`)
    if (!Number.isFinite(pickupAt.getTime()) || pickupAt <= new Date()) errors.preferredDate = "Choose a date and time in the future."
  }
  if (details.instructions.length > 1000) errors.instructions = "Use 1,000 characters or fewer."
  return errors
}

function Confirmation({ result }: { result: PickupConfirmation }) {
  return <Card className="mx-auto max-w-2xl border-forest/15 bg-warm-white p-6 text-center shadow-sm sm:p-10">
    <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint text-forest"><CheckCircle2 aria-hidden="true" className="size-9" /></span>
    <p className="mt-5 text-xs font-extrabold tracking-[0.18em] text-leaf uppercase">Request received</p>
    <h2 className="mt-2 text-2xl text-forest sm:text-3xl" role="status">Your pickup request has been submitted!</h2>
    <p className="mt-3 text-muted-foreground">Your request is waiting for the collection team to review it. Keep the request number for your records.</p>
    <div className="mt-6 rounded-xl border border-forest/10 bg-cream p-5 text-left">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-sm text-muted-foreground">Request number</dt><dd className="mt-1 font-extrabold break-all text-forest">{result.requestNumber}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Status</dt><dd className="mt-1"><Badge variant="warning">Requested</Badge></dd></div>
        <div><dt className="text-sm text-muted-foreground">Payment status</dt><dd className="mt-1 font-bold">{result.paymentStatus}</dd></div>
        <div><dt className="text-sm text-muted-foreground">Estimated collection fee</dt><dd className="mt-1 font-extrabold">{pickupMoney.format(result.estimatedFee)}</dd></div>
      </dl>
    </div>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Link href="/dashboard/my-requests" className={buttonVariants({ size: "lg" })}>View My Requests <ArrowRight aria-hidden="true" /></Link>
      <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "lg" })}>Back to Dashboard</Link>
    </div>
  </Card>
}

export function PickupForm({
  options,
  serviceAreaId,
  customerName,
  loadingCategories = false,
  optionsError = "",
  onServiceAreaChange,
  onRetryCategories,
  onDirtyChange,
  onSubmittingChange,
  onSubmitted,
}: {
  options: PickupOptions
  serviceAreaId: string
  customerName: string
  loadingCategories?: boolean
  optionsError?: string
  onServiceAreaChange?: (serviceAreaId: string) => void
  onRetryCategories?: () => void
  onDirtyChange?: (dirty: boolean) => void
  onSubmittingChange?: (pending: boolean) => void
  onSubmitted?: (result: PickupConfirmation) => void
}) {
  const [step, setStep] = useState(0)
  const [lines, setLines] = useState<WasteLine[]>([])
  const [details, setDetails] = useState<PickupDetails>({
    contactName: customerName,
    phone: "",
    serviceAreaId,
    address: "",
    preferredDate: "",
    preferredTime: "",
    instructions: "",
  })
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [estimate, setEstimate] = useState<PickupEstimate | null>(null)
  const [locked, setLocked] = useState(false)
  const [confirmation, setConfirmation] = useState<PickupConfirmation | null>(null)
  const nextKey = useRef(0)
  const submitting = useRef(false)
  const requestKey = useRef<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [catalogCategories] = useState(options.categories)
  const maxCategories = Math.min(options.maxCategories, catalogCategories.length)
  const serviceAreaName = options.serviceAreas.find((area) => area.id === details.serviceAreaId)?.name ?? ""
  const unpricedSelectedCategories = lines.filter((line) => !options.categories.some((category) => category.id === line.categoryId))

  function goTo(nextStep: number, clearErrors = true) {
    setStep(nextStep)
    if (clearErrors) setErrors({})
    setError("")
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function toggleCategory(categoryId: string) {
    setEstimate(null)
    setError("")
    onDirtyChange?.(true)
    setLines((previous) => {
      const existing = previous.find((line) => line.categoryId === categoryId)
      if (existing) return previous.filter((line) => line.categoryId !== categoryId)
      if (previous.length >= maxCategories) return previous
      return [...previous, { key: nextKey.current++, categoryId, weight: "", notes: "" }]
    })
    setErrors((previous) => ({ ...previous, materials: "" }))
  }

  function changeLine(key: number, field: "weight" | "notes" | "image", value: string) {
    setEstimate(null)
    onDirtyChange?.(true)
    setLines((previous) => previous.map((line) => line.key === key ? { ...line, [field]: value } : line))
    setErrors((previous) => ({ ...previous, [`${field}-${key}`]: "" }))
  }

  function changeDetails(field: keyof PickupDetails, value: string) {
    setEstimate(null)
    onDirtyChange?.(true)
    setDetails((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: "", ...(field === "preferredTime" ? { preferredDate: "" } : {}) }))
  }

  function selectServiceArea(value: string) {
    if (value === details.serviceAreaId) return
    setDetails((previous) => ({ ...previous, serviceAreaId: value }))
    setEstimate(null)
    setErrors({})
    setError("")
    onDirtyChange?.(true)
    onServiceAreaChange?.(value)
  }

  function showErrors(form: HTMLFormElement, nextErrors: Errors) {
    setErrors(nextErrors)
    const first = Object.keys(nextErrors).find((key) => nextErrors[key])
    if (first) form.querySelector<HTMLElement>(`[id="${first}"]`)?.focus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const form = event.currentTarget

    if (step === 0) {
      const nextErrors = validateMaterials(lines, options)
      for (const line of lines) {
        const imageError = errors[`image-${line.key}`]
        if (imageError) nextErrors[`image-${line.key}`] = imageError
      }
      if (Object.keys(nextErrors).length) { showErrors(form, nextErrors); return }
      goTo(1)
      return
    }

    if (step === 1) {
      const nextErrors = validatePickup(details, options)
      if (details.serviceAreaId && optionsError)
        nextErrors.serviceAreaId = "Approved prices could not be loaded. Retry before continuing."
      if (details.serviceAreaId && !optionsError && !loadingCategories && !options.categories.length)
        nextErrors.serviceAreaId = "There are no approved collection prices for this area yet. Choose another service area or contact the collection team."
      if (details.serviceAreaId && !optionsError && !loadingCategories && unpricedSelectedCategories.length)
        nextErrors.materials = "Some selected materials do not have approved prices in this area. Go back to Materials to update your selection."
      if (Object.keys(nextErrors).length) { showErrors(form, nextErrors); return }
      submitting.current = true
      setPending(true)
      onSubmittingChange?.(true)
      setError("")
      try {
        const result = await estimatePickupRequest({
          serviceAreaId: details.serviceAreaId,
          categories: lines.map((line) => ({ categoryId: line.categoryId, estimatedWeight: Number(line.weight) })),
        })
        if (!result.success) { setError(result.message); return }
        setEstimate(result.data)
        goTo(2)
      } catch {
        setError("We couldn't calculate the estimate. Your details are still here; please retry.")
      } finally {
        submitting.current = false
        setPending(false)
        onSubmittingChange?.(false)
      }
      return
    }

    const materialErrors = validateMaterials(lines, options)
    const pickupErrors = validatePickup(details, options)
    if (Object.keys(materialErrors).length || Object.keys(pickupErrors).length) {
      goTo(Object.keys(materialErrors).length ? 0 : 1, false)
      setErrors({ ...materialErrors, ...pickupErrors })
      return
    }
    submitting.current = true
    setPending(true)
    onSubmittingChange?.(true)
    setError("")
    try {
      requestKey.current ??= crypto.randomUUID()
      const input: PickupInput = {
        idempotencyKey: requestKey.current,
        categories: lines.map((line) => ({
          categoryId: line.categoryId,
          estimatedWeight: Number(line.weight),
          notes: line.notes.trim(),
          ...(line.image ? { image: line.image } : {}),
        })),
        quote: estimate?.quote,
        ...details,
      }
      const result = await submitPickupRequest(input)
      if (result.success) {
        toast("Pickup request submitted.", "success")
        setConfirmation(result.data)
        onDirtyChange?.(false)
        onSubmitted?.(result.data)
      } else {
        setError(result.message)
        setLocked(Boolean(result.retrySameDetails))
        if (!result.retrySameDetails) requestKey.current = null
      }
    } catch {
      setError("We couldn't confirm your request. Retry the same details to check for a saved request.")
      setLocked(true)
    } finally {
      submitting.current = false
      setPending(false)
      onSubmittingChange?.(false)
    }
  }

  if (confirmation) return <Confirmation result={confirmation} />

  return <div className="min-w-0">
    <ol aria-label="Pickup request steps" className="relative mb-6 grid grid-cols-3 gap-1 border-b border-forest/10 pb-5 sm:gap-3">
      <span aria-hidden="true" className="absolute top-4 right-[16.5%] left-[16.5%] h-0.5 bg-forest/10 sm:top-[18px]" />
      <span aria-hidden="true" className="absolute top-4 left-[16.5%] h-0.5 bg-leaf transition-[width] duration-300 motion-reduce:transition-none sm:top-[18px]" style={{ width: `${step * 33.5}%` }} />
      {steps.map(({ label }, index) => <li key={label} aria-current={step === index ? "step" : undefined} className="relative z-10 flex min-w-0 items-center gap-2">
        <span className={cn("grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-colors sm:size-9", index < step ? "border-forest bg-forest text-white" : index === step ? "border-forest bg-warm-white text-forest ring-4 ring-mint/70" : "border-forest/15 bg-warm-white text-muted-foreground")}>
          {index < step ? <Check aria-hidden="true" className="size-4" /> : `0${index + 1}`}
        </span>
        <span className={cn("relative z-10 min-w-0 bg-warm-white px-1 text-[10px] leading-tight sm:text-xs", index === step ? "font-extrabold text-forest" : "font-semibold text-muted-foreground")}>{label}</span>
      </li>)}
    </ol>

    <form onSubmit={submit} noValidate aria-busy={pending}>
      <div className="min-w-0">
        <div className="mb-5">
          <h2 ref={headingRef} tabIndex={-1} className="text-xl font-medium tracking-tight text-forest focus:outline-none sm:text-2xl">{step === 2 ? `Looking good, ${serviceAreaName}.` : steps[step].title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{step === 0 ? "Select all the materials you have. You can add an estimated weight next." : step === 1 ? "Provide your pickup location and preferred collection schedule." : "Here’s a summary. The final fee is confirmed once your Operator weighs your collection."}</p>
        </div>

        {step === 0 && <div className="space-y-5">
          {catalogCategories.length > 0 && <>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {catalogCategories.map((category, index) => {
              const selected = lines.some((line) => line.categoryId === category.id)
              const disabled = !selected && lines.length >= maxCategories
              const iconTones = ["bg-mint", "bg-sky-100", "bg-lime-100", "bg-amber-100", "bg-orange-100", "bg-violet-100"]
              return <button type="button" key={category.id} aria-pressed={selected} disabled={disabled} onClick={() => toggleCategory(category.id)} className={cn("group flex min-h-20 min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition duration-200 motion-reduce:transition-none sm:gap-3 sm:px-4", selected ? "border-leaf bg-[#f2f6ef] shadow-sm" : "border-forest/10 bg-warm-white hover:border-leaf/60 hover:bg-cream", disabled && "cursor-not-allowed opacity-50")}>
                <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-md border transition-colors", selected ? "border-leaf bg-leaf text-white" : "border-forest/25 bg-white text-transparent")}><Check className="size-3.5" /></span>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-leaf transition-transform group-hover:scale-[1.03] motion-reduce:transition-none", iconTones[index % iconTones.length])}><CategoryIcon name={category.name} className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold text-ink">{category.name}</span>
                  {category.description && <span className="mt-0.5 block truncate text-xs leading-snug text-muted-foreground">{category.description}</span>}
                </span>
              </button>
            })}
          </div>
          {errors.materials && <p id="materials" role="alert" className="text-sm font-semibold text-destructive">{errors.materials}</p>}
          {lines.length > 0 && <section aria-labelledby="estimated-weights-title" className="rounded-xl border border-forest/10 bg-[#f5f7f2] px-3 py-4 sm:px-4">
            <div className="mb-2 flex items-center justify-between gap-3"><h3 id="estimated-weights-title" className="text-sm font-extrabold text-forest">Estimated weight</h3><span className="text-xs text-muted-foreground">in kilograms</span></div>
            {lines.map((line) => {
              const category = catalogCategories.find((item) => item.id === line.categoryId)
              if (!category) return null
              return <div key={line.key} className="border-t border-forest/10 py-2.5 first:border-0">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{category.name}</span>
                  <Field id={`weight-${line.key}`} label={<span className="sr-only">Estimated weight for {category.name} in kilograms</span>} required error={errors[`weight-${line.key}`]}>
                    {(control) => <div className="relative w-28"><Input {...control} type="number" inputMode="decimal" min="0.01" max={options.maxWeight} step="0.01" placeholder="0.00" value={line.weight} className="h-10 bg-white pr-10" onChange={(event) => changeLine(line.key, "weight", event.target.value)} /><span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-bold text-muted-foreground">kg</span></div>}
                  </Field>
                  <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0 text-muted-foreground" aria-label={`Remove ${category.name}`} onClick={() => toggleCategory(line.categoryId)}><Trash2 aria-hidden="true" className="size-4" /></Button>
                </div>
                <details className="group/details mt-1.5 pl-0 sm:pl-1">
                  <summary className="w-fit cursor-pointer text-xs font-semibold text-leaf underline-offset-2 hover:underline">Add description or photo</summary>
                  <div className="mt-3 grid gap-3 rounded-lg bg-white p-3 sm:grid-cols-2">
                    <Field id={`notes-${line.key}`} label="Description (optional)" error={errors[`notes-${line.key}`]} className="min-w-0 content-start">
                      {(control) => <Input {...control} className="h-12" maxLength={500} placeholder="Anything helpful about this material" value={line.notes} onChange={(event) => changeLine(line.key, "notes", event.target.value)} />}
                    </Field>
                    <Field id={`image-${line.key}`} label="Waste photo (optional)" hint="JPEG, PNG or WebP, up to 1 MB." error={errors[`image-${line.key}`]} className="min-w-0 content-start">
                    {(control) => <Input {...control} type="file" className="h-12" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                      const file = event.currentTarget.files?.[0]
                      if (!file) { changeLine(line.key, "image", ""); return }
                      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1024 * 1024) {
                        setErrors((previous) => ({ ...previous, [`image-${line.key}`]: "Choose a JPEG, PNG or WebP image up to 1 MB." }))
                        changeLine(line.key, "image", "")
                        event.currentTarget.value = ""
                        return
                      }
                      const reader = new FileReader()
                      reader.onload = () => { if (typeof reader.result === "string") changeLine(line.key, "image", reader.result) }
                      reader.onerror = () => setErrors((previous) => ({ ...previous, [`image-${line.key}`]: "The image could not be read. Please choose it again." }))
                      reader.readAsDataURL(file)
                    }} />}
                    </Field>
                  </div>
                </details>
              </div>
            })}
          </section>}
          </>}
          {!catalogCategories.length && <Alert><AlertTitle>No materials are available yet</AlertTitle>Published category information will appear here when available.</Alert>}
        </div>}

        {step === 1 && <div className="grid gap-4 sm:grid-cols-2">
          <Field id="contactName" label="Contact name" required error={errors.contactName}>{(control) => <Input {...control} autoComplete="name" maxLength={100} value={details.contactName} onChange={(event) => changeDetails("contactName", event.target.value)} />}</Field>
          <Field id="phone" label="Phone number" required error={errors.phone}>{(control) => <Input {...control} type="tel" autoComplete="tel" maxLength={20} placeholder="Enter your phone number" value={details.phone} onChange={(event) => changeDetails("phone", event.target.value)} />}</Field>
          <Field id="pickup-service-area" label="Service area" required error={errors.serviceAreaId}>{(control) => <Select {...control} value={details.serviceAreaId} onChange={(event) => selectServiceArea(event.target.value)}><option value="">Choose your service area</option>{options.serviceAreas.map((area) => <option key={area.id} value={area.id}>{area.name}</option>)}</Select>}</Field>
          {details.serviceAreaId && loadingCategories && <div role="status" className="flex min-h-16 items-center gap-3 rounded-xl border border-forest/10 bg-white px-4 text-sm text-muted-foreground sm:col-span-2"><Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /> Loading approved collection prices for {serviceAreaName}…</div>}
          {details.serviceAreaId && optionsError && !loadingCategories && <Alert variant="danger" className="sm:col-span-2"><AlertTitle>Collection prices could not be loaded</AlertTitle>{optionsError}{onRetryCategories && <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetryCategories}>Retry loading prices</Button>}</Alert>}
          {details.serviceAreaId && !optionsError && !loadingCategories && !options.categories.length && <Alert variant="warning" className="sm:col-span-2"><AlertTitle>No approved collection prices for this area</AlertTitle>Collection is not currently available here. Choose another active service area or contact the collection team.{onRetryCategories && <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onRetryCategories}>Retry loading prices</Button>}</Alert>}
          {details.serviceAreaId && !optionsError && !loadingCategories && options.categories.length > 0 && unpricedSelectedCategories.length > 0 && <Alert variant="warning" className="sm:col-span-2"><AlertTitle>Some selected materials are unavailable here</AlertTitle>No approved price is available for {unpricedSelectedCategories.map((line) => catalogCategories.find((category) => category.id === line.categoryId)?.name ?? "a selected material").join(", ")}. Go back to Materials to update your selection.</Alert>}
          {details.serviceAreaId && !optionsError && !loadingCategories && options.categories.length > 0 && <section aria-labelledby="area-materials-title" className="rounded-xl border border-forest/10 bg-[#f5f7f2] p-4 sm:col-span-2"><h3 id="area-materials-title" className="font-extrabold text-forest">Materials available in {serviceAreaName}</h3><p className="mt-1 text-xs text-muted-foreground">Approved collection fees for this area</p><ul className="mt-2 divide-y divide-forest/10">{options.categories.map(category => <li key={category.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="font-semibold">{category.name}</span><span className="shrink-0 font-bold text-forest">{category.pricePerKg === undefined ? "Price unavailable" : `${pickupMoney.format(category.pricePerKg)} / kg`}</span></li>)}</ul></section>}
          <Field id="preferredDate" label="Preferred pickup date" required error={errors.preferredDate}>{(control) => <Input {...control} type="date" min={options.minDate} value={details.preferredDate} onChange={(event) => changeDetails("preferredDate", event.target.value)} />}</Field>
          <Field id="address" label="Pickup address" required error={errors.address} className="sm:col-span-2">{(control) => <Textarea {...control} autoComplete="street-address" maxLength={500} className="min-h-24" placeholder="House, road, neighborhood and a nearby landmark" value={details.address} onChange={(event) => changeDetails("address", event.target.value)} />}</Field>
          <Field id="preferredTime" label="Preferred time slot" required hint="Your preferred time will be confirmed by the collection team." error={errors.preferredTime}>{(control) => <Select {...control} value={details.preferredTime} onChange={(event) => changeDetails("preferredTime", event.target.value)}><option value="">Choose a time</option>{timeSlots.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}</Select>}</Field>
          <Field id="instructions" label="Additional instructions (optional)" error={errors.instructions} className="sm:col-span-2">{(control) => <Textarea {...control} maxLength={1000} className="min-h-20" placeholder="Access instructions or other helpful details" value={details.instructions} onChange={(event) => changeDetails("instructions", event.target.value)} />}</Field>
        </div>}

        {step === 2 && <div className="space-y-4">
          <Card className="overflow-hidden rounded-2xl border-forest/10 bg-white p-0 shadow-none">
            <div className="flex items-center justify-between gap-3 border-b border-forest/10 px-4 py-4 sm:px-5"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-mint text-forest"><Recycle aria-hidden="true" className="size-5" /></span><div><h3 className="font-extrabold text-forest">Materials</h3><p className="text-xs text-muted-foreground">Estimated quantities and collection rates</p></div></div><Button type="button" variant="outline" size="sm" disabled={locked} onClick={() => goTo(0)}>Edit</Button></div>
            <ul className="divide-y divide-forest/10 px-4 sm:px-5">{lines.map((line) => {
              const category = catalogCategories.find((item) => item.id === line.categoryId)
              const estimateLine = estimate?.lines.find((item) => item.categoryId === line.categoryId)
              return <li key={line.key} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-cream text-forest"><CategoryIcon name={category?.name ?? "waste"} className="size-4" /></span><div className="min-w-0"><p className="font-bold">{category?.name}</p><p className="text-xs text-muted-foreground">{line.weight} kg estimated{line.notes ? ` · ${line.notes}` : ""}</p></div></div><div className="text-right text-sm"><p className="font-bold">{estimateLine ? `${pickupMoney.format(estimateLine.unitPrice)} / kg` : "No approved price"}</p><p className="text-xs text-muted-foreground">Estimated fee {estimateLine ? pickupMoney.format(estimateLine.estimatedFee) : "Unavailable"}</p></div></li>
            })}</ul>
            <div className="flex items-center justify-between gap-3 bg-cream px-4 py-4 sm:px-5"><span className="font-extrabold text-forest">Estimated collection fee</span><span className="text-xl font-extrabold text-forest">{estimate ? pickupMoney.format(estimate.estimatedFee) : "Calculating…"}</span></div>
          </Card>
          <Card className="overflow-hidden rounded-2xl border-forest/10 bg-white p-0 shadow-none">
            <div className="flex items-center justify-between gap-3 border-b border-forest/10 px-4 py-4 sm:px-5"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-cream text-forest"><Truck aria-hidden="true" className="size-5" /></span><div><h3 className="font-extrabold text-forest">Pickup details</h3><p className="text-xs text-muted-foreground">Location and preferred schedule</p></div></div><Button type="button" variant="outline" size="sm" disabled={locked} onClick={() => goTo(1)}>Edit</Button></div>
            <dl className="grid gap-3 p-4 text-sm sm:grid-cols-2 sm:p-5"><div><dt className="text-muted-foreground">Service area</dt><dd className="font-semibold">{serviceAreaName}</dd></div><div><dt className="text-muted-foreground">Date and preferred time</dt><dd className="font-semibold">{details.preferredDate} · {timeSlots.find((slot) => slot.value === details.preferredTime)?.label}</dd></div><div className="sm:col-span-2"><dt className="text-muted-foreground">Pickup address</dt><dd className="font-semibold break-words">{details.address}</dd></div><div><dt className="text-muted-foreground">Contact</dt><dd className="font-semibold">{details.contactName} · {details.phone}</dd></div><div><dt className="text-muted-foreground">Instructions</dt><dd className="font-semibold break-words">{details.instructions || "None"}</dd></div></dl>
          </Card>
          <Alert><AlertTitle>Estimate only</AlertTitle>The collection fee is based on your estimated weights and current approved rates. The final amount is calculated after the Operator records actual weights.</Alert>
        </div>}

        <ActionToast message={error} kind="error" />
        {locked && <Link href="/dashboard/my-requests" className="mt-2 block w-fit font-bold underline">Check My Requests</Link>}
      </div>

      <div className="sticky bottom-0 z-20 mt-6 flex items-center justify-between gap-3 border-t border-forest/10 bg-warm-white/95 px-1 py-3 backdrop-blur-sm supports-[backdrop-filter]:bg-warm-white/90 sm:px-0">
        {step > 0 ? <Button type="button" variant="outline" disabled={pending || (locked && step === 2)} onClick={() => goTo(step - 1)}><ArrowLeft aria-hidden="true" /> Back</Button> : <span className="text-xs text-muted-foreground">Step 1 of 3</span>}
        <Button type="submit" disabled={pending || (step === 1 && loadingCategories) || (step === 2 && !estimate)} size="lg" className="min-h-12 bg-forest px-5 text-white hover:bg-leaf">
          {pending ? <><Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> {step === 1 ? "Calculating estimate…" : "Submitting…"}</> : step === 2 ? <><Wallet aria-hidden="true" className="size-4" /> Submit Request</> : <>Continue <ArrowRight aria-hidden="true" /></>}
        </Button>
      </div>
    </form>
  </div>
}
