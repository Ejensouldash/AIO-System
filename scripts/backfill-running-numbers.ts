/**
 * One-time backfill for the running-number feature.
 *  - PO Upload intakes without logNo  → POL-<year>-NNNNN (year of upload, oldest first)
 *  - PO-SOA Check cases without caseNo → PSC-<year>-NNNNN, and link intakeId via the PO object key
 *  - Existing Sales Orders keep their current SO numbers (already printed / shared);
 *    they are linked to their PO-SOA case and get paymentRequired from the customer's terms.
 *
 * Safe to re-run: only rows that are still missing data are touched.
 * Run: npx tsx scripts/backfill-running-numbers.ts [--dry-run]
 */
import { prisma } from "../src/lib/prisma"
import { nextSequence } from "../src/lib/sequence"
import { customerRequiresPaymentFirst } from "../src/lib/sales-ordering/payment-terms"

const dryRun = process.argv.includes("--dry-run")

async function main() {
  console.log(dryRun ? "DRY RUN — no changes will be written" : "Backfilling running numbers…")

  const intakes = await prisma.salesDocumentIntake.findMany({
    where: { logNo: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, fileName: true, createdAt: true },
  })
  for (const intake of intakes) {
    if (dryRun) {
      console.log(`  intake ${intake.fileName} → POL (${intake.createdAt.getFullYear()})`)
      continue
    }
    const logNo = await prisma.$transaction(async tx => {
      const no = await nextSequence("POL", tx, intake.createdAt)
      await tx.salesDocumentIntake.update({ where: { id: intake.id }, data: { logNo: no } })
      return no
    })
    console.log(`  intake ${intake.fileName} → ${logNo}`)
  }

  const cases = await prisma.creditCheckCase.findMany({
    where: { OR: [{ caseNo: null }, { intakeId: null }] },
    orderBy: { createdAt: "asc" },
    select: { id: true, caseNo: true, intakeId: true, poR2ObjectKey: true, poFileName: true, createdAt: true },
  })
  for (const c of cases) {
    const intake = c.intakeId ? null : await prisma.salesDocumentIntake.findFirst({ where: { r2ObjectKey: c.poR2ObjectKey }, select: { id: true } })
    const intakeTaken = intake ? await prisma.creditCheckCase.findFirst({ where: { intakeId: intake.id }, select: { id: true } }) : null
    if (dryRun) {
      console.log(`  case ${c.poFileName} → ${c.caseNo || "PSC"}${intake && !intakeTaken ? " (+ link intake)" : ""}`)
      continue
    }
    const caseNo = await prisma.$transaction(async tx => {
      const no = c.caseNo || (await nextSequence("PSC", tx, c.createdAt))
      await tx.creditCheckCase.update({
        where: { id: c.id },
        data: { caseNo: no, ...(intake && !intakeTaken ? { intakeId: intake.id } : {}) },
      })
      return no
    })
    console.log(`  case ${c.poFileName} → ${caseNo}`)
  }

  const orders = await prisma.salesOrder.findMany({
    where: { creditCheckCaseId: null },
    select: { id: true, internalSoNo: true, sourceDocumentId: true, customer: { select: { creditTermDays: true, creditTermsRaw: true } } },
  })
  for (const so of orders) {
    const linkedCase = so.sourceDocumentId
      ? await prisma.creditCheckCase.findFirst({ where: { intakeId: so.sourceDocumentId, salesOrder: null }, select: { id: true, caseNo: true } })
      : null
    const paymentRequired = customerRequiresPaymentFirst(so.customer)
    if (!dryRun) {
      await prisma.salesOrder.update({
        where: { id: so.id },
        data: { paymentRequired, ...(linkedCase ? { creditCheckCaseId: linkedCase.id } : {}) },
      })
    }
    console.log(`  SO ${so.internalSoNo}: paymentRequired=${paymentRequired}${linkedCase ? ` linked ${linkedCase.caseNo}` : ""}`)
  }

  console.log(`Done: ${intakes.length} intakes, ${cases.length} cases, ${orders.length} sales orders.`)
}

main()
  .catch(error => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
