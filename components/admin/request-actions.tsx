"use client"

import { toast } from "@/components/ui/toast"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Check, CalendarClock, UserRoundCog, X } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { buttonVariants } from "@/components/ui/button"
import type { AdminRequest, EligibleOperator } from "@/lib/admin-requests"
import { runAdminRequestAction, type AdminRequestAction } from "@/app/admin/requests/actions"

function scheduleDefaults(request: AdminRequest) {
  const preferred = request.pickup.scheduledAt ?? request.pickup.preferredAt
  const now = Date.now()
  const start = preferred && Date.parse(preferred) > now
    ? Date.parse(preferred) : now + 60 * 60 * 1000
  const dhaka = new Date(start + 6 * 60 * 60 * 1000).toISOString()
  return { date: dhaka.slice(0, 10), time: dhaka.slice(11, 16) }
}

function ActionDialog({
  request, action, operators = [],
}: { request: AdminRequest; action: AdminRequestAction; operators?: EligibleOperator[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [defaults] = useState(() => scheduleDefaults(request))
  const titles = { approve: "Approve request", reject: "Reject request", assign: "Assign operator and schedule pickup", schedule: "Update pickup schedule" }
  function submit(formData: FormData) {
    const payload: Record<string, string> = {}
    if (action === "reject") payload.reason = String(formData.get("reason") || "").trim()
    if (action === "assign") payload.operatorId = String(formData.get("operatorId") || "")
    if (action === "assign" || action === "schedule") {
      payload.scheduledDate = String(formData.get("scheduledDate") || "")
      payload.scheduledTime = String(formData.get("scheduledTime") || "")
    }
    startTransition(async () => {
      try {
        const result = await runAdminRequestAction(request.requestNumber, action, payload)
        toast(result.message, result.success ? "success" : "error")
        if (result.success) router.refresh()
      } catch {
        toast("The request could not be updated. Please try again.", "error")
      }
    })
  }
  const dateTimeFields = action === "assign" || action === "schedule"
  return <Dialog>
    <DialogTrigger className={buttonVariants({ variant: action === "reject" ? "outline" : "default", size: "sm" })}>
      {action === "approve" ? <Check aria-hidden="true" /> : action === "reject" ? <X aria-hidden="true" /> : action === "assign" ? <UserRoundCog aria-hidden="true" /> : <CalendarClock aria-hidden="true" />}
      {action === "approve" ? "Approve" : action === "reject" ? "Reject" : action === "assign" ? request.operator ? "Reassign / schedule" : "Assign & schedule" : "Reschedule"}
    </DialogTrigger>
    <DialogContent>
      <DialogTitle>{titles[action]}</DialogTitle>
      <DialogDescription>Request {request.requestNumber}. The server checks the current request state before saving.</DialogDescription>
      <form action={submit} className="mt-5 grid gap-4">
        {action === "reject" && <label className="grid gap-1.5 text-sm font-semibold">Reason<textarea name="reason" minLength={10} maxLength={500} required rows={4} className="min-h-24 rounded-lg border bg-background px-3 py-2 text-sm font-normal" placeholder="Explain why this request cannot be accepted." /></label>}
        {action === "assign" && <label className="grid gap-1.5 text-sm font-semibold">Operator<Select name="operatorId" required defaultValue=""><option value="" disabled>Select an active operator</option>{operators.map((operator) => <option key={operator.id} value={operator.id}>{operator.name}{operator.email ? ` · ${operator.email}` : ""}</option>)}</Select>{!operators.length && <span className="text-xs font-normal text-muted-foreground">No active operators are available.</span>}</label>}
        {dateTimeFields && <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-sm font-semibold">Pickup date (Bangladesh)<Input name="scheduledDate" type="date" required defaultValue={defaults.date} /></label><label className="grid gap-1.5 text-sm font-semibold">Pickup time<Input name="scheduledTime" type="time" required defaultValue={defaults.time} /></label></div>}
        {action === "approve" && <p className="rounded-lg bg-secondary p-3 text-sm">This moves the request to Approved. Assign an operator and schedule it as a separate step.</p>}

        <button type="submit" disabled={pending || (action === "assign" && !operators.length)} className={buttonVariants({ size: "lg" })}>{pending ? "Saving…" : titles[action]}</button>
      </form>
    </DialogContent>
  </Dialog>
}

export function AdminRequestActions({ request, operators, operatorError }: { request: AdminRequest; operators: EligibleOperator[]; operatorError?: string }) {
  const allowed = request.status === "REQUESTED" ? ["approve", "reject"] as const : request.status === "APPROVED" ? ["assign"] as const : request.status === "SCHEDULED" ? ["assign", "schedule"] as const : []
  if (!allowed.length) return <p className="text-sm text-muted-foreground">No admin actions are available for this request status.</p>
  return <div className="flex flex-wrap gap-2">{operatorError && <p role="alert" className="w-full text-sm text-destructive">Operator assignment could not be loaded. {operatorError}</p>}{allowed.filter((action) => action !== "assign" || !operatorError).map((action) => <ActionDialog key={action} request={request} action={action} operators={operators} />)}</div>
}
