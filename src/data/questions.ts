import type { LaneDoc, McqAnswers, McqAnswerValue, VillagerPreview } from '../types';

export function normalizeAnswer(val?: McqAnswerValue): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter((x) => typeof x === 'string' && x.length > 0);
  return val.length > 0 ? [val] : [];
}

export interface McqOption {
  value: string;
  label: string;
  emoji: string;
  aliases?: string[];
}

export interface McqQuestion {
  key: keyof McqAnswers;
  title: string;
  subtitle: string;
  searchable?: boolean;
  options: McqOption[];
}

function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function makeOptions(names: string[], emoji: string): McqOption[] {
  return names.map((label) => {
    const value = slugify(label);
    const aliases: string[] = [];
    if (value === 'rose') aliases.push('rosie', 'rose', 'rosé');
    return aliases.length > 0 ? { value, label, emoji, aliases } : { value, label, emoji };
  });
}

// Q1: 15 Primary Music Languages / Genres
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
  { value: 'folk', label: 'Gujarati / Rajasthani / Folk', emoji: '🪷' },
  { value: 'indie-edm', label: 'Indie / Acoustic / EDM', emoji: '📼' },
];

// Q2: Full Expanded Dynamic Artists (Rosé, Jennie, Lisa in BOTH English Pop & K-Pop; "rosie" alias on Rosé)
export const ARTISTS_BY_GENRE: Record<string, McqOption[]> = {
  malayalam: makeOptions(
    [
      'Sushin Shyam', 'Vineeth Sreenivasan', 'Job Kurian', 'Vidyasagar', 'Rex Vijayan',
      'Thaikkudam Bridge', 'Dabzee', 'Hanumankind', 'Sithara Krishnakumar', 'Bijibal',
      'Shaan Rahman', 'Gopi Sundar', 'K.S. Chithra', 'K.J. Yesudas', 'Jakes Bejoy',
      'Hesham Abdul Wahab', 'Deepak Dev', 'Avial', 'Agam', 'Haricharan', 'Karthik',
      'Fejo', 'Vedan', 'M.G. Sreekumar', 'Sujatha Mohan', 'Gowry Lekshmi',
    ],
    '🌴'
  ),
  tamil: makeOptions(
    [
      'Anirudh Ravichander', 'A.R. Rahman', 'Ilaiyaraaja', 'Yuvan Shankar Raja', 'Pradeep Kumar',
      'Harris Jayaraj', 'Santhosh Narayanan', 'Sid Sriram', 'G.V. Prakash Kumar', 'Sai Abhyankkar',
      'Sean Roldan', 'Hiphop Tamizha', 'Deva', 'Vijay Antony', 'D. Imman', 'Vivek-Mervin',
      'Leon James', 'Sam C.S.', 'Shankar Mahadevan', 'S.P. Balasubrahmanyam', 'Chinmayi',
      'Andrea Jeremiah', 'Paal Dabba', 'Arivu', 'OfRo', 'Kaber Vasuki',
    ],
    '🔊'
  ),
  hindi: makeOptions(
    [
      'Arijit Singh', 'Pritam', 'Amit Trivedi', 'Shreya Ghoshal', 'KK', 'Atif Aslam',
      'Vishal-Shekhar', 'Sonu Nigam', 'Mohit Chauhan', 'Sunidhi Chauhan', 'Shankar-Ehsaan-Loy',
      'Darshan Raval', 'A.R. Rahman', 'Jubin Nautiyal', 'Vishal Mishra', 'Sachet-Parampara',
      'Sachin-Jigar', 'Mithoon', 'Shaan', 'Udit Narayan', 'Kumar Sanu', 'Alka Yagnik',
      'Kavita Krishnamurthy', 'Kishore Kumar', 'Lata Mangeshkar', 'Mohammed Rafi',
      'Armaan Malik', 'Jasleen Royal', 'Shilpa Rao', 'Neeti Mohan',
    ],
    '💫'
  ),
  dhh: makeOptions(
    [
      'Seedhe Maut', 'KR$NA', 'Divine', 'Raftaar', 'Badshah', 'Hanumankind', 'Ikka',
      'MC Stan', 'Yashraj', 'Emiway Bantai', 'Brodha V', 'Prabh Deep', 'Karma',
      'Talha Anjum', 'Talhah Yunus', 'Rawal', 'Bharg', 'Dhanji', 'Panther', 'King',
      'Dino James', 'Sikander Kahlon', 'Raga', 'Gravity', 'Chaar Diwaari', 'Frappe Ash',
    ],
    '🎤'
  ),
  'english-pop': makeOptions(
    [
      'Taylor Swift', 'The Weeknd', 'Billie Eilish', 'Lana Del Rey', 'Dua Lipa',
      'Olivia Rodrigo', 'Sabrina Carpenter', 'Harry Styles', 'Justin Bieber', 'Bruno Mars',
      'Ariana Grande', 'Ed Sheeran', 'Gracie Abrams', 'Chappell Roan', 'Charli XCX',
      'Tate McRae', 'Miley Cyrus', 'Lady Gaga', 'Rihanna', 'Beyoncé', 'Katy Perry',
      'Shawn Mendes', 'Selena Gomez', 'Conan Gray', 'Troye Sivan', 'Charlie Puth',
      'Lauv', 'Lorde', 'Sia', 'Adele', 'Rosé', 'Jennie', 'Lisa',
    ],
    '✨'
  ),
  'global-hiphop': makeOptions(
    [
      'Kendrick Lamar', 'Frank Ocean', 'Travis Scott', 'Drake', 'SZA', 'Kanye West',
      'Tyler the Creator', 'Metro Boomin', 'J. Cole', 'Playboi Carti', 'Doja Cat',
      'Daniel Caesar', '21 Savage', 'Future', 'Lil Uzi Vert', 'Don Toliver', 'Brent Faiyaz',
      'Khalid', 'Steve Lacy', 'Childish Gambino', 'Kid Cudi', 'Eminem', '50 Cent',
      'Tupac', 'Biggie', 'Summer Walker', 'H.E.R.', 'Kali Uchis', 'Central Cee', 'Dave',
    ],
    '🔥'
  ),
  'rock-alt': makeOptions(
    [
      'Arctic Monkeys', 'Radiohead', 'Linkin Park', 'Coldplay', 'Tame Impala', 'Nirvana',
      'Queen', 'Cigarettes After Sex', 'The Neighbourhood', 'Metallica', 'Green Day',
      'The Strokes', 'Pink Floyd', 'Led Zeppelin', 'Foo Fighters', 'Red Hot Chili Peppers',
      'My Chemical Romance', 'Bring Me The Horizon', 'Sleep Token', 'Deftones', 'Slipknot',
      'System of a Down', 'Imagine Dragons', 'Twenty One Pilots', 'Muse', 'Blur', 'Oasis',
      'Mitski', 'Phoebe Bridgers', 'Clairo',
    ],
    '🎸'
  ),
  kpop: makeOptions(
    [
      'BTS', 'BLACKPINK', 'Stray Kids', 'NewJeans', 'SEVENTEEN', 'TWICE', 'EXO',
      'ENHYPEN', 'LE SSERAFIM', 'aespa', 'IU', 'TXT', 'ATEEZ', 'Red Velvet', 'ITZY',
      'NCT', 'IVE', 'ILLIT', 'BABYMONSTER', 'BIGBANG', 'Jung Kook', 'V', 'Jimin',
      'Lisa', 'Jennie', 'Rosé',
    ],
    '💜'
  ),
  'anime-jpop': makeOptions(
    [
      'Kenshi Yonezu', 'YOASOBI', 'Ado', 'LiSA', 'Eve', 'RADWIMPS', 'Fujii Kaze',
      'Hiroyuki Sawano', 'Creepy Nuts', 'Official HIGE DANDism', 'King Gnu', 'Aimer',
      'Yuuri', 'Vaundy', 'Tatsuya Kitani', 'Yoko Takahashi', 'Kana-Boon',
      'Mrs. GREEN APPLE', 'Yorushika', 'Babymetal',
    ],
    '⛩️'
  ),
  telugu: makeOptions(
    [
      'Devi Sri Prasad', 'Thaman S', 'M.M. Keeravani', 'Sid Sriram', 'Anurag Kulkarni',
      'Vivek Sagar', 'Hesham Abdul Wahab', 'Mickey J. Meyer', 'Mani Sharma', 'Anup Rubens',
      'S.P. Balasubrahmanyam', 'K.S. Chithra', 'Shreya Ghoshal', 'Ram Miriyala', 'Karthik',
      'Haricharan', 'Mangli', 'Kala Bhairava', 'Ilaiyaraaja', 'A.R. Rahman',
    ],
    '⚡'
  ),
  kannada: makeOptions(
    [
      'Raghu Dixit', 'Charan Raj', 'Arjun Janya', 'Vasuki Vaibhav', 'Sanjith Hegde',
      'Ricky Kej', 'B. Ajaneesh Loknath', 'Vijay Prakash', 'Sonu Nigam', 'Rajesh Krishnan',
      'Hamsalekha', 'Mano Murthy', 'V. Harikrishna', 'All OK', 'Chandan Shetty',
    ],
    '🌿'
  ),
  punjabi: makeOptions(
    [
      'Diljit Dosanjh', 'Karan Aujla', 'AP Dhillon', 'Sidhu Moose Wala', 'Shubh',
      'Talwiinder', 'Guru Randhawa', 'Amrinder Gill', 'Satinder Sartaaj', 'Gurdas Maan',
      'Garry Sandhu', 'Harrdy Sandhu', 'Jass Manak', 'Parmish Verma', 'Arjan Dhillon',
      'Prem Dhillon', 'Babbu Maan', 'B Praak', 'Jaani', 'Honey Singh', 'Mika Singh',
    ],
    '🥁'
  ),
  regional: makeOptions(
    [
      'Anupam Roy', 'Fossils', 'Rupam Islam', 'Nachiketa', 'Anjan Dutt', 'Kabir Suman',
      'Shreya Ghoshal', 'Arijit Singh', 'Iman Chakraborty', 'Ajay-Atul', 'Avadhoot Gupte',
      'Arya Ambekar', 'Sanju Rathod', 'Shankar Mahadevan', 'Swapnil Bandodkar',
      'Bela Shende', 'Zubeen Garg', 'Papon', 'Alif', 'Nooran Sisters',
    ],
    '☕'
  ),
  folk: makeOptions(
    [
      'Aditya Gadhvi', 'Jigardan Gadhavi', 'Kinjal Dave', 'Kirtidan Gadhvi', 'Geeta Rabari',
      'Sachin-Jigar', 'Mame Khan', 'Swaroop Khan', 'Kutle Khan', 'Raghu Dixit',
      'Swanand Kirkire', 'Rekha Bhardwaj', 'Kailash Kher', 'Rahat Fateh Ali Khan',
      'Nusrat Fateh Ali Khan',
    ],
    '🪷'
  ),
  'indie-edm': makeOptions(
    [
      'Prateek Kuhad', 'Anuv Jain', 'The Local Train', 'When Chai Met Toast', 'Lifafa',
      'Ritviz', 'Peter Cat Recording Co.', 'Bharat Chauhan', 'Abdul Hannan', 'Hasan Raheem',
      'Twin Strings', 'Taba Chake', 'Osho Jain', 'Parekh & Singh', 'Dream Note',
      'Yellow Diary', 'Fred again..', 'Avicii', 'Daft Punk', 'Martin Garrix', 'Nucleya',
      'KSHMR', 'Skrillex', 'Calvin Harris', 'David Guetta', 'Zedd', 'Marshmello',
      'Kygo', 'Flume', 'ODESZA',
    ],
    '📼'
  ),
};

