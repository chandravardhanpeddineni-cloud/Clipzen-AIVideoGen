import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {existsSync} from 'node:fs';
import {readFile, mkdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import type {VideoProps} from '../src/types';
import {audioRoot, videoPath} from '../src/media/narration';

async function main() {
  const [jobId, videoId, propsPath] = process.argv.slice(2);
  if (!jobId || !videoId || !propsPath) throw new Error('Missing render inputs.');
  const props = JSON.parse(await readFile(propsPath, 'utf8')) as VideoProps;
  const outputLocation = videoPath(videoId);
  await mkdir(dirname(outputLocation), {recursive: true});
  const serveUrl = await bundle({entryPoint: resolve('src/remotion/index.tsx'), publicDir: audioRoot(), outDir: resolve('.remotion', 'web-' + jobId), enableCaching: false});
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (existsSync(macChrome) ? macChrome : undefined);
  const composition = await selectComposition({serveUrl, id: 'Clipzen', inputProps: props, browserExecutable});
  let last = -1;
  await renderMedia({serveUrl, composition, inputProps: props, codec: 'h264', outputLocation, browserExecutable, concurrency: 2,
    onProgress: ({progress}) => {const percent = Math.floor(progress * 100); if (percent >= last + 5) {last = percent; console.log('CLIPZEN_PROGRESS:' + progress);}}});
}
main().catch(() => {console.error('Render failed.'); process.exitCode = 1;});
