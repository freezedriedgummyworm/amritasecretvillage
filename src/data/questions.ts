import type { LaneDoc, McqAnswers, VillagerPreview } from '../types';

export interface McqOption {
  value: string;
  label: string;
  emoji: string;
}

export interface McqQuestion {
  key: keyof McqAnswers;
  title: string;
  subtitle: string;
  options: McqOption[];
}

export const GENRE_OPTIONS: McqOption[] = [
  { value: 'malayalam', label: 'Malayalam', emoji: '🌴' },
  { value: 'tamil', label: 'Tamil', emoji: '🎬' },
  { value: 'hindi', label: 'Hindi / Bollywood', emoji: '🎧' },
  { value: 'dhh', label: 'Desi Hip-Hop / Rap', emoji: '🎤' },
  { value: 'english-pop', label: 'English Pop', emoji: '✨' },
  { value: 'global-hiphop', label: 'Global Hip-Hop / R&B', emoji: '🔥' },
  { value: 'rock-alt', label: 'Rock / Metal / Alt', emoji: '🎸' },
  { value: 'kpop', label: 'K-Pop', emoji: '💜' },
  { value: 'anime-jpop', label: 'Anime / J-Pop', emoji: '⛩️' },
  { value: 'telugu', label: 'Telugu', emoji: '⚡' },
  { value: 'kannada', label: 'Kannada', emoji: '🌿' },
  { value: 'punjabi', label: 'Punjabi', emoji: '🥁' },
  { value: 'regional', label: 'Bengali / Marathi / Regional', emoji: '☕' },
  { value: 'indie-edm', label: 'Indie / Acoustic / EDM', emoji: '📼' },
];

function makeArtistOptions(names: string[], emoji: string): McqOption[] {
  return names.map((name) => ({
    value: name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    label: name,
    emoji,
  }));
}

