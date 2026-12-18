import {config} from 'dotenv';
import {mkdir, writeFile} from 'node:fs/promises';
import {generatePlan} from '../src/pipeline';

config({path: '.env.local', quiet: true});
const plan = await generatePlan(process.argv[2] || 'How the Internet Works');
await mkdir('output', {recursive: true});
await writeFile('output/generated-plan.json', JSON.stringify(plan, null, 2));
console.log('Saved output/generated-plan.json');