// Deduplicated master artist list for "Browse All Artists" toggle
export const ALL_ARTISTS_DEDUPED: McqOption[] = (() => {
  const seen = new Set<string>();
  const out: McqOption[] = [];
  for (const list of Object.values(ARTISTS_BY_GENRE)) {
    for (const opt of list) {
      if (!seen.has(opt.value)) {
        seen.add(opt.value);
        out.push(opt);
      }
    }
  }
  return out;
})();

export function getArtistOptionsForGenre(genre?: McqAnswerValue, browseAll = false): McqOption[] {
  if (browseAll) return ALL_ARTISTS_DEDUPED;
  const genres = normalizeAnswer(genre);
  if (genres.length === 0) return ARTISTS_BY_GENRE.tamil;
  const seen = new Set<string>();
  const merged: McqOption[] = [];
  for (const g of genres) {
    for (const opt of ARTISTS_BY_GENRE[g] ?? []) {
      if (!seen.has(opt.value)) {
        seen.add(opt.value);
        merged.push(opt);
      }
    }
  }
  return merged.length > 0 ? merged : ARTISTS_BY_GENRE.tamil;
}

export function matchesOptionQuery(opt: McqOption, rawQuery: string): boolean {
  const q = rawQuery
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (!q) return true;
  const normLabel = opt.label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (normLabel.includes(q) || opt.value.includes(q)) return true;
  return Boolean(opt.aliases?.some((a) => a.toLowerCase().includes(q)));
}

