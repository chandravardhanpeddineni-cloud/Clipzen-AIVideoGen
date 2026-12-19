'use client';

import {useEffect, useState} from 'react';
import type {Scene} from '../types';
import {legacyIllustration, parseIllustration, symbols, type ArtCue, type Illustration, type SymbolName} from '../visuals/spec';
import {StoryboardArt} from './StoryboardArt';

const actions: ArtCue['action'][] = ['reveal', 'connect', 'flow', 'highlight', 'move', 'transform'];

function startingArt(scene: Scene): Illustration {
  return parseIllustration(scene.illustration) ?? legacyIllustration(scene) ?? {
    objects: [{id: 'subject-1', symbol: 'document', label: scene.labels[0] || scene.title, x: 50, y: 45, size: 34}],
    cues: [{action: 'reveal', target: 'subject-1'}],
  };
}

export function VisualSceneEditor({scene, disabled, onSave}: {
  scene: Scene; disabled: boolean; onSave: (illustration: Illustration) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [art, setArt] = useState(() => startingArt(scene));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {setArt(startingArt(scene)); setOpen(false); setMessage('');}, [scene]);

  function updateObject(index: number, update: Partial<Illustration['objects'][number]>) {
    setArt(current => ({...current, objects: current.objects.map((object, i) => i === index ? {...object, ...update} : object)}));
  }
  function updateCue(index: number, update: Partial<ArtCue>) {
    setArt(current => ({...current, cues: current.cues.map((cue, i) => i === index ? {...cue, ...update} : cue)}));
  }
  function removeObject(index: number) {
    setArt(current => {
      const removed = current.objects[index];
      return {...current, objects: current.objects.filter((_, i) => i !== index),
        cues: current.cues.filter(cue => cue.target !== removed.id && cue.to !== removed.id)};
    });
  }
  function addObject() {
    const id = 'subject-' + Date.now().toString(36);
    setArt(current => ({...current,
      objects: [...current.objects, {id, symbol: 'sun', label: 'New subject', x: 50, y: 67, size: 22}],
      cues: [...current.cues, {action: 'reveal', target: id}],
    }));
  }
  function addCue() {
    const first = art.objects[0];
    if (first) setArt(current => ({...current, cues: [...current.cues, {action: 'reveal', target: first.id}]}));
  }
  async function save() {
    setSaving(true); setMessage('');
    try {
      await onSave(art);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this visual.');
    } finally {setSaving(false);}
  }
  const objectOptions = art.objects;

  return <div className="visual-editor">
    <button className="button secondary" type="button" disabled={disabled} aria-expanded={open}
      onClick={() => {setOpen(value => !value); setMessage('');}}>
      {open ? 'Close visual editor' : 'Edit visual'}
    </button>
    {open && <div className="visual-editor-panel">
      <p className="field-description">Adjust the subjects, placement and animation cues. Animation phrases should match the scene narration.</p>
      <div className="visual-editor-preview"><StoryboardArt scene={{...scene, illustration: art}}/></div>
      <div className="visual-editor-objects">
        {art.objects.map((object, index) => <section className="visual-editor-object" key={object.id}>
          <div className="visual-editor-heading"><strong>Subject {index + 1}</strong>
            {art.objects.length > 1 && <button className="sample-button" type="button" onClick={() => removeObject(index)}>Remove</button>}
          </div>
          <label>Subject<select value={object.symbol} onChange={event => {
            const symbol = event.target.value as SymbolName;
            updateObject(index, {symbol, ...(symbol === 'custom' ? {} : {shapes: undefined})});
          }}>
            {object.symbol === 'custom' && <option value="custom">custom illustration</option>}
            {symbols.filter(symbol => symbol !== 'custom').map(symbol => <option key={symbol} value={symbol}>{symbol}</option>)}
          </select></label>
          <label>Label<input required minLength={1} maxLength={30} value={object.label} onChange={event => updateObject(index, {label: event.target.value})}/></label>
          <label>Horizontal position · {object.x}%<input type="range" min="8" max="92" value={object.x}
            onChange={event => updateObject(index, {x: Number(event.target.value)})}/></label>
          <label>Vertical position · {object.y}%<input type="range" min="8" max="83" value={object.y}
            onChange={event => updateObject(index, {y: Number(event.target.value)})}/></label>
          <label>Size · {object.size}%<input type="range" min="12" max="46" value={object.size}
            onChange={event => updateObject(index, {size: Number(event.target.value)})}/></label>
        </section>)}
      </div>
      {art.objects.length < 7 && <button type="button" className="button secondary" onClick={addObject}>Add subject</button>}
      <h3>Animation cues</h3>
      <div className="visual-editor-cues">{art.cues.map((cue, index) => <section className="visual-editor-cue" key={index}>
        <label>Action<select value={cue.action} onChange={event => updateCue(index, {action: event.target.value as ArtCue['action']})}>
          {actions.map(action => <option key={action} value={action} disabled={objectOptions.length < 2 && ['connect', 'flow', 'transform'].includes(action)}>{action}</option>)}
        </select></label>
        <label>Subject<select value={cue.target} onChange={event => updateCue(index, {target: event.target.value})}>
          {objectOptions.map(object => <option value={object.id} key={object.id}>{object.label}</option>)}
        </select></label>
        {['connect', 'flow', 'transform'].includes(cue.action) && <label>Destination<select value={cue.to ?? ''} onChange={event => updateCue(index, {to: event.target.value})}>
          {objectOptions.filter(object => object.id !== cue.target).map(object => <option value={object.id} key={object.id}>{object.label}</option>)}
        </select></label>}
        {cue.action === 'move' && <div className="visual-editor-position">
          <label>Move to x · {cue.x ?? 50}%<input type="range" min="8" max="92" value={cue.x ?? 50} onChange={event => updateCue(index, {x: Number(event.target.value)})}/></label>
          <label>Move to y · {cue.y ?? 50}%<input type="range" min="8" max="83" value={cue.y ?? 50} onChange={event => updateCue(index, {y: Number(event.target.value)})}/></label>
        </div>}
        <label>Narration phrase<input maxLength={80} placeholder="Optional timing phrase" value={cue.at ?? ''}
          onChange={event => updateCue(index, {at: event.target.value || undefined})}/></label>
        <button className="sample-button" type="button" onClick={() => setArt(current => ({...current, cues: current.cues.filter((_, i) => i !== index)}))}>Remove cue</button>
      </section>)}</div>
      {art.cues.length < 16 && <button className="button secondary" type="button" onClick={addCue} disabled={!art.objects.length}>Add animation cue</button>}
      <p className="field-description">Saving creates a storyboard version. Generate narration again for that version before rendering.</p>
      {message && <p className="form-error" role="alert">{message}</p>}
      <div className="form-actions"><button className="button primary" type="button" disabled={disabled || saving || art.objects.length === 0}
        onClick={() => void save()}>{saving ? 'Saving visual…' : 'Save as new version'}</button></div>
    </div>}
  </div>;
}
