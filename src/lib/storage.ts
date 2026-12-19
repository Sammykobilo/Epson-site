import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, requireConfiguration } from "./env";

function getClient() {
  requireConfiguration("STORAGE_BUCKET", "STORAGE_ACCESS_KEY", "STORAGE_SECRET_KEY", "STORAGE_REGION");
  return new S3Client({
    region: env.STORAGE_REGION!,
    endpoint: env.STORAGE_ENDPOINT,
    forcePathStyle: Boolean(env.STORAGE_ENDPOINT),
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY!,
      secretAccessKey: env.STORAGE_SECRET_KEY!,
    },
  });
}

export async function uploadDigitalFile(key: string, body: Buffer, contentType: string) {
  if (!key.startsWith("products/") || key.includes("..")) throw new Error("Invalid storage key");
  await getClient().send(new PutObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    Body: body,
    ContentType: contentType,
    ServerSideEncryption: "AES256",
  }));
}

export async function deleteDigitalFile(key: string) {
  if (!key.startsWith("products/") || key.includes("..")) throw new Error("Invalid storage key");
  await getClient().send(new DeleteObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: key }));
}

export async function getFileMetadata(key: string) {
  if (!key.startsWith("products/") || key.includes("..")) throw new Error("Invalid storage key");
  const result = await getClient().send(new HeadObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: key }));
  return { size: result.ContentLength ?? null, contentType: result.ContentType ?? null };
}

export async function generateSecureDownload(key: string, fileName: string, expiresIn = 60) {
  if (!key.startsWith("products/") || key.includes("..")) throw new Error("Invalid storage key");
  const command = new GetObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
  });
  return getSignedUrl(getClient(), command, { expiresIn });
}
