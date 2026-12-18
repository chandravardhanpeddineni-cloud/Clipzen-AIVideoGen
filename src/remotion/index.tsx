import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {samplePlan} from '../sample';
import {Explainer} from './Explainer';
import type {VideoProps} from '../types';

const defaults: VideoProps = {
  title: samplePlan.title,
  scenes: samplePlan.scenes.map(scene => ({...scene, durationInFrames: 240, audio: '', captions: [{text: scene.narration, start: 0, end: 8}]})),
};

const Root: React.FC = () => (
  <Composition id="Clipzen" component={Explainer} width={1080} height={1920} fps={30}
    durationInFrames={1440} defaultProps={defaults}
    calculateMetadata={({props}) => ({durationInFrames: Math.max(1, props.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0))})} />
);
registerRoot(Root);