// Complete 8-Question Onboarding Quiz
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
    subtitle: 'Pick your ultimate sound (or search / browse all).',
    searchable: true,
    options: ARTISTS_BY_GENRE.tamil,
  },
  {
    key: 'food',
    title: 'Favourite Food',
    subtitle: 'Your #1 comfort dish — search or scroll to pick.',
    searchable: true,
    options: makeOptions(
      [
        'Biryani (Hyderabadi)', 'Biryani (Thalassery / Ambur)', 'Masala Dosa',
        'Parotta & Salna / Curry', 'Kothu Parotta', 'Maggi (Classic / Masala / Cheese)',
        'Chole Bhature', 'Butter Chicken & Naan', 'Paneer Butter Masala & Naan',
        'Pani Puri / Golgappe', 'Shawarma', 'Momos (Steamed / Fried / Kurkure)',
        'Vada Pav', 'Pav Bhaji', 'Idli & Sambar', 'Appam & Stew',
        'Sadya / South Indian Meals', 'Puttu & Kadala', 'Kuzhi Paniyaram',
        'Rajma Chawal', 'Dal Makhani & Roti', 'Poha', 'Aloo Paratha & Curd',
        'Samosa & Jalebi', 'Fried Rice & Manchurian', 'Chicken 65 / Chilli Paneer',
        'Pizza', 'Burger & Fries', 'Pasta (White / Red / Pink)', 'Ramen / Noodles',
        'Bread Omelette', 'Bun Maska & Cutting Chai', 'Cold Coffee / Filter Coffee',
        'Gulab Jamun / Rasmalai', 'Chocolate Waffle / Brownie', 'Ice Cream / Falooda',
        'Litti Chokha', 'Dhokla / Fafda', 'Curd Rice & Pickle', 'Pongal & Vada',
        'Misal Pav', 'Kathi Roll', 'Egg Puff / Bakery Puffs',
      ],
      '🍽️'
    ),
  },
  {
    key: 'wyrAcademics',
    title: 'Would You Rather — Academics',
    subtitle: 'Pick your ultimate college cheat code.',
    options: makeOptions(
      [
        'Bunk every 8 AM class forever', 'Guaranteed 75% attendance with zero effort',
        'Pull 1 all-nighter and top the exam', 'Never have a group project again',
        'Open-book exams for life', 'Skip all assignments forever',
      ],
      '📚'
    ),
  },
  {
    key: 'weekend',
    title: 'Ideal Weekend Plan',
    subtitle: 'Saturday morning, zero deadlines. What’s the move?',
    options: makeOptions(
      [
        'Binge Anime / Series', 'Late-night Hostel Walk', 'Gaming Marathon',
        'Sleep 14 Hours', 'Cafe Hopping', 'Coding / Building Projects',
        'Jamming / Singing', 'Gym / Sports', 'Spontaneous Trip',
        'Reading / Sketching', 'Photography Walk', 'Club Event Prep',
      ],
      '🗓️'
    ),
  },
  {
    key: 'archetype',
    title: 'Campus Archetype',
    subtitle: 'How do your friends describe you?',
    options: makeOptions(
      [
        'Hosteler Night Owl', 'Day Scholar', 'Quiet Lurker', 'Chaos Enabler',
        'Last-Minute Studier', 'Fest / Club Hyperactive', 'Canteen Regular',
        'Gym Rat', 'Library Ghost', 'Meme Supplier', 'Sleep Specialist',
      ],
      '🎭'
    ),
  },
  {
    key: 'watchVibe',
    title: 'Favourite Watch Vibe',
    subtitle: 'What’s playing on your laptop at midnight?',
    options: makeOptions(
      [
        'Anime & Manga', 'Mollywood Thrillers', 'Kollywood Mass',
        'Bollywood Rom-Coms', 'Sci-Fi / Mind-Benders', 'K-Dramas',
        'Sitcoms', 'Horror', 'Documentaries', 'Stand-up Comedy',
        'Action / Superhero', 'Indie / Slice of Life',
      ],
      '🎬'
    ),
  },
  {
    key: 'lookingFor',
    title: 'What Are You Looking For Here?',
    subtitle: 'Last question — let’s find your twin!',
    options: makeOptions(
      [
        'Music twin', 'Study / Coding buddy', 'Anime / Movie squad',
        'Late-night food gang', 'Sports / Gym partner', 'Memes & campus gossip',
        'Doorstep drop buddy', 'Just vibing',
      ],
      '✨'
    ),
  },
];

