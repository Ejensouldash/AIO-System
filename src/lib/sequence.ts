import type { Prisma, PrismaClient } from "@prisma/client"
import { prisma } from "@/lib/prisma"

/**
 * Running-number prefixes.
 *  POL = PO Upload LOG number
 *  PSC = PO-SOA Check case number
 *  SO  = Sales Order number
 *  EXP = BD expedite delivery request
 */
export type SequencePrefix = "POL" | "PSC" | "SO" | "EXP"

type Db = PrismaClient | Prisma.TransactionClient

const PAD = 5

/** Business year in Malaysia time (UTC+8), so numbers roll over at local midnight on 1 Jan. */
function businessYear(date = new Date()) {
  return new Date(date.getTime() + 8 * 60 * 60 * 1000).getUTCFullYear()
}

export function formatSequence(prefix: SequencePrefix, year: number, value: number) {
  return `${prefix}-${year}-${String(value).padStart(PAD, "0")}`
}

/**
 * Atomically reserves the next running number for the given prefix, resetting yearly.
 * Pass the transaction client so the number is rolled back if the caller's write fails.
 */
export async function nextSequence(prefix: SequencePrefix, db: Db = prisma, date = new Date()) {
  const year = businessYear(date)
  const key = `${prefix}-${year}`

  // INSERT … ON CONFLICT is a single atomic statement: concurrent callers never get the same value,
  // and it is safe inside an interactive transaction (no unique-violation abort).
  const rows = await db.$queryRaw<{ value: number }[]>`
    INSERT INTO "DocumentSequence" ("key", "value", "updatedAt")
    VALUES (${key}, 1, NOW())
    ON CONFLICT ("key") DO UPDATE SET "value" = "DocumentSequence"."value" + 1, "updatedAt" = NOW()
    RETURNING "value"
  `
  const value = Number(rows[0]?.value)
  if (!value) throw new Error(`Failed to reserve running number for ${key}`)
  return formatSequence(prefix, year, value)
}
