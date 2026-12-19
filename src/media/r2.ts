import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';
import {videoPath} from './narration';
import {mediaResponse, parseByteRange} from './response';

type R2Config = {accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; endpoint: string; region: string};
type R2Global = typeof globalThis & {__clipzenR2?: {key: string; client: S3Client}};

export class R2MediaError extends Error {
  constructor(message: string) {super(message);}
}

function config(): R2Config | null {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim() || '';
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucket = process.env.CLOUDFLARE_R2_BUCKET?.trim() || '';
  if (![accountId, accessKeyId, secretAccessKey, bucket].some(Boolean)) return null;
  if (![accountId, accessKeyId, secretAccessKey, bucket].every(Boolean))
    throw new R2MediaError('Cloudflare R2 settings are incomplete. Set the account ID, access key, secret key and bucket.');
  return {accountId, accessKeyId, secretAccessKey, bucket,
    endpoint: process.env.CLOUDFLARE_R2_ENDPOINT?.trim() || `https://${accountId}.r2.cloudflarestorage.com`,
    region: process.env.CLOUDFLARE_R2_REGION?.trim() || 'auto'};
}

export function isR2Configured() {
  try {return config() !== null;}
  catch (error) {
    if (error instanceof R2MediaError) return false;
    throw error;
  }
}

function s3(configured: R2Config) {
  const global = globalThis as R2Global;
  const key = [configured.endpoint, configured.region, configured.accessKeyId, configured.secretAccessKey].join(':');
  if (global.__clipzenR2?.key !== key) {
    global.__clipzenR2?.client.destroy();
    global.__clipzenR2 = {key, client: new S3Client({region: configured.region, endpoint: configured.endpoint,
      credentials: {accessKeyId: configured.accessKeyId, secretAccessKey: configured.secretAccessKey}})};
  }
  return global.__clipzenR2.client;
}

export const videoObjectKey = (videoId: string) => `videos/${videoId}.mp4`;

export async function uploadVideoToR2(videoId: string) {
  const configured = config();
  if (!configured) return;
  try {
    const path = videoPath(videoId), details = await stat(path);
    await s3(configured).send(new PutObjectCommand({Bucket: configured.bucket, Key: videoObjectKey(videoId),
      Body: createReadStream(path), ContentLength: details.size, ContentType: 'video/mp4'}));
  } catch {
    throw new R2MediaError('The rendered video could not be uploaded to Cloudflare R2. Check the bucket and token permissions, then retry.');
  }
}

function notFound(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const value = error as {name?: string; $metadata?: {httpStatusCode?: number}};
  return value.$metadata?.httpStatusCode === 404 || value.name === 'NoSuchKey' || value.name === 'NotFound';
}

export async function videoMediaResponse(request: Request, videoId: string) {
  const configured = config();
  if (!configured) return mediaResponse(request, videoPath(videoId), 'video/mp4');
  const client = s3(configured), key = videoObjectKey(videoId);
  let size: number;
  try {
    const head = await client.send(new HeadObjectCommand({Bucket: configured.bucket, Key: key}));
    if (typeof head.ContentLength !== 'number') throw new Error('Missing object length.');
    size = head.ContentLength;
  } catch (error) {
    if (!notFound(error)) throw new R2MediaError('Cloudflare R2 could not return this video. Check the R2 connection and token permissions.');
    return mediaResponse(request, videoPath(videoId), 'video/mp4');
  }
  const range = request.headers.get('range');
  const parsed = range === null ? null : parseByteRange(range, size);
  if (range !== null && !parsed) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  const start = parsed?.start ?? 0, end = parsed?.end ?? size - 1, status = parsed ? 206 : 200;
  try {
    const normalizedRange = parsed ? `bytes=${start}-${end}` : undefined;
    const result = await client.send(new GetObjectCommand({Bucket: configured.bucket, Key: key, ...(normalizedRange ? {Range: normalizedRange} : {})}));
    if (!result.Body) throw new Error('Empty object response.');
    const headers: Record<string, string> = {'Content-Type': result.ContentType || 'video/mp4', 'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, no-store', 'Content-Length': String(result.ContentLength ?? end - start + 1)};
    if (status === 206) headers['Content-Range'] = result.ContentRange || `bytes ${start}-${end}/${size}`;
    return new Response(Readable.toWeb(result.Body as Readable) as ReadableStream<Uint8Array>, {status, headers});
  } catch {
    throw new R2MediaError('Cloudflare R2 could not stream this video. Check the R2 connection and token permissions.');
  }
}

export async function publicVideoUrl(videoId: string, fallbackBaseUrl: string) {
  const configured = config();
  if (!configured) return fallbackBaseUrl + '/api/videos/' + encodeURIComponent(videoId) + '/media';
  const client = s3(configured), key = videoObjectKey(videoId);
  try {await client.send(new HeadObjectCommand({Bucket: configured.bucket, Key: key}));}
  catch (error) {
    if (!notFound(error)) throw new R2MediaError('Cloudflare R2 could not locate the video for Instagram. Check the R2 connection and token permissions.');
    await uploadVideoToR2(videoId);
  }
  const publicBase = process.env.CLOUDFLARE_R2_PUBLIC_BASE_URL?.trim();
  if (publicBase) return new URL(key, publicBase.endsWith('/') ? publicBase : publicBase + '/').toString();
  try {
    return await getSignedUrl(client, new GetObjectCommand({Bucket: configured.bucket, Key: key}), {expiresIn: 3600});
  } catch {
    throw new R2MediaError('Could not create a temporary public video URL for Instagram. Check the R2 connection and token permissions.');
  }
}