export const FOOD_LANE_NAMES: Record<string, string> = {
  'maggi-classic-masala-cheese': '2 AM Maggi Lane',
  'biryani-hyderabadi': 'Biryani Purists Enclave',
  'biryani-thalassery-ambur': 'Biryani Purists Enclave',
  'bun-maska-cutting-chai': 'Chai & Biscuit Lane',
  poha: 'Indie Music Corner',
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
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 7,
    },
    {
      id: 'lane-chai-1',
      name: 'Chai & Biscuit Lane',
      themeTag: 'Rainy evenings & indie',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 6,
    },
    {
      id: 'lane-biryani-1',
      name: 'Biryani Purists Enclave',
      themeTag: 'High-energy hosteler crew',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 5,
    },
    {
      id: 'lane-bunkers-1',
      name: '8 AM Bunkers Alley',
      themeTag: 'Sleep > attendance',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 4,
    },
    {
      id: 'lane-coders-1',
      name: 'Midnight Coders Row',
      themeTag: 'Hackathons, lo-fi & builds',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 3,
    },
    {
      id: 'lane-terrace-1',
      name: 'Hostel Terrace Street',
      themeTag: 'Guitar jams & 3 AM talks',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000 * 2,
    },
    {
      id: 'lane-indie-1',
      name: 'Indie Music Corner',
      themeTag: 'Vinyls, coffee & soft sunsets',
      maxHouses: 18,
      houseCount: 0,
      vibeCounts: {},
      residents: [],
      createdAt: now - 86400000,
    },
  ];
}

