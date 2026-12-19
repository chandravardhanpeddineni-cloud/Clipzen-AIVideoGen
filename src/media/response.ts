import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';

export function parseByteRange(value: string, size: number): {start: number; end: number} | null {
  if (!Number.isSafeInteger(size) || size <= 0) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return null;
  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return null;
    return {start: Math.max(0, size - suffixLength), end: size - 1};
  }
  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start >= size || requestedEnd < start) return null;
  return {start, end: Math.min(requestedEnd, size - 1)};
}

export async function mediaResponse(request: Request, path: string, contentType: string) {
  const {size} = await stat(path);
  const headers: Record<string, string> = {'Content-Type': contentType, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
  const range = request.headers.get('range');
  const parsed = range === null ? null : parseByteRange(range, size);
  if (range !== null && !parsed) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  const start = parsed?.start ?? 0, end = parsed?.end ?? size - 1, status = parsed ? 206 : 200;
  if (parsed) {
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(path, {start, end})) as ReadableStream<Uint8Array>, {status, headers});
}
