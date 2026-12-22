import type { DropItemId } from '../types';

export interface DropItemDef {
  id: DropItemId;
  name: string;
  desc: string;
}

export const DROP_ITEMS: DropItemDef[] = [
  { id: 'chai', name: 'Cutting Chai', desc: 'Hot tapri glass for late-night study' },
  { id: 'vinyl', name: 'Vinyl Record', desc: 'A mystery track from your playlist' },
  { id: 'sticker', name: 'Cursed Sticker', desc: 'Chaotic campus meme energy' },
  { id: 'cactus', name: 'Tiny Cactus', desc: 'Zero-maintenance desk buddy' },
  { id: 'samosa', name: 'Hot Samosa', desc: 'Straight from the evening canteen' },
  { id: 'note', name: '1-Line Note', desc: 'A wholesome anonymous doorstep note' },
];

export const WEEKLY_THEMES = [
  'Golden Lanterns',
  'Rainy Tapri',
  'Neon Fest',
  'Pastel Spring',
];

export const COLONY_LAWS = [
  'No 8 AM lectures shall be spoken of after 10 PM.',
  'Whoever makes Maggi must share one spoon with the lane.',
  'Mandatory Chai break whenever it rains on campus.',
  'All spoilers must be whispered behind a cactus.',
];

export const AUTO_LANE_NAMES = [
  '2 AM Maggi Lane',
  'Biryani Purists Enclave',
  'Indie Music Corner',
  'Tech & Gamer Alley',
  'Delulu Indie Street',
  'Chai & Biscuit Lane',
  '8 AM Bunkers Alley',
];
