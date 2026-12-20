import type { LaneDoc, McqAnswers, VillagerPreview } from '../types';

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

export function getArtistOptionsForGenre(genre?: string, browseAll = false): McqOption[] {
  if (browseAll) return ALL_ARTISTS_DEDUPED;
  if (genre && ARTISTS_BY_GENRE[genre]) return ARTISTS_BY_GENRE[genre];
  return ARTISTS_BY_GENRE.tamil;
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

// Complete 20-Question Onboarding Quiz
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
    key: 'drink',
    title: 'Favourite Comfort Drink',
    subtitle: 'What’s always in your cup?',
    options: makeOptions(
      [
        'Filter Coffee', 'Masala Cutting Chai', 'Cold Coffee', 'Mango Lassi',
        'Rose Milk', 'Badam Milk', 'Tender Coconut Water', 'Fresh Lime Soda',
        'Iced Matcha', 'Boba Tea', 'Hot Chocolate', 'Buttermilk / Chaas',
        'Nimbu Pani', 'Black Coffee / Espresso', 'Energy Drink', 'Plain Water',
      ],
      '🥤'
    ),
  },
  {
    key: 'taste',
    title: 'Taste Profile',
    subtitle: 'What flavour hits hardest?',
    options: makeOptions(
      [
        'Extra Spicy', 'Sweet Tooth', 'Cheese & Savoury',
        'Tangy & Chatpata', 'Mild & Comforting', 'Depends on 2 AM mood',
      ],
      '🌶️'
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
    key: 'wyrCampus',
    title: 'Would You Rather — Campus Life',
    subtitle: 'One campus upgrade unlocked forever:',
    options: makeOptions(
      [
        'Single AC room forever', 'Free canteen food for a year',
        '10 Gbps campus Wi-Fi everywhere', 'Infinite food-delivery credits',
        'Instant teleport from hostel to class', 'Daily free laundry & room cleaning',
      ],
      '🏫'
    ),
  },
  {
    key: 'wyrChaos',
    title: 'Would You Rather — Chaos Edition',
    subtitle: 'Which chaos could you actually survive?',
    options: makeOptions(
      [
        'Accidentally reply-all to a faculty email', 'Sing your favourite song on stage',
        'Sit beside your crush with 1% battery', 'Get locked in the library overnight with friends',
        'Quit Instagram for a month', 'Swap playlists with the strictest professor',
      ],
      '🌪️'
    ),
  },
  {
    key: 'wyrSuperpower',
    title: 'Would You Rather — Superpower',
    subtitle: 'Pick one campus superpower:',
    options: makeOptions(
      [
        'Never need sleep again', 'Speak every Indian language fluently',
        'Know exam questions 10 mins early', 'Freeze time before deadlines',
        "Read your roommate's mind", 'Infinite Vibe Coins in the village',
      ],
      '⚡'
    ),
  },
  {
    key: 'wyrFood',
    title: 'Would You Rather — Food Edition',
    subtitle: 'Choose your food destiny:',
    options: makeOptions(
      [
        'Unlimited 2 AM Maggi forever', 'Free Biryani every Sunday',
        'Only eat home-cooked food', 'Never crave junk food again',
        'Free desserts after every meal', 'Only eat street food for a month',
      ],
      '🍜'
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
    key: 'inBag',
    title: "What's in Your Bag?",
    subtitle: 'Pick your #1 daily carry.',
    options: makeOptions(
      [
        'Laptop + Charger', 'Earphones / Headphones', 'One crumpled notebook',
        'Snacks & water bottle', 'Power bank', 'Sketchbook / Novel',
        'Sunscreen & lip balm', 'Umbrella', 'Keys & ID card', 'Just a pen & vibes',
      ],
      '🎒'
    ),
  },
  {
    key: 'socialBattery',
    title: 'Social Battery',
    subtitle: 'Honest check-in:',
    options: makeOptions(
      [
        '0% leave me alone', '25% only my inner circle', '50% depends on vibe',
        '75% down for anything', '100% adopt introverts', 'Chaos Mode 2 AM energy',
      ],
      '🔋'
    ),
  },
  {
    key: 'sleepSchedule',
    title: 'Sleep Schedule',
    subtitle: 'When do you actually close your eyes?',
    options: makeOptions(
      [
        'Early bird 10 PM', 'Normal human 12 AM', 'Night owl 2–3 AM',
        'Sunrise sleeper 5 AM', 'Random nap merchant', 'What is sleep?',
      ],
      '🌙'
    ),
  },
  {
    key: 'hobby',
    title: 'Main Hobby',
    subtitle: 'What do you lose track of time doing?',
    options: makeOptions(
      [
        'Coding / Tech', 'Gaming', 'Drawing / Design', 'Dance',
        'Singing / Instruments', 'Writing / Poetry', 'Sports / Fitness',
        'Photography / Reels', 'Reading', 'Crocheting / Crafts',
        'Cooking / Baking', 'Arguing about movies',
      ],
      '🎨'
    ),
  },
  {
    key: 'campusSpot',
    title: 'Favourite Campus Spot',
    subtitle: 'Where can people usually find you?',
    options: makeOptions(
      [
        'Canteen / Food Court', 'Library corner', 'Playground / Court',
        'Hostel terrace', 'Tree bench / Lawn', 'Common room',
        'Quiet classroom after hours', 'Gate / Bus stop', 'Club room', 'My own bed',
      ],
      '📍'
    ),
  },
  {
    key: 'textingStyle',
    title: 'Texting Style',
    subtitle: 'Be honest about your WhatsApp replies:',
    options: makeOptions(
      [
        'Instant replier', 'Replies in 3–5 business days', 'Voice-note essayist',
        'Pure memes & stickers', 'Short 1-word replies', 'Reads from notifications',
        'Double-text chaos', 'Paragraph writer',
      ],
      '💬'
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
      houseCount: 6,
      vibeCounts: {
        language: { tamil: 2, malayalam: 2, dhh: 1, 'anime-jpop': 1 },
        artist: { 'anirudh-ravichander': 2, 'sushin-shyam': 2, 'seedhe-maut': 1, yoasobi: 1 },
        food: { 'maggi-classic-masala-cheese': 6 },
        archetype: { 'hosteler-night-owl': 4, 'chaos-enabler': 2 },
        weekend: { 'late-night-hostel-walk': 3, 'binge-anime-series': 2, 'jamming-singing': 1 },
      },
      residents: [
        { uid: 'seed-1', fruitId: 'strawberry', paletteId: 'crimson', displayName: 'Crimson Strawberry', sharedTags: ['Maggi', 'Anirudh Ravichander', 'Hosteler Night Owl'], houseIndex: 0, isPradhan: true, lawnItems: ['chai', 'vinyl'] },
        { uid: 'seed-2', fruitId: 'watermelon', paletteId: 'watermelon', displayName: 'Melon Red Watermelon', sharedTags: ['Late-night Walk', 'Tamil', 'Maggi'], houseIndex: 1, isImposter: true, lawnItems: ['cactus'] },
        { uid: 'seed-3', fruitId: 'blueberry', paletteId: 'electric-blue', displayName: 'Electric Blue Blueberry', sharedTags: ['Sushin Shyam', 'Night Owl', 'Quiet Lurker'], houseIndex: 2, isSleeping: true, lawnItems: ['samosa'] },
        { uid: 'seed-4', fruitId: 'banana', paletteId: 'butter', displayName: 'Butter Banana', sharedTags: ['Jamming', 'Maggi', 'Chaos Enabler'], houseIndex: 3, lawnItems: ['sticker'] },
        { uid: 'seed-11', fruitId: 'dragonfruit', paletteId: 'neon-pink', displayName: 'Neon Pink Dragonfruit', sharedTags: ['Seedhe Maut', 'Maggi', 'Night Owl'], houseIndex: 4, lawnItems: ['note'] },
        { uid: 'seed-12', fruitId: 'lychee', paletteId: 'rose', displayName: 'Rose Lychee', sharedTags: ['YOASOBI', 'Anime & Manga', 'Night Owl'], houseIndex: 5, lawnItems: ['chai'] },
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
        artist: { 'arijit-singh': 1, 'prateek-kuhad': 1, 'anupam-roy': 1, pritam: 1 },
        food: { 'bun-maska-cutting-chai': 4 },
        archetype: { 'quiet-lurker': 2, 'day-scholar': 2 },
        weekend: { 'cafe-hopping': 2, 'reading-sketching': 2 },
      },
      residents: [
        { uid: 'seed-5', fruitId: 'peach', paletteId: 'peach-blush', displayName: 'Peach Blush Peach', sharedTags: ['Cutting Chai', 'Prateek Kuhad', 'Quiet Lurker'], houseIndex: 0, isPradhan: true, lawnItems: ['chai'] },
        { uid: 'seed-6', fruitId: 'kiwi', paletteId: 'emerald', displayName: 'Emerald Kiwi', sharedTags: ['Cafe Hopping', 'Cutting Chai', 'Arijit Singh'], houseIndex: 1, lawnItems: ['vinyl'] },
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
        artist: { 'diljit-dosanjh': 1, 'devi-sri-prasad': 2, 'anirudh-ravichander': 1 },
        food: { 'biryani-hyderabadi': 3, 'biryani-thalassery-ambur': 1 },
        archetype: { 'chaos-enabler': 3, 'hosteler-night-owl': 1 },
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
      maxHouses: 18,
      houseCount: 3,
      vibeCounts: {
        language: { 'english-pop': 1, 'global-hiphop': 1, kpop: 1 },
        artist: { 'taylor-swift': 1, 'frank-ocean': 1, newjeans: 1 },
        food: { 'bread-omelette': 3 },
        archetype: { 'sleep-specialist': 2, 'quiet-lurker': 1 },
      },
      residents: [
        { uid: 'seed-15', fruitId: 'grapes', paletteId: 'violet', displayName: 'Violet Grapes', sharedTags: ['Sleep 14 Hours', 'Taylor Swift', 'Night Owl'], houseIndex: 0, isPradhan: true },
        { uid: 'seed-16', fruitId: 'plum', paletteId: 'plum-dusk', displayName: 'Plum Dusk Plum', sharedTags: ['Frank Ocean', 'Sleep Specialist', 'Quiet Lurker'], houseIndex: 1, isSleeping: true },
        { uid: 'seed-17', fruitId: 'guava', paletteId: 'pastel-mint', displayName: 'Pastel Mint Guava', sharedTags: ['NewJeans', 'Bread Omelette', 'K-Pop'], houseIndex: 2, lawnItems: ['vinyl'] },
      ],
      createdAt: now - 86400000 * 4,
    },
    {
      id: 'lane-coders-1',
      name: 'Midnight Coders Row',
      themeTag: 'Hackathons, lo-fi & builds',
      maxHouses: 18,
      houseCount: 3,
      vibeCounts: {
        language: { 'rock-alt': 2, 'indie-edm': 1 },
        artist: { radiohead: 1, 'daft-punk': 1, 'tame-impala': 1 },
        weekend: { 'coding-building-projects': 3 },
        hobby: { 'coding-tech': 3 },
      },
      residents: [
        { uid: 'seed-18', fruitId: 'passionfruit', paletteId: 'lavender', displayName: 'Lavender Passionfruit', sharedTags: ['Coding / Tech', 'Daft Punk', 'Night Owl'], houseIndex: 0, isPradhan: true, lawnItems: ['chai'] },
        { uid: 'seed-19', fruitId: 'coconut', paletteId: 'cocoa', displayName: 'Cocoa Coconut', sharedTags: ['Radiohead', 'Coding / Tech', 'Parotta'], houseIndex: 1, lawnItems: ['cactus'] },
        { uid: 'seed-20', fruitId: 'lemon', paletteId: 'citrus', displayName: 'Citrus Lemon', sharedTags: ['Tame Impala', 'Coding / Tech', 'Night Owl'], houseIndex: 2 },
      ],
      createdAt: now - 86400000 * 3,
    },
    {
      id: 'lane-terrace-1',
      name: 'Hostel Terrace Street',
      themeTag: 'Guitar jams & 3 AM talks',
      maxHouses: 18,
      houseCount: 3,
      vibeCounts: {
        language: { kannada: 1, malayalam: 1, 'rock-alt': 1 },
        artist: { 'raghu-dixit': 1, 'job-kurian': 1, 'arctic-monkeys': 1 },
        weekend: { 'jamming-singing': 3 },
      },
      residents: [
        { uid: 'seed-21', fruitId: 'jackfruit', paletteId: 'chartreuse', displayName: 'Chartreuse Jackfruit', sharedTags: ['Raghu Dixit', 'Jamming', 'Hostel Terrace'], houseIndex: 0, isPradhan: true, lawnItems: ['vinyl'] },
        { uid: 'seed-22', fruitId: 'fig', paletteId: 'mulberry', displayName: 'Mulberry Fig', sharedTags: ['Job Kurian', 'Jamming', 'Poha'], houseIndex: 1, lawnItems: ['note'] },
        { uid: 'seed-23', fruitId: 'apple', paletteId: 'scarlet', displayName: 'Scarlet Apple', sharedTags: ['Arctic Monkeys', 'Jamming', 'Chaos'], houseIndex: 2 },
      ],
      createdAt: now - 86400000 * 2,
    },
    {
      id: 'lane-indie-1',
      name: 'Indie Music Corner',
      themeTag: 'Vinyls, coffee & soft sunsets',
      maxHouses: 18,
      houseCount: 2,
      vibeCounts: {
        language: { 'indie-edm': 2 },
        artist: { 'anuv-jain': 1, 'peter-cat-recording-co': 1 },
        archetype: { 'quiet-lurker': 2 },
      },
      residents: [
        { uid: 'seed-24', fruitId: 'papaya', paletteId: 'apricot', displayName: 'Apricot Papaya', sharedTags: ['Anuv Jain', 'Quiet Lurker', 'Indie'], houseIndex: 0, isPradhan: true, lawnItems: ['vinyl'] },
        { uid: 'seed-25', fruitId: 'mango', paletteId: 'turquoise', displayName: 'Turquoise Mango', sharedTags: ['Peter Cat Recording Co.', 'Quiet Lurker', 'Chai'], houseIndex: 1 },
      ],
      createdAt: now - 86400000,
    },
  ];
}

export function getOptionLabel(key: keyof McqAnswers, value?: string, genre?: string): string {
  if (!value) return '';
  if (key === 'artist') {
    if (genre && ARTISTS_BY_GENRE[genre]) {
      const found = ARTISTS_BY_GENRE[genre].find((o) => o.value === value);
      if (found) return found.label;
    }
    const any = ALL_ARTISTS_DEDUPED.find((o) => o.value === value);
    return any?.label ?? value;
  }
  const q = MCQ_QUESTIONS.find((item) => item.key === key);
  return q?.options.find((o) => o.value === value)?.label ?? value;
}

// Higher weight on Q1, Q2, Q3, Q6-Q10, Q11, Q12, Q13
const QUESTION_WEIGHTS: Partial<Record<keyof McqAnswers, number>> = {
  language: 3.5,
  artist: 3.5,
  food: 3.5,
  wyrAcademics: 2.0,
  wyrCampus: 2.0,
  wyrChaos: 2.0,
  wyrSuperpower: 2.0,
  wyrFood: 2.5,
  weekend: 2.8,
  archetype: 3.0,
  watchVibe: 2.5,
};

export function scoreLaneMatch(lane: LaneDoc, answers: McqAnswers): number {
  let score = 0;
  const foodVal = answers.food || answers.fuel || '';
  for (const q of MCQ_QUESTIONS) {
    const val = q.key === 'food' ? foodVal : answers[q.key];
    if (!val) continue;
    const w = QUESTION_WEIGHTS[q.key] ?? 1.2;
    const count = lane.vibeCounts[q.key]?.[val] ?? 0;
    score += count * w;
  }
  return score;
}

export function buildSharedTags(answers: McqAnswers): string[] {
  const foodVal = answers.food || answers.fuel;
  const tags = [
    getOptionLabel('artist', answers.artist, answers.language),
    getOptionLabel('food', foodVal),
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
  const openLanes = lanes.filter((l) => l.houseCount < Math.max(16, l.maxHouses));
  let bestLane: LaneDoc | null = null;
  let bestScore = -1;

  for (const lane of openLanes) {
    const s = scoreLaneMatch(lane, answers);
    if (s > bestScore) {
      bestScore = s;
      bestLane = lane;
    }
  }

  const foodVal = answers.food || answers.fuel || 'maggi-classic-masala-cheese';

  if (!bestLane || bestScore < 2) {
    const baseName = FOOD_LANE_NAMES[foodVal] ?? 'Delulu Indie Street';
    const count = lanes.filter((l) => l.name.startsWith(baseName)).length;
    const laneName = count > 0 ? `${baseName} ${count + 1}` : baseName;
    const vibeCounts: Record<string, Record<string, number>> = {};
    for (const q of MCQ_QUESTIONS) {
      const val = q.key === 'food' ? foodVal : answers[q.key];
      if (val) vibeCounts[q.key] = { [val]: 1 };
    }
    const newLane: LaneDoc = {
      id: `lane-${Date.now().toString(36)}`,
      name: laneName,
      themeTag: `${getOptionLabel('language', answers.language)} • ${getOptionLabel('archetype', answers.archetype)}`,
      maxHouses: 18,
      houseCount: 1,
      vibeCounts,
      residents: [{ ...user, houseIndex: 0 }],
      createdAt: Date.now(),
    };
    return { lane: newLane, isNew: true, updatedLanes: [...lanes, newLane] };
  }

  const used = new Set(bestLane.residents.map((r) => r.houseIndex));
  let nextHouseIndex = 0;
  while (used.has(nextHouseIndex) && nextHouseIndex < Math.max(18, bestLane.maxHouses)) {
    nextHouseIndex += 1;
  }

  const nextCounts: Record<string, Record<string, number>> = { ...bestLane.vibeCounts };
  for (const q of MCQ_QUESTIONS) {
    const val = q.key === 'food' ? foodVal : answers[q.key];
    if (!val) continue;
    const bucket = { ...(nextCounts[q.key] ?? {}) };
    bucket[val] = (bucket[val] ?? 0) + 1;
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
