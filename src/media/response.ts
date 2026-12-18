import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';

export async function mediaResponse(request: Request, path: string, contentType: string) {
  const {size} = await stat(path);
  const headers: Record<string, string> = {'Content-Type': contentType, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store'};
  const range = request.headers.get('range');
  let start = 0, end = size - 1, status = 200;
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
    start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (start > end || start >= size) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
    status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(path, {start, end})) as ReadableStream<Uint8Array>, {status, headers});
}
