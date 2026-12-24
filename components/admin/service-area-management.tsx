import { DemoBadge } from "@/components/ui/demo-badge"
import { apiErrorMessage } from "@/lib/customer-api"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Layers3, MapPin, Search, Tag } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { CreateServiceAreaForm, EditServiceAreaDialog, ServiceAreaStatusAction } from "@/components/admin/service-area-actions"
import { getAdminServiceAreas, type AdminServiceArea, type ServiceAreaFilters, type ServiceAreaList } from "@/lib/admin-service-areas"

const dateFormat = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })

function dateText(value?: string) {
  if (!value) return "Not recorded"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "Not recorded" : dateFormat.format(date)
}

function Status({ area }: { area: AdminServiceArea }) {
  if (!area.active) return <Badge variant="neutral">Inactive</Badge>
  if (!area.parentsOperational) return <Badge variant="warning">Parent inactive</Badge>
  if (area.kind !== "area") return <Badge variant="success">Active</Badge>
  return area.operational
    ? <Badge variant="success">Bookable</Badge>
    : <Badge variant="warning">Unverified</Badge>
}

function StatCards({ list }: { list: ServiceAreaList }) {
  const items = [
    ["Locations", list.stats.totalServiceAreas, MapPin],
    ["Active records", list.stats.activeServiceAreas, Tag],
    ["Inactive records", list.stats.inactiveServiceAreas, Layers3],
    ["Locations with requests", list.stats.areasWithPickupRequests, MapPin],
  ] as const
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map(([label, value, Icon]) => <Card key={label} className="flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><div><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 text-xl font-extrabold">{value.toLocaleString("en-BD")}</p></div></Card>)}</div>
}

function pageHref(filters: ServiceAreaFilters, page: number) {
  const query = new URLSearchParams()
  if (filters.search) query.set("search", filters.search)
  if (filters.status !== "ALL") query.set("status", filters.status)
  if (filters.sort !== "name_asc") query.set("sort", filters.sort)
  query.set("page", String(page))
  return `/admin/service-areas?${query.toString()}`
}

function AreaTable({ areas }: { areas: AdminServiceArea[] }) {
  return <div className="hidden overflow-x-auto md:block"><table aria-label="Service areas" className="min-w-[940px] w-full border-collapse text-left text-sm"><thead className="bg-muted"><tr>{["Location", "Type", "Parent", "Pickup requests", "Booking availability", "Created", "Last updated", "Actions"].map((label) => <th key={label} scope="col" className="px-3 py-3 font-bold">{label}</th>)}</tr></thead><tbody>{areas.map((area) => <tr key={area.id} className="border-b last:border-b-0"><td className="px-3 py-3"><div className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><MapPin aria-hidden="true" className="size-4" /></span><div><p className="font-bold">{area.name}<DemoBadge record={area} /></p><p className="mt-0.5 text-xs text-muted-foreground">{area.pathName}</p><p className="font-mono text-[10px] text-muted-foreground">{area.id}</p></div></div></td><td className="px-3 py-3 capitalize">{area.kind}</td><td className="px-3 py-3 text-muted-foreground">{area.parentName || "Top level"}</td><td className="px-3 py-3">{area.totalPickupRequests}</td><td className="px-3 py-3"><Status area={area} /></td><td className="whitespace-nowrap px-3 py-3">{dateText(area.createdAt)}</td><td className="whitespace-nowrap px-3 py-3">{dateText(area.updatedAt)}</td><td className="px-3 py-3"><div className="flex gap-2"><EditServiceAreaDialog key={`${area.id}-${area.updatedAt ?? ""}`} area={area} /><ServiceAreaStatusAction area={area} /></div></td></tr>)}</tbody></table></div>
}

