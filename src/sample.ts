import type {Plan} from './types';

export const samplePlan: Plan = {
  title: 'How the Internet Works',
  scenes: [
    {title: 'A message travels', visual: 'flow', labels: ['Your device', 'Network', 'Server'], narration: 'When you open a website, your device sends a request across a network. Somewhere in the world, a server receives that request and sends the page back.'},
    {title: 'Finding the address', visual: 'steps', labels: ['Website name', 'DNS lookup', 'IP address'], narration: 'People remember website names, but computers communicate using numerical addresses. A system called D N S looks up the address that matches the name you typed.'},
    {title: 'Packets take the trip', visual: 'flow', labels: ['Request', 'Router', 'Destination'], narration: 'Information travels in small pieces called packets. Routers guide these packets toward their destination, sometimes sending different pieces along different paths.'},
    {title: 'The page comes home', visual: 'steps', labels: ['HTML', 'Images', 'Browser'], narration: 'The server sends back the information your browser needs. It may request more files, including images and styles, then assembles them into the page you see.'},
    {title: 'One network, many paths', visual: 'compare', labels: ['Local network', 'Global network'], narration: 'Your home network connects nearby devices. The wider internet connects networks across the globe, making it possible to reach services hosted far beyond your home.'},
    {title: 'The whole picture', visual: 'highlight', labels: ['Request', 'Travel', 'Response'], narration: 'So browsing is a conversation. Your device asks, networks carry the packets, and a server responds. This exchange happens again and again as you explore the web.'},
  ],
};
