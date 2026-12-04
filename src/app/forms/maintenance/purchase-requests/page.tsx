import { redirect } from "next/navigation"

export const metadata = {
  title: "Purchase Requisitions | LWI BLUE Facilities Maintenance",
}

export default async function PurchaseRequestsPage() {
  redirect("/forms/maintenance/tickets")
}