export const ARTISTS_BY_GENRE: Record<string, McqOption[]> = {
  malayalam: makeArtistOptions(
    [
      'Sushin Shyam',
      'Vineeth Sreenivasan',
      'Job Kurian',
      'Vidyasagar',
      'Rex Vijayan',
      'Thaikkudam Bridge',
      'Dabzee',
      'Hanumankind',
      'Sithara',
      'Bijibal',
      'Shaan Rahman',
      'Gopi Sundar',
      'K.S. Chithra',
      'Yesudas',
    ],
    '🌴'
  ),
  tamil: makeArtistOptions(
    [
      'Anirudh',
      'AR Rahman',
      'Ilaiyaraaja',
      'Yuvan Shankar Raja',
      'Pradeep Kumar',
      'Harris Jayaraj',
      'Santhosh Narayanan',
      'Sid Sriram',
      'G.V. Prakash',
      'Sai Abhyankkar',
      'Sean Roldan',
      'Hiphop Tamizha',
    ],
    '🔊'
  ),
  hindi: makeArtistOptions(
    [
      'Arijit Singh',
      'Pritam',
      'Amit Trivedi',
      'Shreya Ghoshal',
      'KK',
      'Atif Aslam',
      'Vishal-Shekhar',
      'Sonu Nigam',
      'Mohit Chauhan',
      'Sunidhi Chauhan',
      'Shankar-Ehsaan-Loy',
      'Darshan Raval',
    ],
    '💫'
  ),
  dhh: makeArtistOptions(
    [
      'Seedhe Maut',
      'KR$NA',
      'Divine',
      'Raftaar',
      'Badshah',
      'Hanumankind',
      'Ikka',
      'MC Stan',
      'Yashraj',
      'Emiway',
      'Brodha V',
      'Prabh Deep',
    ],
    '🎤'
  ),
  'english-pop': makeArtistOptions(
    [
      'Taylor Swift',
      'The Weeknd',
      'Billie Eilish',
      'Lana Del Rey',
      'Dua Lipa',
      'Olivia Rodrigo',
      'Sabrina Carpenter',
      'Harry Styles',
      'Justin Bieber',
      'Bruno Mars',
      'Ariana Grande',
      'Ed Sheeran',
    ],
    '✨'
  ),
  'global-hiphop': makeArtistOptions(
    [
      'Kendrick Lamar',
      'Frank Ocean',
      'Travis Scott',
      'Drake',
      'SZA',
      'Kanye West',
      'Tyler the Creator',
      'Metro Boomin',
      'J. Cole',
      'Playboi Carti',
      'Doja Cat',
      'Daniel Caesar',
    ],
    '🔥'
  ),
  'rock-alt': makeArtistOptions(
    [
      'Arctic Monkeys',
      'Radiohead',
      'Linkin Park',
      'Coldplay',
      'Tame Impala',
      'Nirvana',
      'Queen',
      'Cigarettes After Sex',
      'The Neighbourhood',
      'Metallica',
      'Green Day',
      'The Strokes',
    ],
    '🎸'
  ),
  kpop: makeArtistOptions(
    [
      'BTS',
      'BLACKPINK',
      'Stray Kids',
      'NewJeans',
      'SEVENTEEN',
      'TWICE',
      'EXO',
      'ENHYPEN',
      'LE SSERAFIM',
      'aespa',
      'IU',
    ],
    '💜'
  ),
  'anime-jpop': makeArtistOptions(
    [
      'Kenshi Yonezu',
      'YOASOBI',
      'Ado',
      'LiSA',
      'Eve',
      'RADWIMPS',
      'Fujii Kaze',
      'Hiroyuki Sawano',
      'Creepy Nuts',
      'Official HIGE DANDism',
    ],
    '⛩️'
  ),
  telugu: makeArtistOptions(
    [
      'Devi Sri Prasad',
      'Thaman S',
      'MM Keeravani',
      'Sid Sriram',
      'Anurag Kulkarni',
      'Vivek Sagar',
      'Hesham Abdul Wahab',
      'Mickey J Meyer',
      'Mani Sharma',
    ],
    '⚡'
  ),
  kannada: makeArtistOptions(
    [
      'Raghu Dixit',
      'Charan Raj',
      'Arjun Janya',
      'Vasuki Vaibhav',
      'Sanjith Hegde',
      'Ricky Kej',
      'Ajaneesh Loknath',
    ],
    '🌿'
  ),
  punjabi: makeArtistOptions(
    [
      'Diljit Dosanjh',
      'Karan Aujla',
      'AP Dhillon',
      'Sidhu Moose Wala',
      'Shubh',
      'Talwiinder',
      'Guru Randhawa',
      'Amrinder Gill',
      'Satinder Sartaaj',
    ],
    '🥁'
  ),
  regional: makeArtistOptions(
    [
      'Anupam Roy',
      'Fossils',
      'Rupam Islam',
      'Ajay-Atul',
      'Avadhoot Gupte',
      'Sanju Rathod',
      'Shankar Mahadevan',
      'Zubeen Garg',
      'Coke Studio Artists',
    ],
    '☕'
  ),
  'indie-edm': makeArtistOptions(
    [
      'Prateek Kuhad',
      'Anuv Jain',
      'The Local Train',
      'When Chai Met Toast',
      'Lifafa',
      'Ritviz',
      'Peter Cat Recording Co.',
      'Fred again..',
      'Avicii',
      'Daft Punk',
      'Martin Garrix',
      'Nucleya',
    ],
    '📼'
  ),
};

export function getArtistOptionsForGenre(genre?: string): McqOption[] {
  if (genre && ARTISTS_BY_GENRE[genre]) {
    return ARTISTS_BY_GENRE[genre];
  }
  return ARTISTS_BY_GENRE.tamil;
}

export const MCQ_QUESTIONS: McqQuestion[] = [
  {
    key: 'language',
    title: 'Primary Music Language / Genre',
    subtitle: 'Which playlist never leaves your queue?',
    options: GENRE_OPTIONS,
  },
  {
    key: 'artist',
    title: 'Favourite Artist',
    subtitle: 'Hand-picked from your music vibe.',
    options: ARTISTS_BY_GENRE.tamil, // Dynamically swapped in McqScreen based on Q1
  },
  {
    key: 'fuel',
    title: 'Favourite Campus Fuel',
    subtitle: 'What powers your late nights?',
    options: [
      { value: 'maggi', label: '2 AM Maggi', emoji: '🍜' },
      { value: 'biryani', label: 'Biryani', emoji: '🍛' },
      { value: 'poha', label: 'Poha', emoji: '🍋' },
      { value: 'parotta', label: 'Parotta & Curry', emoji: '🫓' },
      { value: 'chai', label: 'Cutting Chai & Biscuits', emoji: '🍵' },
      { value: 'bread-omelette', label: 'Bread Omelette', emoji: '🍳' },
    ],
  },
  {
    key: 'wyr',
    title: 'Would You Rather…',
    subtitle: 'A random Friday night opens up.',
    options: [
      { value: 'hostel-walk', label: 'Late-night hostel walk', emoji: '🚶' },
      { value: 'bunk-8am', label: 'Bunk 8 AM class for sleep', emoji: '😴' },
      { value: 'grind-projects', label: 'Grind projects', emoji: '💻' },
      { value: 'acoustic-jam', label: 'Acoustic jam', emoji: '🎸' },
      { value: 'scroll-sleep', label: 'Scroll & sleep', emoji: '📱' },
    ],
  },
  {
    key: 'lifestyle',
    title: 'Campus Lifestyle',
    subtitle: 'How do you move through the village?',
    options: [
      { value: 'night-owl', label: 'Hosteler Night Owl', emoji: '🦉' },
      { value: 'day-scholar', label: 'Day Scholar', emoji: '🚲' },
      { value: 'quiet-lurker', label: 'Quiet Lurker', emoji: '🪟' },
      { value: 'chaos-enabler', label: 'Chaos Enabler', emoji: '🎉' },
    ],
  },
];

