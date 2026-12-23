"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Recycle } from "lucide-react"
import { saveAssignedPickupRecycling } from "@/app/operator/requests/actions"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { OperatorAssignedRequest } from "@/lib/operator-requests"

const format = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 })
function weightText(value?: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${format.format(value)} kg`
    : "Not recorded"
}

function hundredths(value?: number) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 10000
  )
    return null
  const rounded = Math.round(value * 100)
  return Math.abs(rounded / 100 - value) < 1e-8 ? rounded : null
}

function inputHundredths(value: string) {
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)) return null
  return hundredths(Number(value))
}

type Category = OperatorAssignedRequest["categories"][number]
type Draft = { recyclable: string; nonRecyclable: string }

export function OperatorRecyclingBreakdown({
  request,
  readOnly = false,
}: {
  request: OperatorAssignedRequest
  readOnly?: boolean
}) {
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    request.categories.map((line) => ({
      recyclable:
        line.recyclableWeight == null ? "" : String(line.recyclableWeight),
      nonRecyclable:
        line.nonRecyclableWeight == null
          ? ""
          : String(line.nonRecyclableWeight),
    }))
  )
  const [saved, setSaved] = useState<Record<number, Category>>({})
  const [completed, setCompleted] = useState(false)
  const [pending, setPending] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<{
    index: number
    success: boolean
    message: string
  } | null>(null)
  const submitting = useRef(false)
  const router = useRouter()
  const categories = request.categories.map((category, index) =>
    category.processingStatus === "PROCESSED"
      ? category
      : (saved[index] ?? category)
  )
  const allowed =
    !readOnly && request.recyclingRecording?.allowed === true && !completed

  function change(index: number, field: keyof Draft, value: string) {
    setDrafts((previous) =>
      previous.map((item, position) =>
        position === index ? { ...item, [field]: value } : item
      )
    )
    if (feedback?.index === index && !feedback.success) setFeedback(null)
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
    index: number,
    recyclable: number | null,
    nonRecyclable: number | null,
    ready: boolean
  ) {
    event.preventDefault()
    if (
      !allowed ||
      !ready ||
      recyclable === null ||
      nonRecyclable === null ||
      submitting.current
    )
      return
    submitting.current = true
    setPending(index)
    setFeedback(null)
    try {
      const result = await saveAssignedPickupRecycling(request.requestNumber, {
        categoryIndex: index,
        recyclableWeight: recyclable / 100,
        nonRecyclableWeight: nonRecyclable / 100,
      })
      setFeedback({ index, success: result.success, message: result.message })
      if (result.success) {
        setSaved((previous) => ({
          ...previous,
          [index]: result.request.categories[index],
        }))
        setCompleted(result.request.status === "COMPLETED")
        router.refresh()
      }
    } catch {
      setFeedback({
        index,
        success: false,
        message:
          "We couldn’t save the recycling breakdown. Refresh and try again.",
      })
    } finally {
      submitting.current = false
      setPending(null)
    }
  }

  return (
    <Card id="recycling-breakdown" className="min-w-0 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <Recycle aria-hidden="true" className="size-5 text-primary" /> Recycling
        weight breakdown
      </h2>
      <p className="mt-1 text-sm break-words text-muted-foreground">
        {request.requestNumber} · {request.customer.name}
      </p>
      {allowed ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Divide each measured weight into recyclable and non-recyclable waste.
          Save each category when its remaining weight is zero.
        </p>
      ) : !readOnly && request.status !== "COMPLETED" && !completed ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Recycling can be recorded after payment is verified.
        </p>
      ) : null}
      {!categories.length ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No waste categories recorded.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {categories.map((category, index) => {
            const actual = hundredths(category.actualWeight)
            const processed = category.processingStatus === "PROCESSED"
            const editable = allowed && !processed && actual !== null
            const value = drafts[index] ?? { recyclable: "", nonRecyclable: "" }
            const recyclableText =
              category.recyclableWeight == null
                ? value.recyclable
                : String(category.recyclableWeight)
            const nonRecyclableText =
              category.nonRecyclableWeight == null
                ? value.nonRecyclable
                : String(category.nonRecyclableWeight)
            const recyclable = inputHundredths(recyclableText)
            const nonRecyclable = inputHundredths(nonRecyclableText)
            const remaining =
              actual === null ||
              (recyclable === null && recyclableText !== "") ||
              (nonRecyclable === null && nonRecyclableText !== "")
                ? null
                : actual - (recyclable ?? 0) - (nonRecyclable ?? 0)
            const ready =
              editable &&
              recyclable !== null &&
              nonRecyclable !== null &&
              remaining === 0
            const errors = (text: string, amount: number | null) =>
              text && amount === null
                ? "Enter a non-negative weight with up to two decimal places."
                : actual !== null && amount !== null && amount > actual
                  ? "Weight cannot exceed the actual collected weight."
                  : undefined
            return (
              <form
                key={`${category.categoryName}-${index}`}
                noValidate
                onSubmit={(event) =>
                  submit(event, index, recyclable, nonRecyclable, ready)
                }
                className="min-w-0 space-y-4 rounded-xl border bg-background p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold break-words">
                      {category.categoryName}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Estimated {weightText(category.estimatedWeight)}
                    </p>
                    {category.processedAt &&
                      Number.isFinite(
                        new Date(category.processedAt).getTime()
                      ) && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Processed{" "}
                          {new Intl.DateTimeFormat("en-BD", {
                            dateStyle: "medium",
                            timeStyle: "short",
                            timeZone: "Asia/Dhaka",
                          }).format(new Date(category.processedAt))}
                        </p>
                      )}
                  </div>
                  <Badge variant={processed ? "success" : "neutral"}>
                    {processed ? "Processed" : "Pending"}
                  </Badge>
                </div>
                <div className="rounded-lg bg-card p-3">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Actual collected weight
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-primary">
                    {weightText(category.actualWeight)}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(["recyclable", "nonRecyclable"] as const).map((field) => {
                    const isRecyclable = field === "recyclable"
                    const label = isRecyclable
                      ? "Recyclable weight"
                      : "Non-recyclable weight"
                    const recorded = isRecyclable
                      ? category.recyclableWeight
                      : category.nonRecyclableWeight
                    const text = isRecyclable
                      ? recyclableText
                      : nonRecyclableText
                    const amount = isRecyclable ? recyclable : nonRecyclable
                    return (
                      <div
                        key={field}
                        className={`min-w-0 rounded-lg border p-3 ${isRecyclable ? "bg-secondary/40" : "bg-muted/40"}`}
                      >
                        {editable && recorded == null ? (
                          <Field
                            id={`recycling-${index}-${field}`}
                            label={`${label} (kg)`}
                            required
                            error={errors(text, amount)}
                          >
                            {(control) => (
                              <Input
                                {...control}
                                aria-label={`${label} for ${category.categoryName} (kg)`}
                                type="number"
                                inputMode="decimal"
                                min="0"
                                max={(actual ?? 0) / 100}
                                step="0.01"
                                value={text}
                                placeholder="0.00"
                                disabled={pending !== null}
                                onChange={(event) =>
                                  change(index, field, event.target.value)
                                }
                              />
                            )}
                          </Field>
                        ) : (
                          <>
                            <p className="text-sm font-semibold">{label}</p>
                            <p className="mt-2 text-lg font-bold">
                              {weightText(recorded)}
                            </p>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
                {actual === null ? (
                  <Alert variant="warning">
                    A valid actual collected weight is required.
                  </Alert>
                ) : editable ? (
                  <div
                    className={`rounded-lg border p-3 text-sm font-semibold ${ready ? "bg-success-surface text-success" : "bg-card text-muted-foreground"}`}
                    role="status"
                  >
                    {ready
                      ? "Balanced — ready to save"
                      : remaining === null
                        ? "Enter valid weights."
                        : remaining < 0
                          ? `${weightText(Math.abs(remaining) / 100)} over actual weight`
                          : remaining > 0
                            ? `${weightText(remaining / 100)} remaining`
                            : "Enter both weights to confirm the breakdown."}
                  </div>
                ) : processed ? (
                  <p className="text-sm font-semibold text-muted-foreground">
                    {recyclable !== null &&
                    nonRecyclable !== null &&
                    remaining === 0
                      ? "Balanced breakdown"
                      : "Recorded breakdown needs review."}
                  </p>
                ) : null}
                {feedback?.index === index && (
                  <Alert variant={feedback.success ? "success" : "danger"}>
                    {feedback.message}
                  </Alert>
                )}
                {editable && (
                  <Button
                    type="submit"
                    className="w-full sm:w-auto"
                    disabled={!ready || pending !== null}
                    aria-busy={pending === index}
                  >
                    {pending === index ? "Saving…" : "Save breakdown"}
                  </Button>
                )}
              </form>
            )
          })}
        </div>
      )}
    </Card>
  )
}