export function getOptionLabel(key: keyof McqAnswers, value?: McqAnswerValue, genre?: McqAnswerValue): string {
  const vals = normalizeAnswer(value);
  if (vals.length === 0) return '';
  const first = vals[0];
  if (key === 'artist') {
    for (const g of normalizeAnswer(genre)) {
      const found = ARTISTS_BY_GENRE[g]?.find((o) => o.value === first);
      if (found) return found.label;
    }
    const any = ALL_ARTISTS_DEDUPED.find((o) => o.value === first);
    return any?.label ?? first;
  }
  const q = MCQ_QUESTIONS.find((item) => item.key === key);
  return q?.options.find((o) => o.value === first)?.label ?? first;
}

// Higher weight on Q1, Q2, Q3, Q9, Q10, Q11
const QUESTION_WEIGHTS: Partial<Record<keyof McqAnswers, number>> = {
  language: 3.5,
  artist: 3.5,
  food: 3.5,
  wyrAcademics: 2.0,
  wyrCampus: 2.0,
  wyrChaos: 2.0,
  weekend: 2.8,
  archetype: 3.0,
  watchVibe: 2.5,
};

/**
 * Weighted overlap / Jaccard similarity across multi-select answers against each lane's vibeCounts.
 * Higher score = more neighbours in this lane share the player's exact selected tastes.
 */
export function scoreLaneMatch(lane: LaneDoc, answers: McqAnswers): number {
  let score = 0;
  const foodVals = normalizeAnswer(answers.food).length > 0
    ? normalizeAnswer(answers.food)
    : normalizeAnswer(answers.fuel);

  for (const q of MCQ_QUESTIONS) {
    const vals = q.key === 'food' ? foodVals : normalizeAnswer(answers[q.key]);
    if (vals.length === 0) continue;
    const w = QUESTION_WEIGHTS[q.key] ?? 1.2;
    const bucket = lane.vibeCounts[q.key] ?? {};
    const totalInBucket = Object.values(bucket).reduce((a, b) => a + b, 0);
    if (totalInBucket === 0) continue;

    let overlap = 0;
    for (const v of vals) {
      overlap += bucket[v] ?? 0;
    }
    // Normalized overlap scaled by resident count so both match quality & cluster density count
    score += (overlap / Math.sqrt(vals.length)) * w;
  }
  return score;
}

