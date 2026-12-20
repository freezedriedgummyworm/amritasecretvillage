import type { FruitDef, PaletteDef } from '../types';

// 25 unique inline-SVG fruit shapes
export const FRUITS: FruitDef[] = [
  { id: 'mango', name: 'Mango', defaultPaletteId: 'golden', accent: '#4C9A42' },
  { id: 'strawberry', name: 'Strawberry', defaultPaletteId: 'crimson', accent: '#4FA34B' },
  { id: 'lychee', name: 'Lychee', defaultPaletteId: 'rose', accent: '#5D9B45' },
  { id: 'watermelon', name: 'Watermelon', defaultPaletteId: 'watermelon', accent: '#3F8E47' },
  { id: 'dragonfruit', name: 'Dragonfruit', defaultPaletteId: 'neon-pink', accent: '#5BB14E' },
  { id: 'avocado', name: 'Avocado', defaultPaletteId: 'matcha', accent: '#754629' },
  { id: 'pineapple', name: 'Pineapple', defaultPaletteId: 'sunflower', accent: '#4D9E49' },
  { id: 'blueberry', name: 'Blueberry', defaultPaletteId: 'electric-blue', accent: '#4B6B9B' },
  { id: 'kiwi', name: 'Kiwi', defaultPaletteId: 'emerald', accent: '#8A5D3B' },
  { id: 'peach', name: 'Peach', defaultPaletteId: 'peach-blush', accent: '#5EA24B' },
  { id: 'orange', name: 'Orange', defaultPaletteId: 'sunset-orange', accent: '#4D9E49' },
  { id: 'cherry', name: 'Cherry', defaultPaletteId: 'ruby', accent: '#5B9A45' },
  { id: 'guava', name: 'Guava', defaultPaletteId: 'pastel-mint', accent: '#4F8F48' },
  { id: 'apple', name: 'Apple', defaultPaletteId: 'scarlet', accent: '#5C9842' },
  { id: 'grapes', name: 'Grapes', defaultPaletteId: 'violet', accent: '#4E8E46' },
  { id: 'banana', name: 'Banana', defaultPaletteId: 'butter', accent: '#7C5A34' },
  { id: 'papaya', name: 'Papaya', defaultPaletteId: 'apricot', accent: '#5B9642' },
  { id: 'coconut', name: 'Coconut', defaultPaletteId: 'cocoa', accent: '#7A5438' },
  { id: 'pomegranate', name: 'Pomegranate', defaultPaletteId: 'garnet', accent: '#6B2F37' },
  { id: 'lemon', name: 'Lemon', defaultPaletteId: 'citrus', accent: '#54A04B' },
  { id: 'plum', name: 'Plum', defaultPaletteId: 'plum-dusk', accent: '#538E48' },
  { id: 'pear', name: 'Pear', defaultPaletteId: 'pear-glow', accent: '#5B9A44' },
  { id: 'passionfruit', name: 'Passionfruit', defaultPaletteId: 'lavender', accent: '#573D6E' },
  { id: 'jackfruit', name: 'Jackfruit', defaultPaletteId: 'chartreuse', accent: '#6D8C32' },
  { id: 'fig', name: 'Fig', defaultPaletteId: 'mulberry', accent: '#557E46' },
];

