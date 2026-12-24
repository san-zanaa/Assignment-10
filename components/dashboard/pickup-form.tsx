"use client"

import { useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react"
import {
  estimatePickupRequest,
  submitPickupRequest,
} from "@/app/dashboard/request-pickup/actions"
import { Alert, AlertTitle } from "@/components/ui/alert"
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

type WasteLine = {
  key: number
  categoryId: string
  weight: string
  notes: string
  image?: string
}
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
  {
    title: "Pickup details",
    description: "Materials, address and preferred time",
    icon: MapPin,
  },
  {
    title: "Review request",
    description: "Confirm your details",
    icon: ClipboardCheck,
  },
]

function validWeight(value: string, maxWeight: number) {
  const number = Number(value)
  return (
    /^(?:\d+\.?\d{0,2}|\.\d{1,2})$/.test(value) &&
    Number.isFinite(number) &&
    number >= 0.01 &&
    number <= maxWeight
  )
}

function validateWaste(lines: WasteLine[], options: PickupOptions): Errors {
  const errors: Errors = {}
  for (const line of lines) {
    if (!options.categories.some((category) => category.id === line.categoryId))
      errors[`category-${line.key}`] = "Choose an available waste category."
    else if (
      lines.filter((other) => other.categoryId === line.categoryId).length > 1
    )
      errors[`category-${line.key}`] = "Choose each waste category only once."
    if (!validWeight(line.weight, options.maxWeight))
      errors[`weight-${line.key}`] =
        `Enter 0.01–${options.maxWeight} kg, up to two decimal places.`
    if (line.notes.length > 500)
      errors[`notes-${line.key}`] = "Use 500 characters or fewer."
  }
  return errors
}

function validatePickup(
  details: PickupDetails,
  options: PickupOptions
): Errors {
  const errors: Errors = {}
  if (
    details.contactName.trim().length < 2 ||
    details.contactName.trim().length > 100
  )
    errors.contactName = "Enter a name between 2 and 100 characters."
  const digits = details.phone.replace(/\D/g, "")
  if (
    !/^\+?[0-9][0-9 ()-]{6,19}$/.test(details.phone.trim()) ||
    digits.length < 7 ||
    digits.length > 15
  )
    errors.phone = "Enter a valid phone number."
  if (!options.serviceAreas.some((area) => area.id === details.serviceAreaId))
    errors.serviceAreaId = "Choose an available service area."
  if (details.address.trim().length < 10 || details.address.trim().length > 500)
    errors.address = "Enter your full pickup address (10–500 characters)."
  if (!details.preferredDate)
    errors.preferredDate = "Choose your preferred pickup date."
  if (!details.preferredTime)
    errors.preferredTime = "Choose your preferred pickup time."
  if (details.preferredDate && details.preferredTime) {
    const preferred = new Date(
      `${details.preferredDate}T${details.preferredTime}:00+06:00`
    )
    if (!Number.isFinite(preferred.getTime()) || preferred <= new Date())
      errors.preferredDate = "Choose a date and time in the future."
  }
  if (details.instructions.length > 1000)
    errors.instructions = "Use 1,000 characters or fewer."
  return errors
}