export function buildSharedTags(answers: McqAnswers): string[] {
  const foodVals = normalizeAnswer(answers.food).length > 0
    ? normalizeAnswer(answers.food)
    : normalizeAnswer(answers.fuel);
  const tags = [
    getOptionLabel('artist', answers.artist, answers.language),
    getOptionLabel('food', foodVals),
    getOptionLabel('archetype', answers.archetype),
    getOptionLabel('watchVibe', answers.watchVibe),
    getOptionLabel('weekend', answers.weekend),
  ].filter(Boolean);
  return tags.slice(0, 5);
}

export function pickBestOrNewLane(
  lanes: LaneDoc[],
  answers: McqAnswers,
  user: VillagerPreview
): { lane: LaneDoc; isNew: boolean; updatedLanes: LaneDoc[] } {
  const blockCapacity = 46;
  const openLanes = lanes.filter((l) => l.houseCount < Math.max(blockCapacity, l.maxHouses));
  const scored = openLanes.map((lane) => ({
    lane,
    score: scoreLaneMatch(lane, answers),
  }));
  const bestScore = scored.reduce((m, item) => Math.max(m, item.score), 0);

  let bestLane: LaneDoc | null = null;
  if (scored.length > 0) {
    // Pick randomly among the top taste-matched lanes (or among all open lanes when no scores exist yet)
    const pool =
      bestScore > 0
        ? scored.filter((item) => item.score >= bestScore * 0.9).map((item) => item.lane)
        : openLanes;
    bestLane = pool[Math.floor(Math.random() * pool.length)] ?? null;
  }

  const foodVals = normalizeAnswer(answers.food).length > 0
    ? normalizeAnswer(answers.food)
    : normalizeAnswer(answers.fuel);
  const primaryFood = foodVals[0] ?? 'maggi-classic-masala-cheese';

  // If no open lane exists, create a new lane; otherwise place in the taste-matched lane
  if (!bestLane) {
    const baseName = FOOD_LANE_NAMES[primaryFood] ?? 'Delulu Indie Street';
    const count = lanes.filter((l) => l.name.startsWith(baseName)).length;
    const laneName = count > 0 ? `${baseName} ${count + 1}` : baseName;
    const vibeCounts: Record<string, Record<string, number>> = {};
    for (const q of MCQ_QUESTIONS) {
      const vals = q.key === 'food' ? foodVals : normalizeAnswer(answers[q.key]);
      if (vals.length > 0) {
        vibeCounts[q.key] = {};
        for (const v of vals) vibeCounts[q.key][v] = 1;
      }
    }
    const newLane: LaneDoc = {
      id: `lane-${Date.now().toString(36)}`,
      name: laneName,
      themeTag: `${getOptionLabel('language', answers.language)} • ${getOptionLabel('archetype', answers.archetype)}`,
      maxHouses: blockCapacity,
      houseCount: 1,
      vibeCounts,
      residents: [{ ...user, houseIndex: 0 }],
      createdAt: Date.now(),
    };
    return { lane: newLane, isNew: true, updatedLanes: [...lanes, newLane] };
  }

  const cap = Math.max(blockCapacity, bestLane.maxHouses);
  const used = new Set(bestLane.residents.map((r) => r.houseIndex));
  const freeIndices: number[] = [];
  for (let idx = 0; idx < cap; idx++) {
    if (!used.has(idx)) freeIndices.push(idx);
  }
  const nextHouseIndex =
    freeIndices.length > 0
      ? freeIndices[Math.floor(Math.random() * freeIndices.length)]
      : bestLane.residents.length;

  const nextCounts: Record<string, Record<string, number>> = { ...bestLane.vibeCounts };
  for (const q of MCQ_QUESTIONS) {
    const vals = q.key === 'food' ? foodVals : normalizeAnswer(answers[q.key]);
    if (vals.length === 0) continue;
    const bucket = { ...(nextCounts[q.key] ?? {}) };
    for (const v of vals) {
      bucket[v] = (bucket[v] ?? 0) + 1;
    }
    nextCounts[q.key] = bucket;
  }

  const updated: LaneDoc = {
    ...bestLane,
    houseCount: bestLane.houseCount + 1,
    vibeCounts: nextCounts,
    residents: [...bestLane.residents, { ...user, houseIndex: nextHouseIndex }],
  };

  return {
    lane: updated,
    isNew: false,
    updatedLanes: lanes.map((l) => (l.id === updated.id ? updated : l)),
  };
}
