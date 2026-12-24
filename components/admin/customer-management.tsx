import { DemoBadge } from "@/components/ui/demo-badge"
import { apiErrorMessage } from "@/lib/customer-api"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight, ClipboardList, Search, Users, UserCheck, UserMinus, UserPlus } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { getAdminCustomers, type AdminCustomer, type AdminCustomerFilters, type AdminCustomerList } from "@/lib/admin-customers"

const dateFormat = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })
function readableDate(value?: string) {
  if (!value) return "Not tracked"
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? "Not tracked" : dateFormat.format(parsed)
}
function statusVariant(status: AdminCustomer["status"]) {
  return status === "ACTIVE" ? "success" : status === "BANNED" ? "danger" : "neutral"
}
function Status({ customer }: { customer: AdminCustomer }) { return <Badge variant={statusVariant(customer.status)}>{customer.status === "BANNED" ? "Restricted" : customer.status === "ACTIVE" ? "Active" : "Inactive"}</Badge> }
function Stats({ list }: { list: AdminCustomerList }) {
  const items = [
    ["Total customers", list.stats.totalCustomers, Users],
    ["Active customers", list.stats.activeCustomers, UserCheck],
    ["Inactive customers", list.stats.inactiveCustomers, UserMinus],
    ["Registered in 30 days", list.stats.recentlyRegistered, UserPlus],
    ["With pickup requests", list.stats.customersWithRequests, ClipboardList],
  ] as const
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{items.map(([label, value, Icon]) => <Card key={label} className="flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><div><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 text-xl font-extrabold">{value.toLocaleString("en-BD")}</p></div></Card>)}</div>
}
function pageHref(filters: AdminCustomerFilters, page: number) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries({ search: filters.search, status: filters.status === "ALL" ? "" : filters.status, from: filters.from, to: filters.to, sort: filters.sort })) if (value) query.set(key, value)
  query.set("page", String(page))
  return `/admin/customers?${query.toString()}`
}
function Table({ customers }: { customers: AdminCustomer[] }) {
  return <div className="hidden overflow-x-auto md:block"><table aria-label="Customers" className="min-w-[1050px] w-full border-collapse text-left text-sm"><thead className="bg-muted"><tr>{["Customer", "Pickup phone", "Registered", "Status", "Requests", "Completed", "Last request", "Action"].map((label) => <th key={label} scope="col" className="px-3 py-3 font-bold">{label}</th>)}</tr></thead><tbody>{customers.map((customer) => <tr key={customer.id} className="border-b last:border-b-0"><td className="px-3 py-3"><Link href={`/admin/customers/${encodeURIComponent(customer.id)}`} className="font-bold text-primary underline-offset-4 hover:underline">{customer.name || "Unnamed customer"}<DemoBadge record={customer} /></Link><p className="max-w-64 truncate text-xs text-muted-foreground">{customer.email}</p><p className="font-mono text-[11px] text-muted-foreground">{customer.id}</p></td><td className="px-3 py-3">{customer.latestPickupPhone || "Not recorded"}</td><td className="whitespace-nowrap px-3 py-3">{readableDate(customer.createdAt)}</td><td className="px-3 py-3"><Status customer={customer} /></td><td className="px-3 py-3">{customer.totalRequests}</td><td className="px-3 py-3">{customer.completedRequests}</td><td className="px-3 py-3">{readableDate(customer.latestRequestAt)}</td><td className="px-3 py-3"><Link href={`/admin/customers/${encodeURIComponent(customer.id)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View details</Link></td></tr>)}</tbody></table></div>
}
function CustomerCard({ customer }: { customer: AdminCustomer }) {
  return <article className="space-y-3 rounded-xl border bg-card p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><Link href={`/admin/customers/${encodeURIComponent(customer.id)}`} className="font-extrabold text-primary underline-offset-4 hover:underline">{customer.name || "Unnamed customer"}<DemoBadge record={customer} /></Link><p className="break-all text-xs text-muted-foreground">{customer.email}</p><p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">{customer.id}</p></div><Status customer={customer} /></div><div className="grid grid-cols-2 gap-2 text-sm"><p><span className="block text-xs text-muted-foreground">Pickup phone</span>{customer.latestPickupPhone || "Not recorded"}</p><p><span className="block text-xs text-muted-foreground">Registered</span>{readableDate(customer.createdAt)}</p><p><span className="block text-xs text-muted-foreground">Requests / completed</span>{customer.totalRequests} / {customer.completedRequests}</p><p><span className="block text-xs text-muted-foreground">Last request</span>{readableDate(customer.latestRequestAt)}</p></div><Link href={`/admin/customers/${encodeURIComponent(customer.id)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View details</Link></article>
}

export function AdminCustomersLoading() { return <div role="status" aria-label="Loading customers" className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-20" />)}</div><Skeleton className="h-72" /></div> }

export async function AdminCustomersContent({ filters }: { filters: AdminCustomerFilters }) {
  if (filters.from && filters.to && filters.from > filters.to) return <ErrorState title="Check the registration date range" description="Choose a start date on or before the end date." />
  let list: AdminCustomerList
  try { list = await getAdminCustomers(filters) } catch (error) { return <Card><ErrorState title="Customers could not be loaded" description={apiErrorMessage(error)} action={<Link className={buttonVariants({ variant: "outline" })} href="/admin/customers">Retry</Link>} /></Card> }
  return <div className="space-y-5"><Stats list={list} /><Card className="overflow-hidden"><div className="border-b p-4 sm:p-5"><form action="/admin/customers" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(14rem,1.5fr)_minmax(9rem,.8fr)_minmax(10rem,.8fr)_minmax(10rem,.8fr)_minmax(9rem,.8fr)_auto]"><label className="relative"><span className="sr-only">Search customer name, email, or ID</span><Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" name="search" placeholder="Name, email or customer ID" defaultValue={filters.search} /></label><label><span className="sr-only">Account status</span><Select name="status" defaultValue={filters.status}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="BANNED">Restricted</option></Select></label><label><span className="sr-only">Registration from</span><Input type="date" name="from" aria-label="Registration from" defaultValue={filters.from} /></label><label><span className="sr-only">Registration to</span><Input type="date" name="to" aria-label="Registration to" defaultValue={filters.to} /></label><label><span className="sr-only">Sort customers</span><Select name="sort" defaultValue={filters.sort}><option value="newest">Newest registered</option><option value="oldest">Oldest registered</option><option value="name_asc">Name A to Z</option><option value="name_desc">Name Z to A</option></Select></label><button type="submit" className={buttonVariants({ size: "lg" })}>Apply</button></form><p className="mt-3 text-xs text-muted-foreground">Phone numbers come from the customer&apos;s most recent pickup request; the account profile has no canonical phone field.</p></div>
    {list.customers.length ? <><Table customers={list.customers} /><div className="grid gap-3 p-4 md:hidden">{list.customers.map((customer) => <CustomerCard key={customer.id} customer={customer} />)}</div><nav aria-label="Customer result pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-sm"><p className="text-muted-foreground">{list.total.toLocaleString("en-BD")} customers · page {list.page} of {list.totalPages}</p><div className="flex gap-2"><Link aria-disabled={list.page <= 1} tabIndex={list.page <= 1 ? -1 : undefined} href={pageHref(filters, Math.max(1, list.page - 1))} className={buttonVariants({ variant: "outline", size: "sm" })}><ChevronLeft aria-hidden="true" />Previous</Link><Link aria-disabled={list.page >= list.totalPages} tabIndex={list.page >= list.totalPages ? -1 : undefined} href={pageHref(filters, Math.min(list.totalPages, list.page + 1))} className={buttonVariants({ variant: "outline", size: "sm" })}>Next<ChevronRight aria-hidden="true" /></Link></div></nav></> : <EmptyState title={filters.search || filters.status !== "ALL" || filters.from || filters.to ? "No matching customers" : "No customers yet"} description="No customer accounts matched these filters." />}
  </Card></div>
}

export function CustomerAvatar({ customer }: { customer: Pick<AdminCustomer, "name" | "image"> }) {
  const initials = customer.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "C"
  return <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border bg-secondary text-xl font-extrabold text-primary">{customer.image ? <Image src={customer.image} alt={`${customer.name} profile`} width={64} height={64} unoptimized className="size-full object-cover" /> : initials}</span>
}
