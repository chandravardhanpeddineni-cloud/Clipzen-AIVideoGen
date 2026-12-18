import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {renderFrames} from '@remotion/renderer';
import type {VideoConfig} from 'remotion';
import type {VideoProps} from './types';

// Encode each JPEG as it is rendered so a long video does not need a directory of frames.
export async function streamRender(options: {
  serveUrl: string; composition: VideoConfig; props: VideoProps;
  browserExecutable?: string; output: string; scale: number;
}) {
  const require = createRequire(import.meta.url);
  const platformPackage = `@remotion/compositor-${process.platform}-${process.arch}`;
  const binaryDir = dirname(require.resolve(`${platformPackage}/package.json`));
  const executable = join(binaryDir, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(options.composition.fps), '-c:v', 'mjpeg', '-i', 'pipe:0'];
  let offset = 0;
  const delays: number[] = [];
  for (const scene of options.props.scenes) {
    if (scene.audio) {
      args.push('-i', resolve('public', scene.audio));
      delays.push(Math.round(offset / options.composition.fps * 1000));
    }
    offset += scene.durationInFrames;
  }
  if (options.props.narrationAudio) {
    args.push('-i', resolve('public', options.props.narrationAudio), '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '128k');
  } else if (delays.length) {
    const filters = delays.map((delay, i) => `[${i + 1}:a]adelay=${delay}:all=1[a${i}]`);
    filters.push(`${delays.map((_, i) => `[a${i}]`).join('')}amix=inputs=${delays.length}:normalize=0[aout]`);
    args.push('-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
  } else args.push('-map', '0:v');
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-maxrate', '900k', '-bufsize', '1800k', '-threads', '2', '-pix_fmt', 'yuv420p', '-t', String(offset / options.composition.fps), options.output);
  const env = {...process.env};
  if (process.platform === 'darwin') env.DYLD_LIBRARY_PATH = binaryDir;
  const encoder = spawn(executable, args, {env, stdio: ['pipe', 'ignore', 'pipe']});
  let errorText = '';
  encoder.stderr.on('data', chunk => { errorText = (errorText + chunk.toString()).slice(-4000); });
  encoder.stdin.on('error', () => {});
  const finished = new Promise<void>((resolveDone, reject) => {
    encoder.on('error', reject);
    encoder.on('close', code => code === 0 ? resolveDone() : reject(new Error(errorText || `Encoder exited with ${code}.`)));
  });
  // Attach a handler immediately while Chromium is rendering.
  void finished.catch(() => {});
  let expected = 0;
  let lastPercent = -1;
  try {
    await renderFrames({serveUrl: options.serveUrl, composition: options.composition, inputProps: options.props,
      browserExecutable: options.browserExecutable, scale: options.scale, concurrency: 1,
      outputDir: null, imageFormat: 'jpeg', jpegQuality: 80,
      onStart: () => {},
      onFrameBuffer: (buffer, frame) => {
        if (frame !== expected) throw new Error('Frames arrived out of order.');
        expected++;
        if (!encoder.stdin.destroyed) encoder.stdin.write(buffer);
      },
      onFrameUpdate: (count) => {
        const percent = Math.floor(count / options.composition.durationInFrames * 100);
        if (percent >= lastPercent + 10) { lastPercent = percent; console.log(`Render ${percent}%`); }
      },
    });
    encoder.stdin.end();
    await finished;
  } catch (error) {
    encoder.kill();
    throw error;
  }
}
