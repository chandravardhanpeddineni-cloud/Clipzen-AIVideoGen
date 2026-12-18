import {config} from 'dotenv';
import {readFile, writeFile} from 'node:fs/promises';
import {prepareVideo} from '../src/pipeline';
import type {VideoProps} from '../src/types';

config({path: '.env.local', quiet: true});
const previous = JSON.parse(await readFile('output/liam-test-plan.json', 'utf8')) as VideoProps;
const opening = await prepareVideo({
  demo: false, topic: previous.title, voice: 'test',
  plan: {title: previous.title, scenes: [{
    title: previous.title,
    role: 'intro',
    visual: 'flow',
    labels: ['Browser', 'Request', 'Server'],
    narration: 'How does the internet load a website? Follow a request from browser to server and back.',
  }]},
});
await writeFile('output/field-notes-intro-plan.json', JSON.stringify({
  title: previous.title, scenes: [...opening.scenes, ...previous.scenes],
}, null, 2));
console.log('Saved the introduction and existing explanation scenes.');
