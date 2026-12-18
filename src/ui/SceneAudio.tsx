'use client';

import {useState} from 'react';
import type {TimedScene} from '../types';

export function SceneAudio({voiceId, index, scene}: {voiceId: string; index: number; scene: TimedScene}) {
  const [time, setTime] = useState(0);
  const caption = scene.captions.find(c => time >= c.start && time < c.end);
  return <div className="scene-audio">
    <audio controls preload="none" src={'/api/media/voices/' + voiceId + '/' + index}
      onTimeUpdate={event => setTime(event.currentTarget.currentTime)} onEnded={() => setTime(0)}>Audio preview unavailable.</audio>
    <p className="caption-preview" aria-live="off">{caption?.text ?? 'Play the narration to preview captions.'}</p>
  </div>;
}