function RequestSummary({
  lines,
  estimate,
  options,
}: {
  lines: WasteLine[]
  estimate: PickupEstimate | null
  options: PickupOptions
}) {
  const selected = lines.filter((line) =>
    options.categories.some((category) => category.id === line.categoryId)
  )
  return (
    <Card className="h-fit min-w-0 overflow-hidden xl:sticky xl:top-24">
      <div className="bg-forest p-5 text-warm-white">
        <h2 className="text-xl">Request summary</h2>
        <p className="mt-1 text-sm text-mint">Estimated collection charges</p>
      </div>
      <div className="space-y-4 p-5">
        {selected.length ? (
          <ul className="grid gap-3">
            {selected.map((line) => {
              const category = options.categories.find(
                (item) => item.id === line.categoryId
              )!
              return (
                <li
                  key={line.key}
                  className="border-b pb-3 last:border-0 last:pb-0"
                >
                  <p className="text-sm font-bold break-words">
                    {category.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {validWeight(line.weight, options.maxWeight)
                      ? `${Number(line.weight)} kg`
                      : "Weight pending"}{" "}
                    · {pickupMoney.format(category.pricePerKg)}/kg
                  </p>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select your waste categories to see their configured unit prices.
          </p>
        )}
        <div className="rounded-xl bg-secondary p-4">
          <p className="text-sm font-semibold text-secondary-foreground">
            Estimated total
          </p>
          <p
            className="mt-1 text-2xl font-extrabold break-words"
            aria-live="polite"
          >
            {estimate ? pickupMoney.format(estimate.estimatedFee) : "Available in review"}
          </p>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your estimate is recalculated on the server using the current category
          prices. The final fee is based on the operator’s measured collection
          weights.
        </p>
      </div>
    </Card>
  )
}

function Confirmation({ result }: { result: PickupConfirmation }) {
  return (
    <Card className="mx-auto max-w-2xl p-6 text-center sm:p-10">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-success-surface text-success">
        <CheckCircle2 aria-hidden="true" className="size-9" />
      </span>
      <h2 className="mt-5 text-2xl sm:text-3xl" role="status">
        Pickup request submitted!
      </h2>
      <p className="mt-3 text-muted-foreground">
        {result.status === "REQUESTED"
          ? "Your request is awaiting approval."
          : "Your request has been saved."}{" "}
        Keep the request number for your records.
      </p>
      <div className="mt-6 rounded-xl border bg-secondary/50 p-5 text-left">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted-foreground">Request ID</dt>
            <dd className="mt-1 font-extrabold break-all">
              {result.requestNumber}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Status</dt>
            <dd className="mt-1">
              <Badge
                variant={result.status === "REQUESTED" ? "warning" : "neutral"}
                className="capitalize"
              >
                {result.status.replaceAll("_", " ").toLowerCase()}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Payment status</dt>
            <dd className="mt-1 font-bold capitalize">
              {result.paymentStatus.toLowerCase()}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              Saved estimated fee
            </dt>
            <dd className="mt-1 font-extrabold">
              {pickupMoney.format(result.estimatedFee)}
            </dd>
          </div>
        </dl>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/dashboard/my-requests"
          className={buttonVariants({ size: "lg" })}
        >
          View my requests <ArrowRight aria-hidden="true" />
        </Link>
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Back to overview
        </Link>
      </div>
    </Card>
  )
}

export function PickupForm({
  options,
  serviceAreaId,
  customerName,
  onDirtyChange,
  onSubmittingChange,
  onSubmitted,
  showSummary = true,
}: {
  options: PickupOptions
  serviceAreaId: string
  customerName: string
  onDirtyChange?: (dirty: boolean) => void
  onSubmittingChange?: (pending: boolean) => void
  onSubmitted?: (result: PickupConfirmation) => void
  showSummary?: boolean
}) {
  const [step, setStep] = useState(0)
  const [lines, setLines] = useState<WasteLine[]>([
    { key: 0, categoryId: "", weight: "", notes: "" },
  ])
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
  const [confirmation, setConfirmation] = useState<PickupConfirmation | null>(
    null
  )
  const nextKey = useRef(1)
  const submitting = useRef(false)
  const requestKey = useRef<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const maxLines = Math.min(options.maxCategories, options.categories.length)

  function changeLine(
    key: number,
    field: "categoryId" | "weight" | "notes" | "image",
    value: string
  ) {
    setEstimate(null)
    onDirtyChange?.(true)
    setLines((previous) =>
      previous.map((line) =>
        line.key === key ? { ...line, [field]: value } : line
      )
    )
    setErrors((previous) => ({
      ...previous,
      [`${field === "categoryId" ? "category" : field}-${key}`]: "",
    }))
  }

  function changeDetails(field: keyof PickupDetails, value: string) {
    setEstimate(null)
    onDirtyChange?.(true)
    setDetails((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({
      ...previous,
      [field]: "",
      ...(field === "preferredTime" ? { preferredDate: "" } : {}),
    }))
  }

  function goTo(nextStep: number) {
    setStep(nextStep)
    setErrors({})
    setError("")
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  function showErrors(form: HTMLFormElement, nextErrors: Errors) {
    setErrors(nextErrors)
    const firstField = Object.keys(nextErrors)[0]
    if (firstField)
      form.querySelector<HTMLElement>(`[id="${firstField}"]`)?.focus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    if (step === 0) {
      const nextErrors = {
        ...validateWaste(lines, options),
        ...validatePickup(details, options),
      }
      if (Object.keys(nextErrors).length) {
        showErrors(event.currentTarget, nextErrors)
        return
      }
      submitting.current = true
      setPending(true)
      onSubmittingChange?.(true)
      setError("")
      try {
        const result = await estimatePickupRequest({
          serviceAreaId: details.serviceAreaId,
          categories: lines.map((line) => ({
            categoryId: line.categoryId,
            estimatedWeight: Number(line.weight),
          })),
        })
        if (!result.success) {
          setError(result.message)
          return
        }
        setEstimate(result.data)
        goTo(1)
      } catch {
        setError("We couldn't calculate the estimate. Your details are still here; please retry.")
      } finally {
        submitting.current = false
        setPending(false)
        onSubmittingChange?.(false)
      }
      return
    }

    if (!locked) {
      const wasteErrors = validateWaste(lines, options)
      const pickupErrors = validatePickup(details, options)
      if (Object.keys(wasteErrors).length || Object.keys(pickupErrors).length) {
        goTo(0)
        setErrors({ ...wasteErrors, ...pickupErrors })
        return
      }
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
        setConfirmation(result.data)
        onDirtyChange?.(false)
        onSubmitted?.(result.data)
      }
      else {
        setError(result.message)
        setLocked(Boolean(result.retrySameDetails))
        if (!result.retrySameDetails) requestKey.current = null
      }
    } catch {
      setError(
        "We couldn't confirm your request. Retry the same details to check for a saved request."
      )
      setLocked(true)
    } finally {
      submitting.current = false
      setPending(false)
      onSubmittingChange?.(false)
    }
  }

  if (confirmation) return <Confirmation result={confirmation} />

  return (
    <div className={showSummary ? "grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]" : "min-w-0"}>
      <div className="min-w-0 space-y-5">
        <ol
          className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-3 sm:gap-4 sm:p-4"
          aria-label="Pickup request steps"
        >
          {steps.map(({ title, description, icon: Icon }, index) => (
            <li
              key={title}
              aria-current={step === index ? "step" : undefined}
              className={cn(
                "flex min-w-0 flex-col gap-2 rounded-lg p-2 sm:flex-row sm:items-center sm:gap-3",
                step === index ? "bg-secondary" : ""
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg",
                  step >= index
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {step > index ? (
                  <Check className="size-5" aria-hidden="true" />
                ) : (
                  <Icon className="size-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs leading-snug font-bold sm:text-sm">
                  {title}
                </p>
                <p className="mt-1 hidden text-xs text-muted-foreground sm:block">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <Card className="min-w-0 p-4 sm:p-6">
          <form
            onSubmit={submit}
            noValidate
            aria-busy={pending}
            className="grid gap-6"
          >
            <div className="border-b pb-4">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="text-xl focus:outline-none"
              >
                {steps[step].title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {step === 0
                  ? "Choose your materials, estimated weights, service area and preferred pickup time."
                  : "Review all details and the server-calculated estimated fee before submitting."}
              </p>
            </div>
            {step === 0 && (
              <div className="grid gap-4">
                {lines.map((line, index) => (
                  <div
                    key={line.key}
                    className="space-y-4 rounded-xl border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base">Waste category {index + 1}</h3>
                      {lines.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove waste category ${index + 1}`}
                          onClick={() =>
                            {
                              setEstimate(null)
                              onDirtyChange?.(true)
                              setLines((previous) => previous.filter((item) => item.key !== line.key))
                            }
                          }
                        >
                          <Trash2
                            className="text-destructive"
                            aria-hidden="true"
                          />
                        </Button>
                      )}
                    </div>
                    <Field
                      id={`category-${line.key}`}
                      label="Waste category"
                      required
                      error={errors[`category-${line.key}`]}
                    >
                      {(control) => (
                        <Select
                          {...control}
                          value={line.categoryId}
                          onChange={(event) =>
                            changeLine(
                              line.key,
                              "categoryId",
                              event.target.value
                            )
                          }
                        >
                          <option value="">Select a category</option>
                          {options.categories
                            .filter(
                              (category) =>
                                category.id === line.categoryId ||
                                !lines.some(
                                  (other) =>
                                    other.key !== line.key &&
                                    other.categoryId === category.id
                                )
                            )
                            .map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                                {" — "}
                                {pickupMoney.format(category.pricePerKg)}/kg
                              </option>
                            ))}
                        </Select>
                      )}
                    </Field>
                    {options.categories.find((category) => category.id === line.categoryId)?.description && (
                      <p className="text-sm text-muted-foreground">
                        {options.categories.find((category) => category.id === line.categoryId)?.description}
                      </p>
                    )}
                    <Field
                      id={`weight-${line.key}`}
                      label="Estimated weight (kg)"
                      required
                      error={errors[`weight-${line.key}`]}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          max={options.maxWeight}
                          step="0.01"
                          placeholder="e.g. 5.5"
                          value={line.weight}
                          onChange={(event) =>
                            changeLine(line.key, "weight", event.target.value)
                          }
                        />
                      )}
                    </Field>
                    <Field
                      id={`notes-${line.key}`}
                      label="Material preparation notes (optional)"
                      error={errors[`notes-${line.key}`]}
                    >
                      {(control) => (
                        <Textarea
                          {...control}
                          maxLength={500}
                          className="min-h-20"
                          placeholder="How is this waste packed or prepared?"
                          value={line.notes}
                          onChange={(event) =>
                            changeLine(line.key, "notes", event.target.value)
                          }
                        />
                      )}
                    </Field>
                    <Field
                      id={`image-${line.key}`}
                      label="Waste photo (optional)"
                      hint="JPEG, PNG or WebP; up to 1 MB per category."
                      error={errors[`image-${line.key}`]}
                    >
                      {(control) => (
                        <Input
                          {...control}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0]
                            if (!file) {
                              changeLine(line.key, "image", "")
                              return
                            }
                            if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type) || file.size > 1024 * 1024) {
                              setErrors((previous) => ({ ...previous, [`image-${line.key}`]: "Choose a JPEG, PNG or WebP image up to 1 MB." }))
                              event.currentTarget.value = ""
                              return
                            }
                            const reader = new FileReader()
                            reader.onload = () => {
                              if (typeof reader.result === "string") changeLine(line.key, "image", reader.result)
                            }
                            reader.onerror = () => setErrors((previous) => ({ ...previous, [`image-${line.key}`]: "The image could not be read. Please choose it again." }))
                            reader.readAsDataURL(file)
                          }}
                        />
                      )}
                    </Field>
                  </div>
                ))}
                {lines.length < maxLines && (
                  <Button
                    type="button"
                    variant="outline"
                    className="justify-self-start"
                    onClick={() => {
                      const key = nextKey.current++
                      setEstimate(null)
                      onDirtyChange?.(true)
                      setLines((previous) => [
                        ...previous,
                        { key, categoryId: "", weight: "", notes: "" },
                      ])
                    }}
                  >
                    <Plus aria-hidden="true" /> Add another category
                  </Button>
                )}
              </div>
            )}
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  id="contactName"
                  label="Customer name"
                  required
                  error={errors.contactName}
                >
                  {(control) => (
                    <Input
                      {...control}
                      autoComplete="name"
                      maxLength={100}
                      value={details.contactName}
                      onChange={(event) =>
                        changeDetails("contactName", event.target.value)
                      }
                    />
                  )}
                </Field>
                <Field
                  id="phone"
                  label="Phone number"
                  required
                  error={errors.phone}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="tel"
                      autoComplete="tel"
                      maxLength={20}
                      placeholder="Enter your phone number"
                      value={details.phone}
                      onChange={(event) =>
                        changeDetails("phone", event.target.value)
                      }
                    />
                  )}
                </Field>
                <Field
                  id="address"
                  label="Full pickup address"
                  required
                  error={errors.address}
                  className="sm:col-span-2"
                >
                  {(control) => (
                    <Textarea
                      {...control}
                      autoComplete="street-address"
                      maxLength={500}
                      placeholder="House, road, neighborhood and any relevant landmarks"
                      value={details.address}
                      onChange={(event) =>
                        changeDetails("address", event.target.value)
                      }
                    />
                  )}
                </Field>
                <Field
                  id="preferredDate"
                  label="Preferred pickup date"
                  required
                  error={errors.preferredDate}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="date"
                      min={options.minDate}
                      value={details.preferredDate}
                      onChange={(event) =>
                        changeDetails("preferredDate", event.target.value)
                      }
                    />
                  )}
                </Field>
                <Field
                  id="preferredTime"
                  label="Preferred pickup time"
                  required
                  error={errors.preferredTime}
                  hint="Bangladesh time (UTC+6)"
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="time"
                      value={details.preferredTime}
                      onChange={(event) =>
                        changeDetails("preferredTime", event.target.value)
                      }
                    />
                  )}
                </Field>
                <Field
                  id="instructions"
                  label="Additional instructions (optional)"
                  className="sm:col-span-2"
                  error={errors.instructions}
                >
                  {(control) => (
                    <Textarea
                      {...control}
                      maxLength={1000}
                      placeholder="Access instructions, pickup notes, or other information"
                      value={details.instructions}
                      onChange={(event) =>
                        changeDetails("instructions", event.target.value)
                      }
                    />
                  )}
                </Field>
              </div>
            )}
            {step === 1 && (
              <div className="grid gap-4">
                <div className="rounded-xl border p-4">
                  <h3 className="text-base">Waste information</h3>
                  <ul className="mt-3 grid gap-3">
                    {lines.map((line) => {
                      const category = options.categories.find(
                        (item) => item.id === line.categoryId
                      )
                      const estimateLine = estimate?.lines.find(
                        (item) => item.categoryId === line.categoryId
                      )
                      return (
                        <li
                          key={line.key}
                          className="flex flex-wrap justify-between gap-2 text-sm"
                        >
                          <span className="break-words">
                            {category?.name}{" "}
                            {line.notes && (
                              <span className="block text-muted-foreground">
                                {line.notes}
                              </span>
                            )}
                          </span>
                          <span className="font-bold">
                            {line.weight} kg ·{" "}
                            {estimateLine
                              ? pickupMoney.format(estimateLine.unitPrice)
                              : category && pickupMoney.format(category.pricePerKg)}
                            /kg
                          </span>
                          {estimateLine && (
                            <span className="w-full text-right text-xs text-muted-foreground">
                              Estimated line: {pickupMoney.format(estimateLine.estimatedFee)}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
                <div className="rounded-xl border p-4">
                  <h3 className="text-base">Pickup information</h3>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ["Contact name", details.contactName],
                      ["Phone", details.phone],
                      [
                        "Service area",
                        options.serviceAreas.find(
                          (area) => area.id === details.serviceAreaId
                        )?.name,
                      ],
                      [
                        "Date and time",
                        `${details.preferredDate} at ${details.preferredTime}`,
                      ],
                      ["Address", details.address],
                      ["Instructions", details.instructions || "None"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="font-semibold break-words">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary p-4">
                  <span className="font-semibold">Estimated total</span>
                  <span className="text-xl font-extrabold">
                    {estimate ? pickupMoney.format(estimate.estimatedFee) : "Estimate unavailable"}
                  </span>
                </div>
                <Alert>
                  <AlertTitle>Awaiting approval</AlertTitle>Submitting creates a
                  request for review. Your preferred pickup time is subject to
                  confirmation.
                </Alert>
              </div>
            )}
            {error && (
              <Alert variant="danger">
                <AlertTitle>Request could not be confirmed</AlertTitle>
                {error}
                {locked && (
                  <Link
                    href="/dashboard/my-requests"
                    className="mt-2 block w-fit font-bold underline"
                  >
                    Check my requests
                  </Link>
                )}
              </Alert>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
              {step > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending || locked}
                  onClick={() => goTo(step - 1)}
                >
                  <ArrowLeft aria-hidden="true" /> Edit details
                </Button>
              ) : (
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: "ghost" })}
                >
                  Cancel
                </Link>
              )}
              <Button
                type="submit"
                disabled={pending}
                size="lg"
                className="h-auto min-h-12 max-w-full whitespace-normal"
              >
              {pending ? (
                  <>
                    <Loader2
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                    />{" "}
                    {step === 0 ? "Calculating estimate…" : "Submitting request…"}
                  </>
                ) : step === 0 ? (
                  <>
                    Review request <ArrowRight aria-hidden="true" />
                  </>
                ) : locked ? (
                  "Retry pickup request"
                ) : (
                  <>
                    Confirm &amp; Submit Request <ArrowRight aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
      {showSummary && <RequestSummary lines={lines} estimate={estimate} options={options} />}
    </div>
  )
}
