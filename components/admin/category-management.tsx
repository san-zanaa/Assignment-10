import { DemoBadge } from "@/components/ui/demo-badge"
import { CollectionFees } from "@/components/admin/collection-fees"
import { isAdminDemo } from "@/lib/admin-data"
import { apiErrorMessage, customerApi, readApiData } from "@/lib/customer-api"
import { BuybackRates, type BuybackRate } from "@/components/admin/buyback-rates"
import { Alert } from "@/components/ui/alert"
import Link from "next/link"
import { ChevronLeft, ChevronRight, CircleDollarSign, Layers3, Search, Tag, Tags } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states"
import { CategoryStatusAction, CreateCategoryForm, EditCategoryDialog } from "@/components/admin/category-actions"
import { getAdminCategories, type AdminWasteCategory, type CategoryFilters, type AdminCategoryList } from "@/lib/admin-categories"

const money = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", minimumFractionDigits: 2 })
const date = new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeZone: "Asia/Dhaka" })
function dateText(value?: string) { if (!value) return "Not recorded"; const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? "Not recorded" : date.format(parsed) }
function Status({ category }: { category: AdminWasteCategory }) { return <Badge variant={category.active ? "success" : category.pendingApproval ? "warning" : "neutral"}>{category.active ? "Active" : category.pendingApproval ? "Pending approval" : "Inactive"}</Badge> }
function StatCards({ list }: { list: AdminCategoryList }) {
  const items = [["Waste categories", list.stats.totalCategories, Tags], ["Active categories", list.stats.activeCategories, Tag], ["Inactive categories", list.stats.inactiveCategories, Layers3], ["Pricing configurations", list.stats.pricingConfigurations, CircleDollarSign]] as const
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map(([label, value, Icon]) => <Card key={label} className="flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Icon aria-hidden="true" className="size-5" /></span><div><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className="mt-1 text-xl font-extrabold">{value.toLocaleString("en-BD")}</p></div></Card>)}</div>
}
function pageHref(filters: CategoryFilters, page: number) { const query = new URLSearchParams(); if (filters.search) query.set("search", filters.search); if (filters.status !== "ALL") query.set("status", filters.status); if (filters.sort !== "name_asc") query.set("sort", filters.sort); query.set("page", String(page)); return `/admin/categories?${query.toString()}` }
function CategoryTable({ categories }: { categories: AdminWasteCategory[] }) {
  return <div className="hidden overflow-x-auto md:block"><table aria-label="Waste categories and pricing" className="min-w-[970px] w-full border-collapse text-left text-sm"><thead className="bg-muted"><tr>{["Waste category", "Description", "Collection fee", "Status", "Created", "Last updated", "Actions"].map((label) => <th key={label} scope="col" className="px-3 py-3 font-bold">{label}</th>)}</tr></thead><tbody>{categories.map((category) => <tr key={category.id} className="border-b last:border-b-0"><td className="px-3 py-3"><div className="flex items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Tag aria-hidden="true" className="size-4" /></span><div><p className="font-bold">{category.name}{category.areaName && ` · ${category.areaName}`}<DemoBadge record={category} /></p><p className="font-mono text-[10px] text-muted-foreground">{category.id}</p></div></div></td><td className="max-w-64 px-3 py-3"><p className="line-clamp-2 text-muted-foreground">{category.description || "No description recorded"}</p></td><td className="whitespace-nowrap px-3 py-3 font-extrabold">{category.pricePerKg === null ? "Not configured" : `${money.format(category.pricePerKg)} / kg`}</td><td className="px-3 py-3"><Status category={category} /></td><td className="whitespace-nowrap px-3 py-3">{dateText(category.createdAt)}</td><td className="whitespace-nowrap px-3 py-3">{dateText(category.updatedAt)}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-2"><EditCategoryDialog key={`${category.id}-${category.updatedAt ?? ""}`} category={category} /><CategoryStatusAction category={category} /></div></td></tr>)}</tbody></table></div>
}
function CategoryCard({ category }: { category: AdminWasteCategory }) {
  return <article className="space-y-3 rounded-xl border bg-card p-4"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary"><Tag aria-hidden="true" className="size-5" /></span><div className="min-w-0"><h3 className="font-extrabold">{category.name}{category.areaName && ` · ${category.areaName}`}<DemoBadge record={category} /></h3><p className="break-all font-mono text-[10px] text-muted-foreground">{category.id}</p></div></div><Status category={category} /></div><p className="text-sm text-muted-foreground">{category.description || "No description recorded"}</p><p className="text-lg font-extrabold text-primary">{category.pricePerKg === null ? "Price not configured" : `${money.format(category.pricePerKg)} / kg`}</p><dl className="grid grid-cols-2 gap-2 text-xs"><div><dt className="text-muted-foreground">Created</dt><dd>{dateText(category.createdAt)}</dd></div><div><dt className="text-muted-foreground">Last updated</dt><dd>{dateText(category.updatedAt)}</dd></div></dl><div className="flex flex-wrap gap-2"><EditCategoryDialog key={`${category.id}-${category.updatedAt ?? ""}`} category={category} /><CategoryStatusAction category={category} /></div></article>
}
export function CategoryLoading() { return <div role="status" aria-label="Loading waste categories" className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-20" />)}</div><Skeleton className="h-72" /></div> }

export async function CategoryManagementContent({ filters }: { filters: CategoryFilters }) {
  let list: AdminCategoryList
  try { list = await getAdminCategories(filters) } catch (error) { return <Card><ErrorState title="Waste categories could not be loaded" description={apiErrorMessage(error)} action={<Link href="/admin/categories" className={buttonVariants({ variant: "outline" })}>Retry</Link>} /></Card> }
  const demo = await isAdminDemo()
  const needsSetup = !demo && !list.feeCatalog?.some(category =>
    category.active && category.fees.some(fee => fee.active && list.feeAreas.some(area => area.id === fee.serviceAreaId))
  )
  const rates = demo ? [] : await customerApi("/api/admin/buyback-rates")
    .then((response) => readApiData<BuybackRate[]>(response))
    .catch(() => null)
  const templates = rates?.map(({ material }) => material).filter(name => !list.categories.some(category => category.name === name)) ?? []
  return <div className="space-y-5"><StatCards list={list} />{rates === null && <Alert variant="warning">Buyback rates could not be loaded. Refresh to retry.</Alert>}
    {rates?.length ? <BuybackRates rates={rates} /> : null}
    {!demo && <CollectionFees feeCatalog={list.feeCatalog ?? []} feeAreas={list.feeAreas ?? []} />}
    <CreateCategoryForm needsSetup={needsSetup} templates={templates} /><Card className="overflow-hidden"><form action="/admin/categories" className="grid gap-3 border-b p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(16rem,1.5fr)_minmax(10rem,.7fr)_minmax(10rem,.9fr)_auto]"><label className="relative"><span className="sr-only">Search category name</span><Search aria-hidden="true" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="search" className="pl-9" defaultValue={filters.search} placeholder="Search categories" /></label><label><span className="sr-only">Category status</span><Select name="status" defaultValue={filters.status}><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select></label><label><span className="sr-only">Sort categories</span><Select name="sort" defaultValue={filters.sort}><option value="name_asc">Name A to Z</option><option value="name_desc">Name Z to A</option><option value="newest">Newest created</option><option value="oldest">Oldest created</option></Select></label><button type="submit" className={buttonVariants({ size: "lg" })}>Apply</button></form>
    {list.categories.length ? <><CategoryTable categories={list.categories} /><div className="grid gap-3 p-4 md:hidden">{list.categories.map((category) => <CategoryCard key={category.id} category={category} />)}</div><nav aria-label="Category result pages" className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 text-sm"><p className="text-muted-foreground">{list.total.toLocaleString("en-BD")} categories · page {list.page} of {list.totalPages}</p><div className="flex gap-2"><Link aria-disabled={list.page <= 1} tabIndex={list.page <= 1 ? -1 : undefined} href={pageHref(filters, Math.max(1, list.page - 1))} className={buttonVariants({ variant: "outline", size: "sm" })}><ChevronLeft aria-hidden="true" />Previous</Link><Link aria-disabled={list.page >= list.totalPages} tabIndex={list.page >= list.totalPages ? -1 : undefined} href={pageHref(filters, Math.min(list.totalPages, list.page + 1))} className={buttonVariants({ variant: "outline", size: "sm" })}>Next<ChevronRight aria-hidden="true" /></Link></div></nav></> : <EmptyState title={filters.search || filters.status !== "ALL" ? "No matching categories" : "No categories yet"} description="Add a category above or adjust the filters. No example categories are added automatically." />}
  </Card><p className="text-xs text-muted-foreground">Only current prices are stored in this catalogue. Previous pricing is preserved on submitted pickup requests; no separate pricing history is available.</p></div>
}