export const FUEL_LANE_NAMES: Record<string, string> = {
  maggi: '2 AM Maggi Lane',
  biryani: 'Biryani Purists Enclave',
  poha: 'Indie Music Corner',
  parotta: 'Midnight Coders Row',
  chai: 'Chai & Biscuit Lane',
  'bread-omelette': '8 AM Bunkers Alley',
};

export function createSeedLanes(): LaneDoc[] {
  const now = Date.now();
  return [
    {
      id: 'lane-maggi-1',
      name: '2 AM Maggi Lane',
      themeTag: 'Late-night hostel vibes',
      maxHouses: 18,
      houseCount: 6,
      vibeCounts: {
        language: { tamil: 2, malayalam: 2, dhh: 1, 'anime-jpop': 1 },
        artist: { anirudh: 2, 'sushin-shyam': 2, 'seedhe-maut': 1, yoasobi: 1 },
        fuel: { maggi: 6 },
        wyr: { 'hostel-walk': 3, 'acoustic-jam': 2, 'bunk-8am': 1 },
        lifestyle: { 'night-owl': 4, 'chaos-enabler': 2 },
      },
      residents: [
        { uid: 'seed-1', fruitId: 'strawberry', paletteId: 'crimson', displayName: 'Crimson Strawberry', sharedTags: ['2 AM Maggi', 'Anirudh', 'Night Owl'], houseIndex: 0, isPradhan: true, lawnItems: ['chai', 'vinyl'] },
        { uid: 'seed-2', fruitId: 'watermelon', paletteId: 'watermelon', displayName: 'Melon Red Watermelon', sharedTags: ['Hostel Walk', 'Tamil', '2 AM Maggi'], houseIndex: 1, isImposter: true, lawnItems: ['cactus'] },
        { uid: 'seed-3', fruitId: 'blueberry', paletteId: 'electric-blue', displayName: 'Electric Blue Blueberry', sharedTags: ['Sushin Shyam', 'Night Owl', 'Quiet'], houseIndex: 2, isSleeping: true, lawnItems: ['samosa'] },
        { uid: 'seed-4', fruitId: 'banana', paletteId: 'butter', displayName: 'Butter Banana', sharedTags: ['Acoustic Jam', '2 AM Maggi', 'Chaos'], houseIndex: 3, lawnItems: ['sticker'] },
        { uid: 'seed-11', fruitId: 'dragonfruit', paletteId: 'neon-pink', displayName: 'Neon Pink Dragonfruit', sharedTags: ['Seedhe Maut', '2 AM Maggi', 'Night Owl'], houseIndex: 4, lawnItems: ['note'] },
        { uid: 'seed-12', fruitId: 'lychee', paletteId: 'rose', displayName: 'Rose Lychee', sharedTags: ['YOASOBI', 'Hostel Walk', 'Night Owl'], houseIndex: 5, lawnItems: ['chai'] },
      ],
      createdAt: now - 86400000 * 7,
    },
    {
      id: 'lane-chai-1',
      name: 'Chai & Biscuit Lane',
      themeTag: 'Rainy evenings & indie',
      maxHouses: 18,
      houseCount: 4,
      vibeCounts: {
        language: { hindi: 2, regional: 1, 'indie-edm': 1 },
        artist: { 'arijit-singh': 1, 'prateek-kuhad': 1, 'anupam-roy': 1, pritamm: 1 },
        fuel: { chai: 4 },
        wyr: { 'acoustic-jam': 3, 'scroll-sleep': 1 },
        lifestyle: { 'quiet-lurker': 2, 'day-scholar': 2 },
      },
      residents: [
        { uid: 'seed-5', fruitId: 'peach', paletteId: 'peach-blush', displayName: 'Peach Blush Peach', sharedTags: ['Cutting Chai', 'Prateek Kuhad', 'Quiet Lurker'], houseIndex: 0, isPradhan: true, lawnItems: ['chai'] },
        { uid: 'seed-6', fruitId: 'kiwi', paletteId: 'emerald', displayName: 'Emerald Kiwi', sharedTags: ['Acoustic Jam', 'Cutting Chai', 'Arijit Singh'], houseIndex: 1, lawnItems: ['vinyl'] },
        { uid: 'seed-7', fruitId: 'orange', paletteId: 'sunset-orange', displayName: 'Sunset Orange Orange', sharedTags: ['Day Scholar', 'Cutting Chai', 'Anupam Roy'], houseIndex: 2, lawnItems: ['cactus'] },
        { uid: 'seed-13', fruitId: 'pear', paletteId: 'pear-glow', displayName: 'Pear Glow Pear', sharedTags: ['When Chai Met Toast', 'Quiet Lurker', 'Chai'], houseIndex: 3, isSleeping: true },
      ],
      createdAt: now - 86400000 * 6,
    },
    {
      id: 'lane-biryani-1',
      name: 'Biryani Purists Enclave',
      themeTag: 'High-energy hosteler crew',
      maxHouses: 18,
      houseCount: 4,
      vibeCounts: {
        language: { telugu: 2, punjabi: 1, tamil: 1 },
        artist: { 'diljit-dosanjh': 1, 'devi-sri-prasad': 2, anirudh: 1 },
        fuel: { biryani: 4 },
        wyr: { 'bunk-8am': 2, 'hostel-walk': 2 },
        lifestyle: { 'chaos-enabler': 3, 'night-owl': 1 },
      },
      residents: [
        { uid: 'seed-8', fruitId: 'pineapple', paletteId: 'sunflower', displayName: 'Sunflower Pineapple', sharedTags: ['Biryani', 'Diljit Dosanjh', 'Chaos Enabler'], houseIndex: 0, isPradhan: true, lawnItems: ['samosa'] },
        { uid: 'seed-9', fruitId: 'avocado', paletteId: 'matcha', displayName: 'Matcha Avocado', sharedTags: ['Biryani', 'Devi Sri Prasad', 'Bunk 8 AM'], houseIndex: 1, lawnItems: ['sticker'] },
        { uid: 'seed-10', fruitId: 'cherry', paletteId: 'ruby', displayName: 'Ruby Cherry', sharedTags: ['Biryani', 'Anirudh', 'Night Owl'], houseIndex: 2, isImposter: true },
        { uid: 'seed-14', fruitId: 'pomegranate', paletteId: 'garnet', displayName: 'Garnet Pomegranate', sharedTags: ['Biryani', 'Thaman S', 'Chaos Enabler'], houseIndex: 3, lawnItems: ['chai'] },
      ],
      createdAt: now - 86400000 * 5,
    },
    {
      id: 'lane-bunkers-1',
      name: '8 AM Bunkers Alley',
      themeTag: 'Sleep > attendance',
      maxHouses: 16,
      houseCount: 3,
      vibeCounts: {
        language: { 'english-pop': 1, 'global-hiphop': 1, kpop: 1 },
        artist: { 'taylor-swift': 1, 'frank-ocean': 1, newjeans: 1 },
        fuel: { 'bread-omelette': 3 },
        wyr: { 'bunk-8am': 3 },
        lifestyle: { 'night-owl': 2, 'quiet-lurker': 1 },
      },
      residents: [
        { uid: 'seed-15', fruitId: 'grapes', paletteId: 'violet', displayName: 'Violet Grapes', sharedTags: ['Bunk 8 AM', 'Taylor Swift', 'Night Owl'], houseIndex: 0, isPradhan: true },
        { uid: 'seed-16', fruitId: 'plum', paletteId: 'plum-dusk', displayName: 'Plum Dusk Plum', sharedTags: ['Frank Ocean', 'Bunk 8 AM', 'Quiet Lurker'], houseIndex: 1, isSleeping: true },
        { uid: 'seed-17', fruitId: 'guava', paletteId: 'pastel-mint', displayName: 'Pastel Mint Guava', sharedTags: ['NewJeans', 'Bread Omelette', 'Night Owl'], houseIndex: 2, lawnItems: ['vinyl'] },
      ],
      createdAt: now - 86400000 * 4,
    },
    {
      id: 'lane-coders-1',
      name: 'Midnight Coders Row',
      themeTag: 'Hackathons, lo-fi & builds',
      maxHouses: 16,
      houseCount: 3,
      vibeCounts: {
        language: { 'rock-alt': 2, 'indie-edm': 1 },
        artist: { radiohead: 1, 'daft-punk': 1, 'tame-impala': 1 },
        fuel: { parotta: 2, maggi: 1 },
        wyr: { 'grind-projects': 3 },
        lifestyle: { 'night-owl': 2, 'quiet-lurker': 1 },
      },
      residents: [
        { uid: 'seed-18', fruitId: 'passionfruit', paletteId: 'lavender', displayName: 'Lavender Passionfruit', sharedTags: ['Grind Projects', 'Daft Punk', 'Night Owl'], houseIndex: 0, isPradhan: true, lawnItems: ['chai'] },
        { uid: 'seed-19', fruitId: 'coconut', paletteId: 'cocoa', displayName: 'Cocoa Coconut', sharedTags: ['Radiohead', 'Grind Projects', 'Parotta'], houseIndex: 1, lawnItems: ['cactus'] },
        { uid: 'seed-20', fruitId: 'lemon', paletteId: 'citrus', displayName: 'Citrus Lemon', sharedTags: ['Tame Impala', 'Grind Projects', 'Night Owl'], houseIndex: 2 },
      ],
      createdAt: now - 86400000 * 3,
    },
    {
      id: 'lane-terrace-1',
      name: 'Hostel Terrace Street',
      themeTag: 'Guitar jams & 3 AM talks',
      maxHouses: 16,
      houseCount: 3,
      vibeCounts: {
        language: { kannada: 1, malayalam: 1, 'rock-alt': 1 },
        artist: { 'raghu-dixit': 1, 'job-kurian': 1, 'arctic-monkeys': 1 },
        fuel: { poha: 2, chai: 1 },
        wyr: { 'acoustic-jam': 3 },
        lifestyle: { 'chaos-enabler': 2, 'night-owl': 1 },
      },
      residents: [
        { uid: 'seed-21', fruitId: 'jackfruit', paletteId: 'chartreuse', displayName: 'Chartreuse Jackfruit', sharedTags: ['Raghu Dixit', 'Acoustic Jam', 'Hostel'], houseIndex: 0, isPradhan: true, lawnItems: ['vinyl'] },
        { uid: 'seed-22', fruitId: 'fig', paletteId: 'mulberry', displayName: 'Mulberry Fig', sharedTags: ['Job Kurian', 'Acoustic Jam', 'Poha'], houseIndex: 1, lawnItems: ['note'] },
        { uid: 'seed-23', fruitId: 'apple', paletteId: 'scarlet', displayName: 'Scarlet Apple', sharedTags: ['Arctic Monkeys', 'Acoustic Jam', 'Chaos'], houseIndex: 2 },
      ],
      createdAt: now - 86400000 * 2,
    },
    {
      id: 'lane-indie-1',
      name: 'Indie Music Corner',
      themeTag: 'Vinyls, coffee & soft sunsets',
      maxHouses: 16,
      houseCount: 2,
      vibeCounts: {
        language: { 'indie-edm': 2 },
        artist: { 'anuv-jain': 1, 'peter-cat-recording-co': 1 },
        fuel: { poha: 1, chai: 1 },
        wyr: { 'scroll-sleep': 1, 'acoustic-jam': 1 },
        lifestyle: { 'quiet-lurker': 2 },
      },
      residents: [
        { uid: 'seed-24', fruitId: 'papaya', paletteId: 'apricot', displayName: 'Apricot Papaya', sharedTags: ['Anuv Jain', 'Quiet Lurker', 'Indie'], houseIndex: 0, isPradhan: true, lawnItems: ['vinyl'] },
        { uid: 'seed-25', fruitId: 'mango', paletteId: 'turquoise', displayName: 'Turquoise Mango', sharedTags: ['Peter Cat Recording Co.', 'Quiet Lurker', 'Chai'], houseIndex: 1 },
      ],
      createdAt: now - 86400000,
    },
  ];
}

