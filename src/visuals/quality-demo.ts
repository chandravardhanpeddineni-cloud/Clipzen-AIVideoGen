import type {Plan} from '../types';

const bloodDrop = [
  {kind: 'ellipse' as const, x: 50, y: 50, rx: 34, ry: 34, color: 'terracotta' as const},
  {kind: 'line' as const, points: [[34, 50], [66, 50]] as [number, number][], color: 'paper' as const},
];

export const qualityDemoPlan: Plan = {
  title: 'Visual Quality V2 · Three Topics',
  scenes: [
    {title: 'Water Evaporates', role: 'explanation', visual: 'flow',
      labels: ['Sunlight', 'Lake', 'Water vapor'],
      narration: 'The sun warms water in lakes and oceans. Some surface water rises as vapor into the air.',
      illustration: {objects: [
        {id: 'sun', symbol: 'sun', label: 'Sunlight', x: 25, y: 25, size: 28},
        {id: 'lake', symbol: 'waterTank', label: 'Lake water', x: 27, y: 65, size: 34},
        {id: 'vapor', symbol: 'cloud', label: 'Water vapor', x: 72, y: 39, size: 32},
      ], cues: [
        {action: 'reveal', target: 'sun', at: 'sun warms'},
        {action: 'reveal', target: 'lake', at: 'water in lakes'},
        {action: 'flow', target: 'sun', to: 'lake', at: 'warms water'},
        {action: 'transform', target: 'lake', to: 'vapor', at: 'rises as vapor', duration: 1.8},
      ]}},
    {title: 'Rain Returns to Earth', role: 'explanation', visual: 'cycle',
      labels: ['Clouds cool', 'Rain falls', 'Water gathers'],
      narration: 'As moist air cools, vapor gathers into clouds. Water falls as rain and flows back into rivers and lakes.',
      illustration: {objects: [
        {id: 'cloud', symbol: 'cloud', label: 'Clouds', x: 50, y: 25, size: 36},
        {id: 'rain', symbol: 'rain', label: 'Rainfall', x: 73, y: 57, size: 31},
        {id: 'river', symbol: 'river', label: 'Rivers and lakes', x: 28, y: 68, size: 34},
      ], cues: [
        {action: 'reveal', target: 'cloud', at: 'gathers into clouds'},
        {action: 'flow', target: 'cloud', to: 'rain', at: 'falls as rain'},
        {action: 'flow', target: 'rain', to: 'river', at: 'flows back'},
        {action: 'highlight', target: 'river', at: 'rivers and lakes'},
      ]}},
    {title: 'A Heartbeat Sends Blood', role: 'explanation', visual: 'flow',
      labels: ['Heart', 'Blood flow', 'Body'],
      narration: 'The heart contracts and pushes oxygen rich blood through blood vessels to the rest of the body.',
      illustration: {objects: [
        {id: 'heart', symbol: 'heart', label: 'Heart', x: 24, y: 47, size: 33},
        {id: 'blood', symbol: 'custom', label: 'Blood flow', x: 53, y: 47, size: 17, shapes: bloodDrop},
        {id: 'body', symbol: 'person', label: 'Body', x: 79, y: 47, size: 31},
      ], cues: [
        {action: 'reveal', target: 'heart', at: 'heart contracts'},
        {action: 'highlight', target: 'heart', at: 'pushes'},
        {action: 'flow', target: 'heart', to: 'blood', at: 'pushes oxygen rich blood'},
        {action: 'flow', target: 'blood', to: 'body', at: 'to the rest of the body'},
      ]}},
    {title: 'Blood Picks Up Oxygen', role: 'explanation', visual: 'cycle',
      labels: ['Lungs', 'Heart', 'Body'],
      narration: 'Blood reaches the lungs, picks up oxygen, and returns to the heart. The next heartbeat sends it through the body again.',
      illustration: {objects: [
        {id: 'lungs', symbol: 'lungs', label: 'Lungs add oxygen', x: 23, y: 47, size: 33},
        {id: 'heart', symbol: 'heart', label: 'Heart pumps', x: 52, y: 47, size: 32},
        {id: 'body', symbol: 'person', label: 'Body uses oxygen', x: 80, y: 47, size: 30},
      ], cues: [
        {action: 'reveal', target: 'lungs', at: 'reaches the lungs'},
        {action: 'flow', target: 'lungs', to: 'heart', at: 'returns to the heart'},
        {action: 'flow', target: 'heart', to: 'body', at: 'through the body again'},
        {action: 'highlight', target: 'lungs', at: 'picks up oxygen'},
      ]}},
    {title: 'Light Frees Electrons', role: 'explanation', visual: 'flow',
      labels: ['Sunlight', 'Silicon cell', 'Moving charges'],
      narration: 'Sunlight enters a silicon cell and gives tiny particles called electrons enough energy to move.',
      illustration: {objects: [
        {id: 'sun', symbol: 'sun', label: 'Sunlight', x: 22, y: 44, size: 28},
        {id: 'cell', symbol: 'solarCell', label: 'Silicon cell', x: 56, y: 44, size: 37},
        {id: 'electron', symbol: 'atom', label: 'Moving electrons', x: 82, y: 44, size: 27},
      ], cues: [
        {action: 'reveal', target: 'sun', at: 'Sunlight enters'},
        {action: 'flow', target: 'sun', to: 'cell', at: 'enters a silicon cell'},
        {action: 'highlight', target: 'cell', at: 'gives tiny particles'},
        {action: 'move', target: 'electron', x: 82, y: 61, at: 'electrons enough energy to move'},
      ]}},
    {title: 'Current Powers a Home', role: 'explanation', visual: 'flow',
      labels: ['Solar panel', 'Inverter', 'Home'],
      narration: 'The panel sends direct current to an inverter. The inverter changes it into alternating current that powers a home.',
      illustration: {objects: [
        {id: 'panel', symbol: 'panel', label: 'Direct current', x: 18, y: 44, size: 30},
        {id: 'inverter', symbol: 'inverter', label: 'Inverter', x: 50, y: 44, size: 29},
        {id: 'home', symbol: 'house', label: 'Home power', x: 82, y: 44, size: 29},
      ], cues: [
        {action: 'reveal', target: 'panel', at: 'panel sends'},
        {action: 'flow', target: 'panel', to: 'inverter', at: 'direct current'},
        {action: 'highlight', target: 'inverter', at: 'changes it'},
        {action: 'flow', target: 'inverter', to: 'home', at: 'alternating current'},
        {action: 'highlight', target: 'home', at: 'powers a home'},
      ]}},
  ],
};
