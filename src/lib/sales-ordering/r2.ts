import "server-only"

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

function requireEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is not configured`)
  return value
}

export function getR2Config() {
  const accountId = requireEnv("R2_ACCOUNT_ID")
  return {
    bucket: requireEnv("R2_BUCKET_NAME"),
    endpoint: process.env.R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`,
    accountId,
  }
}

export function getR2Client() {
  const { endpoint } = getR2Config()
  return new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
  })
}

export function safePdfName(fileName: string) {
  const base = fileName.replace(/\.pdf$/i, "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
  return `${base || "customer-document"}.pdf`
}

export async function createPdfUploadUrl(objectKey: string, contentType: string) {
  const { bucket } = getR2Config()
  return getSignedUrl(
    getR2Client(),
    new PutObjectCommand({ Bucket: bucket, Key: objectKey, ContentType: contentType }),
    { expiresIn: 300 },
  )
}

export async function createPdfViewUrl(objectKey: string) {
  const { bucket } = getR2Config()
  return getSignedUrl(
    getR2Client(),
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ResponseContentType: "application/pdf",
      ResponseContentDisposition: "inline",
    }),
    { expiresIn: 3600 },
  )
}

export async function assertR2Object(objectKey: string) {
  const { bucket } = getR2Config()
  return getR2Client().send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }))
}

export async function readR2Object(objectKey: string) {
  const { bucket } = getR2Config()
  const response = await getR2Client().send(new GetObjectCommand({ Bucket: bucket, Key: objectKey }))
  if (!response.Body) throw new Error("R2 object has no body")
  return Buffer.from(await response.Body.transformToByteArray())
}

export async function putR2Object(objectKey: string, body: Buffer | Uint8Array, contentType: string = "application/pdf") {
  const { bucket } = getR2Config()
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: body,
      ContentType: contentType,
    })
  )
}

export async function deleteR2Object(objectKey: string) {
  const { bucket } = getR2Config()
  await getR2Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }))
}

/** Signed inline view URL for any stored file type (PDF or image). */
export async function createFileViewUrl(objectKey: string, contentType: string, fileName?: string) {
  const { bucket } = getR2Config()
  const safeName = (fileName || "document").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 100)
  return getSignedUrl(
    getR2Client(),
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ResponseContentType: contentType,
      ResponseContentDisposition: `inline; filename="${safeName}"`,
    }),
    { expiresIn: 3600 },
  )
}

/** Moves an object to a new key (R2 has no rename: copy + delete). */
export async function moveR2Object(fromKey: string, toKey: string, contentType: string) {
  const body = await readR2Object(fromKey)
  await putR2Object(toKey, body, contentType)
  await deleteR2Object(fromKey).catch(() => undefined)
  return body
}