export function getOptionLabel(key: keyof McqAnswers, value: string, genre?: string): string {
  if (key === 'artist') {
    if (genre && ARTISTS_BY_GENRE[genre]) {
      const found = ARTISTS_BY_GENRE[genre].find((o) => o.value === value);
      if (found) return found.label;
    }
    for (const list of Object.values(ARTISTS_BY_GENRE)) {
      const found = list.find((o) => o.value === value);
      if (found) return found.label;
    }
    return value;
  }
  const q = MCQ_QUESTIONS.find((item) => item.key === key);
  return q?.options.find((o) => o.value === value)?.label ?? value;
}

export function scoreLaneMatch(lane: LaneDoc, answers: McqAnswers): number {
  let score = 0;
  score += (lane.vibeCounts.language[answers.language] ?? 0) * 3;
  score += (lane.vibeCounts.artist[answers.artist] ?? 0) * 2.5;
  score += (lane.vibeCounts.fuel[answers.fuel] ?? 0) * 3.5;
  score += (lane.vibeCounts.wyr[answers.wyr] ?? 0) * 2;
  score += (lane.vibeCounts.lifestyle[answers.lifestyle] ?? 0) * 2.5;
  return score;
}

export function buildSharedTags(answers: McqAnswers): string[] {
  return [
    getOptionLabel('fuel', answers.fuel),
    getOptionLabel('artist', answers.artist, answers.language),
    getOptionLabel('lifestyle', answers.lifestyle),
  ];
}

