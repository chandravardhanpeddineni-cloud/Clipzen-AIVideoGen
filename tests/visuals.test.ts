import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseIllustration, legacyIllustration} from '../src/visuals/spec';
import {visualDemo} from '../src/visuals/demo';

test('all demo scenes have valid subject illustrations', () => {
  for (const scene of visualDemo.scenes) assert.ok(parseIllustration(scene.illustration), scene.title);
});
test('visual cues must refer to known objects and valid coordinates', () => {
  const art = visualDemo.scenes[0].illustration!;
  assert.equal(parseIllustration({...art, cues: [{action: 'flow', target: 'sun', to: 'missing'}]}), undefined);
  assert.equal(parseIllustration({...art, objects: [{...art.objects[0], x: 200}]}), undefined);
  assert.equal(parseIllustration({...art, cues: [{action: 'transform', target: 'sun', to: 'missing'}]}), undefined);
});
test('older scenes use recognizable subjects where possible', () => {
  const art = legacyIllustration({title: 'Water rises', narration: 'Water becomes clouds.', labels: ['Water', 'Clouds'], visual: 'flow'});
  assert.deepEqual(art?.objects.map(o => o.symbol), ['water', 'cloud']);
});
