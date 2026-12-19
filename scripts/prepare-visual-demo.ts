import {mkdir, writeFile} from 'node:fs/promises';
import {prepareVideo} from '../src/pipeline';
import {visualDemo} from '../src/visuals/demo';

await mkdir('output', {recursive: true});
await writeFile('output/clipzen-visual-demo-plan.json', JSON.stringify(visualDemo, null, 2));
const prepared = await prepareVideo({demo: true, topic: visualDemo.title, voice: 'test', plan: visualDemo});
await writeFile('output/clipzen-visual-demo-prepared.json', JSON.stringify(prepared, null, 2));
console.log('Prepared offline visual demo.');
