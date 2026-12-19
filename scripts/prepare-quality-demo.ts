import {mkdir, writeFile} from 'node:fs/promises';
import {prepareVideo} from '../src/pipeline';
import {qualityDemoPlan} from '../src/visuals/quality-demo';

await mkdir('output', {recursive: true});
const prepared = await prepareVideo({
  demo: true,
  topic: qualityDemoPlan.title,
  voice: 'test',
  plan: qualityDemoPlan,
});
await writeFile('output/clipzen-visual-quality-v2-prepared.json', JSON.stringify(prepared, null, 2));
console.log('Prepared offline three-topic visual preview.');
