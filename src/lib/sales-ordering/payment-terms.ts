/** COD / cash customers must pay before dispatch; credit-term customers do not. */
export function customerRequiresPaymentFirst(customer: { creditTermDays: number | null; creditTermsRaw: string | null }) {
  let days = customer.creditTermDays
  if (days == null && customer.creditTermsRaw) {
    const raw = customer.creditTermsRaw.toUpperCase()
    if (/\b(COD|C\.O\.D|CASH)\b/.test(raw)) days = 0
    else {
      const match = raw.match(/(\d+)/)
      if (match) days = Number(match[1])
    }
  }
  return !(days && days > 0)
}