// 32 recolourable colour palettes (25 × 32 = 800 unique 1-of-1 combos)
export const PALETTES: PaletteDef[] = [
  { id: 'classic', name: 'Classic', fill: '#F7A93B', shade: '#DA7F1C', highlight: '#FFE3A3', stroke: '#4B2E1E' },
  { id: 'golden', name: 'Golden', fill: '#FFCA45', shade: '#E19917', highlight: '#FFF1B8', stroke: '#4B2E1E' },
  { id: 'pastel-mint', name: 'Pastel Mint', fill: '#8BE0B5', shade: '#5BB68A', highlight: '#D8F9E7', stroke: '#2F4D3F' },
  { id: 'neon-pink', name: 'Neon Pink', fill: '#FF5CB8', shade: '#D63290', highlight: '#FFC2E5', stroke: '#4D1F3A' },
  { id: 'electric-blue', name: 'Electric Blue', fill: '#4AA8FF', shade: '#2479CC', highlight: '#C2E3FF', stroke: '#1E3554' },
  { id: 'matcha', name: 'Matcha', fill: '#9BC46B', shade: '#6F9843', highlight: '#DDF0C5', stroke: '#344723' },
  { id: 'lavender', name: 'Lavender', fill: '#B695F5', shade: '#8B66D1', highlight: '#E5DAFF', stroke: '#382852' },
  { id: 'midnight', name: 'Midnight Black', fill: '#4A5168', shade: '#2E3347', highlight: '#858FA8', stroke: '#1A1D29' },
  { id: 'sunset-orange', name: 'Sunset Orange', fill: '#FF8A3D', shade: '#D95E19', highlight: '#FFD1B0', stroke: '#4F2914' },
  { id: 'crimson', name: 'Crimson', fill: '#EE4B5F', shade: '#C4293D', highlight: '#FFB8C1', stroke: '#4D1D24' },
  { id: 'turquoise', name: 'Turquoise', fill: '#40D1C9', shade: '#1FA39C', highlight: '#C2F5F2', stroke: '#1A4745' },
  { id: 'sunflower', name: 'Sunflower', fill: '#FFD84D', shade: '#DFAE1A', highlight: '#FFF5BF', stroke: '#524014' },
  { id: 'coral', name: 'Coral', fill: '#FF7D70', shade: '#DC5346', highlight: '#FFC9C4', stroke: '#4E2420' },
  { id: 'emerald', name: 'Emerald', fill: '#48C77C', shade: '#289B58', highlight: '#BCF2D2', stroke: '#1D4730' },
  { id: 'violet', name: 'Violet', fill: '#9B6EE8', shade: '#7244C4', highlight: '#DEC8FF', stroke: '#311E52' },
  { id: 'rose', name: 'Rose', fill: '#F77C9E', shade: '#CF5174', highlight: '#FFD1DE', stroke: '#4D2230' },
  { id: 'sky', name: 'Sky', fill: '#7EC8FF', shade: '#4D9EE0', highlight: '#D6EEFF', stroke: '#223B52' },
  { id: 'peach-blush', name: 'Peach Blush', fill: '#FFB29E', shade: '#DF8069', highlight: '#FFE3DB', stroke: '#54322A' },
  { id: 'butter', name: 'Butter', fill: '#FFE77A', shade: '#DFBC3B', highlight: '#FFF9D1', stroke: '#524518' },
  { id: 'ruby', name: 'Ruby', fill: '#E03E52', shade: '#B02335', highlight: '#FFB0BA', stroke: '#471920' },
  { id: 'scarlet', name: 'Scarlet', fill: '#F25549', shade: '#C63329', highlight: '#FFC2BC', stroke: '#4D201B' },
  { id: 'watermelon', name: 'Melon Red', fill: '#F45F74', shade: '#C9384D', highlight: '#FFC4CD', stroke: '#4A1E24' },
  { id: 'apricot', name: 'Apricot', fill: '#FFA45B', shade: '#D97831', highlight: '#FFE0C4', stroke: '#523018' },
  { id: 'cocoa', name: 'Cocoa', fill: '#A87454', shade: '#7C4F34', highlight: '#DEC1AE', stroke: '#3B2316' },
  { id: 'garnet', name: 'Garnet', fill: '#B83B5E', shade: '#8C2342', highlight: '#EBA6BA', stroke: '#3F1422' },
  { id: 'citrus', name: 'Citrus', fill: '#FCE252', shade: '#D6B724', highlight: '#FFF7C4', stroke: '#4F4414' },
  { id: 'plum-dusk', name: 'Plum Dusk', fill: '#9A5FA3', shade: '#723C7A', highlight: '#DFC2E3', stroke: '#361B3A' },
  { id: 'pear-glow', name: 'Pear Glow', fill: '#C2DE6D', shade: '#92B03E', highlight: '#EBF7C4', stroke: '#3A4718' },
  { id: 'chartreuse', name: 'Chartreuse', fill: '#B8D957', shade: '#8BA830', highlight: '#E6F5BA', stroke: '#364215' },
  { id: 'mulberry', name: 'Mulberry', fill: '#86588A', shade: '#603864', highlight: '#D5C1D7', stroke: '#2F1930' },
  { id: 'ice-mint', name: 'Ice Mint', fill: '#A6F0EA', shade: '#6DC7C0', highlight: '#E4FCFA', stroke: '#234B48' },
  { id: 'bubblegum', name: 'Bubblegum', fill: '#FF9AD5', shade: '#DB69AE', highlight: '#FFDAF0', stroke: '#522540' },
];

export const TOTAL_COMBOS = FRUITS.length * PALETTES.length;

export function getFruit(id: string): FruitDef {
  return FRUITS.find((f) => f.id === id) ?? FRUITS[0];
}

export function getPalette(id: string): PaletteDef {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[1];
}

export function makeComboId(fruitId: string, paletteId: string): string {
  return `${fruitId}_${paletteId}`;
}

export function formatComboLabel(fruitId: string, paletteId: string): string {
  const fruit = getFruit(fruitId);
  const palette = getPalette(paletteId);
  return `${palette.name} ${fruit.name}`;
}
