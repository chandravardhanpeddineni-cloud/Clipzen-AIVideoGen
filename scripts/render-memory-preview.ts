import {mkdtemp, mkdir, copyFile, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {listProjects, workflowBundle, getPlanningVersion, getVoiceover, getTrack} from '../src/projects/store';
import {audioRoot, renderScenes} from '../src/media/narration';

async function main() {
  const projects = (await listProjects(null, 50)).items.filter(p => p.title.toLowerCase() === 'about ram vs rom');
  if (projects.length !== 1) throw new Error('Expected one About RAM vs ROM project.');
  const {video} = await workflowBundle(projects[0].id);
  if (!video) throw new Error('The project has no completed video.');
  const [version, voice, track] = await Promise.all([
    getPlanningVersion(video.versionId), getVoiceover(video.voiceoverId),
    getTrack(video.trackId, video.captionRevision),
  ]);
  const props = {title: version.plan.title, scenes: renderScenes(voice, track)};
  const temporary = await mkdtemp(join(tmpdir(), 'clipzen-memory-preview-'));
  try {
    const publicDir = join(temporary, 'public');
    await mkdir(publicDir, {recursive: true});
    for (const scene of props.scenes) {
      if (!scene.audio) continue;
      const destination = join(publicDir, scene.audio);
      await mkdir(dirname(destination), {recursive: true});
      await copyFile(join(audioRoot(), scene.audio), destination);
    }
    const serveUrl = await bundle({entryPoint: resolve('src/remotion/index.tsx'), publicDir,
      outDir: join(temporary, 'bundle'), enableCaching: false});
    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    const browserExecutable = process.env.REMOTION_BROWSER_EXECUTABLE || (existsSync(macChrome) ? macChrome : undefined);
    const composition = await selectComposition({serveUrl, id: 'Clipzen', inputProps: props, browserExecutable});
    const outputLocation = resolve('output/clipzen-ram-rom-visual-preview.mp4');
    if (existsSync(outputLocation)) throw new Error('Preview already exists. Move it before rendering again.');
    await mkdir(dirname(outputLocation), {recursive: true});
    let last = -10;
    await renderMedia({serveUrl, composition, inputProps: props, codec: 'h264', outputLocation,
      browserExecutable, scale: .5, concurrency: 2,
      onProgress: ({progress}) => {
        const percent = Math.floor(progress * 100);
        if (percent >= last + 10) {last = percent; console.log('Render ' + percent + '%');}
      }});
    console.log('Created ' + outputLocation);
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
}
main().catch(error => {console.error(error instanceof Error ? error.message : error); process.exitCode = 1;});