export function pickBestOrNewLane(
  lanes: LaneDoc[],
  answers: McqAnswers,
  user: VillagerPreview
): { lane: LaneDoc; isNew: boolean; updatedLanes: LaneDoc[] } {
  const openLanes = lanes.filter((l) => l.houseCount < l.maxHouses);
  let bestLane: LaneDoc | null = null;
  let bestScore = -1;

  for (const lane of openLanes) {
    const s = scoreLaneMatch(lane, answers);
    if (s > bestScore) {
      bestScore = s;
      bestLane = lane;
    }
  }

  if (!bestLane || bestScore < 2) {
    const baseName = FUEL_LANE_NAMES[answers.fuel] ?? 'Secret Garden Lane';
    const count = lanes.filter((l) => l.name.startsWith(baseName)).length;
    const laneName = count > 0 ? `${baseName} ${count + 1}` : baseName;
    const newLane: LaneDoc = {
      id: `lane-${answers.fuel}-${Date.now()}`,
      name: laneName,
      themeTag: `${getOptionLabel('language', answers.language)} • ${getOptionLabel('lifestyle', answers.lifestyle)}`,
      maxHouses: 18,
      houseCount: 1,
      vibeCounts: {
        language: { [answers.language]: 1 },
        artist: { [answers.artist]: 1 },
        fuel: { [answers.fuel]: 1 },
        wyr: { [answers.wyr]: 1 },
        lifestyle: { [answers.lifestyle]: 1 },
      },
      residents: [{ ...user, houseIndex: 0 }],
      createdAt: Date.now(),
    };
    return { lane: newLane, isNew: true, updatedLanes: [...lanes, newLane] };
  }

  // Assign the lowest open houseIndex
  const used = new Set(bestLane.residents.map((r) => r.houseIndex));
  let nextHouseIndex = 0;
  while (used.has(nextHouseIndex) && nextHouseIndex < bestLane.maxHouses) {
    nextHouseIndex += 1;
  }

  const updated: LaneDoc = {
    ...bestLane,
    houseCount: bestLane.houseCount + 1,
    vibeCounts: {
      language: { ...bestLane.vibeCounts.language, [answers.language]: (bestLane.vibeCounts.language[answers.language] ?? 0) + 1 },
      artist: { ...bestLane.vibeCounts.artist, [answers.artist]: (bestLane.vibeCounts.artist[answers.artist] ?? 0) + 1 },
      fuel: { ...bestLane.vibeCounts.fuel, [answers.fuel]: (bestLane.vibeCounts.fuel[answers.fuel] ?? 0) + 1 },
      wyr: { ...bestLane.vibeCounts.wyr, [answers.wyr]: (bestLane.vibeCounts.wyr[answers.wyr] ?? 0) + 1 },
      lifestyle: { ...bestLane.vibeCounts.lifestyle, [answers.lifestyle]: (bestLane.vibeCounts.lifestyle[answers.lifestyle] ?? 0) + 1 },
    },
    residents: [...bestLane.residents, { ...user, houseIndex: nextHouseIndex }],
  };

  return {
    lane: updated,
    isNew: false,
    updatedLanes: lanes.map((l) => (l.id === updated.id ? updated : l)),
  };
}
