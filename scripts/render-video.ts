import {config} from 'dotenv';
import {parseArgs} from 'node:util';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import type {Plan, VideoProps} from '../src/types';
import {dirname, extname, resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {prepareVideo} from '../src/pipeline';
import {streamRender} from '../src/stream-render';

config({path: '.env.local', quiet: true});
const {values} = parseArgs({options: {
  demo: {type: 'boolean', default: false},
  topic: {type: 'string', default: 'How the Internet Works'},
  voice: {type: 'string', default: 'test'},
  full: {type: 'boolean', default: false},
  stream: {type: 'boolean', default: false},
  prepared: {type: 'string'},
  plan: {type: 'string'},
  output: {type: 'string'},
}});

async function main() {
  if (values.voice !== 'test' && values.voice !== 'viraj' && values.voice !== 'monica') throw new Error('Choose --voice test, viraj or monica.');
  console.log(values.prepared ? 'Loading prepared narration and captions…' : values.demo ? 'Preparing the offline sample narration…' : 'Generating the script and narration…');
  const props: VideoProps = values.prepared
    ? JSON.parse(await readFile(values.prepared, 'utf8')) as VideoProps
    : await prepareVideo({demo: values.demo!, topic: values.topic!, voice: values.voice,
      plan: values.plan ? JSON.parse(await readFile(values.plan, 'utf8')) as Plan : undefined});
  const outputLocation = resolve(values.output || 'output/clipzen-first-video.mp4');
  await mkdir(dirname(outputLocation), {recursive: true});
  const planLocation = values.output ? outputLocation.slice(0, -extname(outputLocation).length) + '.json' : 'output/scene-plan.json';
  await writeFile(planLocation, JSON.stringify(props, null, 2));
  console.log('Bundling the composition…');
  const serveUrl = await bundle({entryPoint: resolve('src/remotion/index.tsx'), publicDir: resolve('public'), outDir: resolve('.remotion/bundle'), enableCaching: false});
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (existsSync(macChrome) ? macChrome : undefined);
  const composition = await selectComposition({serveUrl, id: 'Clipzen', inputProps: props, browserExecutable});
  if (values.stream) {
    console.log(`Rendering ${composition.durationInFrames} frames with direct encoding…`);
    await streamRender({serveUrl, composition, props, browserExecutable, output: outputLocation, scale: values.full ? 1 : 0.5});
    console.log(`Created ${outputLocation}`);
    return;
  }
  let lastPercent = -1;
  console.log(`Rendering ${composition.durationInFrames} frames…`);
  await renderMedia({serveUrl, composition, inputProps: props, codec: 'h264', outputLocation, browserExecutable,
    scale: values.full ? 1 : 0.5, concurrency: 2,
    onProgress: ({progress}) => {
      const percent = Math.floor(progress * 100);
      if (percent >= lastPercent + 10) { lastPercent = percent; console.log(`Render ${percent}%`); }
    },
  });
  console.log(`Created ${outputLocation}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Video generation failed.');
  process.exitCode = 1;
});
