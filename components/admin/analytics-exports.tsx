"use client"

import { Download } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import type { AnalyticsData } from "@/lib/admin-analytics"

type Report = "requests" | "collections" | "payments" | "operators"
function safeCell(value: string | number) {
  let text = String(value ?? "")
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}
function rowsFor(data: AnalyticsData, report: Report): (string | number)[][] {
  if (report === "requests") return [["Section", "Name", "Count", "Weight (kg)"], ...data.requests.byStatus.map((item) => ["Status", item.status, item.count, ""]), ...data.requests.byCategory.map((item) => ["Category", item.category, item.requests, item.estimatedWeight]), ...data.requests.byServiceArea.map((item) => ["Service area", item.serviceArea, item.requests, ""]), ...data.requests.trend.map((item) => ["Daily requests", item.date, item.count, ""]) ]
  if (report === "collections") return [["Section", "Name", "Actual weight (kg)", "Estimated weight (kg)", "Recyclable weight (kg)", "Non-recyclable weight (kg)"], ...data.collections.categories.map((item) => ["Category", item.category, item.actualWeight, "", item.recyclableWeight, item.nonRecyclableWeight]), ...data.collections.byServiceArea.map((item) => ["Service area", item.serviceArea, item.actualWeight, "", item.recyclableWeight, ""]), ...data.collections.monthly.map((item) => ["Monthly", item.month, item.actualWeight, "", item.recyclableWeight, ""]) ]
  if (report === "payments") return [["Section", "Name", "Count", "Verified revenue (BDT)"], ["Summary", "Successful", data.payments.successfulCount, data.payments.verifiedRevenue], ["Summary", "Pending", data.payments.pendingCount, 0], ["Summary", "Failed", data.payments.failedCount, 0], ...data.payments.byMethod.map((item) => ["Payment method", item.method, item.count, item.amount]), ...data.payments.daily.map((item) => ["Daily revenue", item.date, item.count, item.amount]), ...data.payments.monthly.map((item) => ["Monthly revenue", item.month, item.count, item.amount])]
  return [["Operator", "Assigned request records", "Completed requests", "Actual collected weight (kg)"], ...data.operators.performance.map((item) => [item.name, item.assignedRequestCount, item.completedRequestCount, item.actualCollectedWeight])]
}
export function AnalyticsExports({ data }: { data: AnalyticsData }) {
  const labels: [Report, string][] = [["requests", "Pickup requests"], ["collections", "Collection and recycling"], ["payments", "Payments"], ["operators", "Operator performance"]]
  function download(report: Report, label: string) {
    const content = rowsFor(data, report).map((row) => row.map(safeCell).join(",")).join("\r\n")
    const blob = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `ecocycle-${data.isDemo ? "demo-" : ""}${report}-${data.range.from}-to-${data.range.to}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    void label
  }
  return <div className="flex flex-wrap gap-2">{labels.map(([report, label]) => <button className={buttonVariants({ variant: "outline", size: "sm" })} key={report} onClick={() => download(report, label)} type="button"><Download aria-hidden="true" className="size-4" />Export {label}</button>)}</div>
}
