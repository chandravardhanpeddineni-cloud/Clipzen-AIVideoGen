import type {Plan} from '../types';

export const visualDemo: Plan = {title: 'How Solar Panels Make Electricity', scenes: [
  {title: 'Sunlight to Electricity', role: 'intro', visual: 'flow', labels: ['Sunlight', 'Solar panel'],
    narration: 'How do solar panels turn sunlight into electricity? Follow the light as it reaches a panel.',
    illustration: {objects: [
      {id: 'sun', symbol: 'sun', label: 'Sunlight', x: 24, y: 22, size: 30},
      {id: 'panel', symbol: 'panel', label: 'Solar panel', x: 69, y: 60, size: 42},
    ], cues: [{action: 'reveal', target: 'sun', at: 'sunlight'}, {action: 'reveal', target: 'panel', at: 'a panel'},
      {action: 'flow', target: 'sun', to: 'panel', at: 'reaches'}]}},
  {title: 'Inside a Solar Cell', role: 'explanation', visual: 'steps', labels: ['Silicon cell', 'Electrons'],
    narration: 'Light gives energy to electrons in the silicon. The cell guides their movement into an electric current.',
    illustration: {objects: [
      {id: 'cell', symbol: 'solarCell', label: 'Silicon layers', x: 29, y: 43, size: 40},
      {id: 'electron', symbol: 'custom', label: 'Electron', x: 59, y: 43, size: 14,
        shapes: [{kind: 'ellipse', x: 50, y: 50, rx: 34, ry: 34, color: 'ochre'}, {kind: 'line', points: [[34, 50], [66, 50]], color: 'forest'}]},
    ], cues: [{action: 'highlight', target: 'cell', at: 'silicon'}, {action: 'move', target: 'electron', x: 83, y: 43, at: 'electric current'}]}},
  {title: 'Changing the Current', role: 'explanation', visual: 'flow', labels: ['Panel', 'Inverter', 'Home'],
    narration: 'The panel produces direct current. An inverter changes it to alternating current that appliances can use.',
    illustration: {objects: [
      {id: 'panel', symbol: 'panel', label: 'DC power', x: 17, y: 40, size: 28},
      {id: 'inverter', symbol: 'inverter', label: 'Inverter', x: 50, y: 40, size: 29},
      {id: 'home', symbol: 'house', label: 'AC power', x: 83, y: 40, size: 27},
    ], cues: [{action: 'flow', target: 'panel', to: 'inverter', at: 'direct current', duration: 2},
      {action: 'highlight', target: 'inverter', at: 'inverter changes'},
      {action: 'flow', target: 'inverter', to: 'home', at: 'alternating current', duration: 2}]}},
  {title: 'Power at Home', role: 'recap', visual: 'highlight', labels: ['Home', 'Appliance'],
    narration: 'Sunlight becomes usable electricity, powering lights and other appliances in the home.',
    illustration: {objects: [
      {id: 'home', symbol: 'house', label: 'Home', x: 29, y: 43, size: 42},
      {id: 'light', symbol: 'bulb', label: 'Light', x: 75, y: 43, size: 28},
    ], cues: [{action: 'flow', target: 'home', to: 'light', at: 'powering lights'},
      {action: 'highlight', target: 'light', at: 'lights'}]}},
]};