function AreaCard({ area }: { area: AdminServiceArea }) {
  return <article className="space-y-3 rounded-xl border bg-card p-4"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><MapPin aria-hidden="true" className="size-5" /></span><div className="min-w-0"><h3 className="font-extrabold">{area.name}<DemoBadge record={area} /></h3><p className="mt-1 text-sm text-muted-foreground">{area.pathName}</p></div></div><Status area={area} /></div><dl className="grid grid-cols-2 gap-2 text-sm"><div><dt className="text-xs text-muted-foreground">Type</dt><dd className="capitalize">{area.kind}</dd></div><div><dt className="text-xs text-muted-foreground">Parent</dt><dd>{area.parentName || "Top level"}</dd></div><div><dt className="text-xs text-muted-foreground">Pickup requests</dt><dd>{area.totalPickupRequests}</dd></div><div><dt className="text-xs text-muted-foreground">Created</dt><dd>{dateText(area.createdAt)}</dd></div></dl><div className="flex gap-2"><EditServiceAreaDialog key={`${area.id}-${area.updatedAt ?? ""}`} area={area} /><ServiceAreaStatusAction area={area} /></div></article>
}

export function ServiceAreaLoading() {
  return <div role="status" aria-label="Loading service areas" className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-20" />)}</div><Skeleton className="h-64" /></div>
}

export async function ServiceAreaManagementContent({ filters }: { filters: ServiceAreaFilters }) {
  let list: ServiceAreaList
  try {
    list = await getAdminServiceAreas(filters)
  } catch (error) {
    return <Card><ErrorState title="Service areas could not be loaded" description={apiErrorMessage(error)} action={<Link href="/admin/service-areas" className={buttonVariants({ variant: "outline" })}>Retry</Link>} /></Card>
  }
  return <div className="space-y-5"><StatCards list={list} /><CreateServiceAreaForm parents={list.parentOptions} /><Card className="overflow-hidden"><form action="/admin/service-areas" className="grid gap-3 border-b p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(16rem,1.5fr)_minmax(10rem,.7fr)_minmax(10rem,.9fr)_auto]"><label className="relative"><span className="sr-only">Search service area name</span><Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="search" className="pl-9" defaultValue={filters.search} placeholder="Search cities, zones, and areas" /></label><label><span className="sr-only">Area status</span><Select name="status" defaultValue={filters.status}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select></label><label><span className="sr-only">Sort service areas</span><Select name="sort" defaultValue={filters.sort}><option value="name_asc">Name A to Z</option><option value="name_desc">Name Z to A</option><option value="newest">Newest created</option><option value="oldest">Oldest created</option></Select></label><button type="submit" className={buttonVariants({ size: "lg" })}>Apply</button></form>
    {list.areas.length ? <><AreaTable areas={list.areas} /><div className="grid gap-3 p-4 md:hidden">{list.areas.map((area) => <AreaCard key={area.id} area={area} />)}</div><nav aria-label="Service area result pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-sm"><p className="text-muted-foreground">{list.total.toLocaleString("en-BD")} records · page {list.page} of {list.totalPages}</p><div className="flex gap-2"><Link aria-disabled={list.page <= 1} tabIndex={list.page <= 1 ? -1 : undefined} href={pageHref(filters, Math.max(1, list.page - 1))} className={buttonVariants({ variant: "outline", size: "sm" })}><ChevronLeft aria-hidden="true" />Previous</Link><Link aria-disabled={list.page >= list.totalPages} tabIndex={list.page >= list.totalPages ? -1 : undefined} href={pageHref(filters, Math.min(list.totalPages, list.page + 1))} className={buttonVariants({ variant: "outline", size: "sm" })}>Next<ChevronRight aria-hidden="true" /></Link></div></nav></> : <EmptyState title={filters.search || filters.status !== "ALL" ? "No matching locations" : "No service locations yet"} description="Add a city, zone, or service area above. New records are inactive until an Admin verifies service availability." />}
  </Card><p className="text-xs text-muted-foreground">Activate a city, then its zones, then each service area after confirming collection coverage. Customer pickup requests only include active areas under active parents. Existing request snapshots remain intact after deactivation.</p></div>
}
