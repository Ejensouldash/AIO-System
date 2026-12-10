import type { Locale } from "../config"
import { commonEn, commonMs } from "./common"
import { navEn, navMs } from "./nav"
import { authEn, authMs } from "./auth"
import { errorsEn, errorsMs } from "./errors"

export const enDictionary = {
  common: commonEn,
  nav: navEn,
  auth: authEn,
  errors: errorsEn,
} as const

export type Dictionary = {
  [NS in keyof typeof enDictionary]: Record<keyof (typeof enDictionary)[NS], string>
}

export const msDictionary: Dictionary = {
  common: commonMs,
  nav: navMs,
  auth: authMs,
  errors: errorsMs,
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: enDictionary,
  ms: msDictionary,
}

type JoinKey<NS extends string, K extends string> = `${NS}.${K}`

export type TranslationKey = {
  [NS in keyof typeof enDictionary]: JoinKey<NS & string, keyof (typeof enDictionary)[NS] & string>
}[keyof typeof enDictionary]
