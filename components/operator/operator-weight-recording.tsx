"use client"

import { useRef, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Scale } from "lucide-react"
import { saveAssignedPickupWeights } from "@/app/operator/requests/actions"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { OperatorAssignedRequest } from "@/lib/operator-requests"

const weightFormat = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
})

function weightText(weight?: number) {
  return typeof weight === "number" && Number.isFinite(weight)
    ? `${weightFormat.format(weight)} kg`
    : "Not recorded"
}

function validateWeight(value: string, maximum: number) {
  if (!value.trim()) return "Enter the actual collected weight."
  const weight = Number(value)
  if (!Number.isFinite(weight) || weight < 0.01 || weight > maximum)
    return `Enter a weight from 0.01 to ${weightFormat.format(maximum)} kg.`
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value))
    return "Use a number with up to two decimal places."
  return ""
}

function WeightDifference({
  estimated,
  actual,
}: {
  estimated?: number
  actual?: number
}) {
  if (
    typeof estimated !== "number" ||
    !Number.isFinite(estimated) ||
    typeof actual !== "number" ||
    !Number.isFinite(actual)
  )
    return <span className="text-muted-foreground">—</span>
  const difference = Math.round((actual - estimated) * 100) / 100
  return difference === 0 ? (
    <span className="text-muted-foreground">Matches estimate</span>
  ) : (
    <span className="font-semibold text-foreground">
      {weightText(Math.abs(difference))} {difference > 0 ? "above" : "below"}{" "}
      estimate
    </span>
  )
}

export function OperatorWeightRecording({
  request,
  readOnly = false,
}: {
  request: OperatorAssignedRequest
  readOnly?: boolean
}) {
  const [values, setValues] = useState(() =>
    request.categories.map((line) =>
      line.actualWeight == null ? "" : String(line.actualWeight)
    )
  )
  const [errors, setErrors] = useState<string[]>([])
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const [savedRequest, setSavedRequest] =
    useState<OperatorAssignedRequest | null>(null)
  const submitting = useRef(false)
  const router = useRouter()
  const current = savedRequest ?? request
  const categories = current.categories
  const maximum = current.weightRecording?.maxWeight ?? 10000
  const allowed =
    !readOnly && current.weightRecording?.allowed === true && !savedRequest

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!allowed || submitting.current) return
    const submittedValues = categories.map((line, index) =>
      line.actualWeight == null
        ? (values[index] ?? "")
        : String(line.actualWeight)
    )
    const validation = submittedValues.map((value) =>
      validateWeight(value, maximum)
    )
    setErrors(validation)
    setFeedback(null)
    if (validation.some(Boolean)) return
    submitting.current = true
    setPending(true)
    try {
      const result = await saveAssignedPickupWeights(
        request.requestNumber,
        submittedValues.map((value, categoryIndex) => ({
          categoryIndex,
          actualWeight: Number(value),
        }))
      )
      setFeedback(result)
      if (result.success) {
        setSavedRequest(result.request)
        router.refresh()
      } else {
        submitting.current = false
      }
    } catch {
      submitting.current = false
      setFeedback({
        success: false,
        message:
          "We couldn’t save the weights. Refresh and check the request before retrying.",
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <Scale aria-hidden="true" className="size-5 text-primary" /> Actual
        waste weight
      </h2>
      <p className="mt-1 text-sm break-words text-muted-foreground">
        {request.requestNumber} · {request.customer.name}
      </p>
      {allowed && (
        <p className="mt-3 text-sm text-muted-foreground">
          Enter the measured weight for each waste category. Saving confirms the
          final weights and prepares the request for payment.
        </p>
      )}
      {!readOnly && !allowed && current.status === "SCHEDULED" && (
        <p className="mt-3 text-sm text-muted-foreground">
          Confirm collection before recording actual weights.
        </p>
      )}
      {!readOnly && !allowed && current.status === "COLLECTED" && (
        <p className="mt-3 text-sm text-muted-foreground">
          Weight recording is unavailable for this request. Check its current
          details or contact an Administrator.
        </p>
      )}
      {!categories.length ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No waste categories recorded.
        </p>
      ) : (
        <form noValidate onSubmit={submit} className="mt-4 space-y-4">
          <div className="divide-y rounded-xl border">
            {categories.map((category, index) => {
              const value = values[index] ?? ""
              const editable = allowed && category.actualWeight == null
              const actual = editable
                ? validateWeight(value, maximum)
                  ? undefined
                  : Number(value)
                : category.actualWeight
              return (
                <div
                  key={`${category.categoryName}-${index}`}
                  className="grid min-w-0 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr] lg:items-start"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Waste category
                    </p>
                    <p className="mt-1 text-sm font-bold break-words">
                      {category.categoryName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      Estimated weight
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {weightText(category.estimatedWeight)}
                    </p>
                  </div>
                  {editable ? (
                    <Field
                      id={`actual-weight-${index}`}
                      label={
                        <span className="text-xs">Actual weight (kg)</span>
                      }
                      error={errors[index]}
                      required
                    >
                      {(control) => (
                        <Input
                          {...control}
                          aria-label={`Actual weight for ${category.categoryName} (kg)`}
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          max={maximum}
                          step="0.01"
                          placeholder="0.00"
                          value={value}
                          disabled={pending}
                          onChange={(event) => {
                            const next = event.target.value
                            setValues((previous) =>
                              previous.map((item, indexOfItem) =>
                                indexOfItem === index ? next : item
                              )
                            )
                            setErrors((previous) =>
                              previous.map((item, indexOfItem) =>
                                indexOfItem === index ? "" : item
                              )
                            )
                          }}
                        />
                      )}
                    </Field>
                  ) : (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground">
                        Actual weight
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {weightText(category.actualWeight)}
                      </p>
                      {errors[index] && (
                        <p role="alert" className="text-xs text-destructive">
                          {errors[index]}
                        </p>
                      )}
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      Weight difference
                    </p>
                    <p className="mt-1 text-sm">
                      <WeightDifference
                        estimated={category.estimatedWeight}
                        actual={actual}
                      />
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
          {feedback && (
            <Alert variant={feedback.success ? "success" : "danger"}>
              {feedback.message}
            </Alert>
          )}
          {allowed && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Use up to two decimal places. Saved weights are final.
              </p>
              <Button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="w-full sm:w-auto"
              >
                {pending ? "Saving…" : "Save actual weights"}
              </Button>
            </div>
          )}
        </form>
      )}
    </Card>
  )
}
