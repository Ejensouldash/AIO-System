import { enDictionary, msDictionary } from "../src/lib/i18n/dictionaries"

function extractPlaceholders(str: string): string[] {
  const matches = str.match(/\{(\w+)\}/g) || []
  return [...new Set(matches)].sort()
}

let hasErrors = false
let totalKeys = 0

for (const ns of Object.keys(enDictionary) as Array<keyof typeof enDictionary>) {
  const enNs = enDictionary[ns] as Record<string, string>
  const msNs = msDictionary[ns] as Record<string, string> | undefined

  if (!msNs) {
    console.error(`[FAIL] Missing namespace in BM dictionary: ${ns}`)
    hasErrors = true
    continue
  }

  for (const key of Object.keys(enNs)) {
    totalKeys++
    const enVal = enNs[key]
    const msVal = msNs[key]

    if (typeof msVal !== "string" || msVal.trim().length === 0) {
      console.error(`[FAIL] Missing or empty BM translation for "${ns}.${key}"`)
      hasErrors = true
      continue
    }

    const enPh = extractPlaceholders(enVal)
    const msPh = extractPlaceholders(msVal)
    if (enPh.join(",") !== msPh.join(",")) {
      console.error(
        `[FAIL] Placeholder mismatch for "${ns}.${key}": EN=${JSON.stringify(enPh)} vs BM=${JSON.stringify(msPh)}`
      )
      hasErrors = true
    }
  }

  for (const key of Object.keys(msNs)) {
    if (!(key in enNs)) {
      console.error(`[FAIL] Extra BM key not present in EN: "${ns}.${key}"`)
      hasErrors = true
    }
  }
}

if (hasErrors) {
  console.error("i18n dictionary verification FAILED.")
  process.exit(1)
} else {
  console.log(`i18n dictionary verification PASSED (${totalKeys} EN/BM key pairs verified).`)
}
