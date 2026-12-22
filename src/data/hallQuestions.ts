export interface HallQuestionDef {
  id: string;
  prompt: string;
  options: string[];
}

const GENERAL_HALL_QUESTIONS: HallQuestionDef[] = [
  {
    id: 'campus-vibe-1',
    prompt: 'Best time to hang out at this hall?',
    options: ['Evening after classes', 'Late night 11 PM+', 'Weekend afternoon'],
  },
  {
    id: 'campus-vibe-2',
    prompt: 'What brings you to this hall today?',
    options: ['Finding my twin', 'Dropping recs & vibes', 'Just lurking peacefully'],
  },
  {
    id: 'campus-vibe-3',
    prompt: 'Preferred hall meetup energy?',
    options: ['Quiet acoustic / chill', 'Chaotic group banter', 'Debate & hot takes'],
  },
];

const HALL_QUESTION_POOLS: Record<string, HallQuestionDef[]> = {
  'anime-hall': [
    {
      id: 'anime-1',
      prompt: 'Who survives a campus exam hall best?',
      options: ['Gojo Satoru', 'L (Death Note)', 'Senku Ishigami'],
    },
    {
      id: 'anime-2',
      prompt: 'Superior late-night anime format?',
      options: ['12-episode tight banger', '200+ episode shonen marathon', 'Ghibli comfort rewatch'],
    },
    {
      id: 'anime-3',
      prompt: 'Sub vs Dub while eating Maggi?',
      options: ['Sub always', 'Dub so I can eat', 'Depends on the show'],
    },
  ],
  'dance-hall': [
    {
      id: 'dance-1',
      prompt: 'Go-to cypher warm-up track style?',
      options: ['Kollywood mass beat', 'Hip-hop / Afro groove', 'Bollywood hook step'],
    },
    {
      id: 'dance-2',
      prompt: 'Best campus spot for an impromptu reel?',
      options: ['Amphitheatre steps', 'Hostel corridor', 'Empty classroom'],
    },
    {
      id: 'dance-3',
      prompt: 'Pre-performance ritual?',
      options: ['Full-volume hype playlist', 'Quiet stretch & focus', 'Last-minute 8-count drill'],
    },
  ],
  'tamil-hall': [
    {
      id: 'tamil-1',
      prompt: 'Ultimate 2 AM hostel speaker banger?',
      options: ['Anirudh mass track', 'ARR nostalgic classic', 'Yuvan late-night melody'],
    },
    {
      id: 'tamil-2',
      prompt: 'Rainy campus evening soundtrack?',
      options: ['Ilaiyaraaja', 'Harris Jayaraj', 'Santhosh Narayanan'],
    },
  ],
  'malayalam-hall': [
    {
      id: 'maly-1',
      prompt: 'Chaya + rain combo in the hostel?',
      options: ['Sushin Shyam', 'Vidyasagar 2000s', 'Rex Vijayan / Thaikkudam'],
    },
    {
      id: 'maly-2',
      prompt: 'Weekend rewatch pick?',
      options: ['Kumbalangi Nights', 'Premam', 'Aavesham'],
    },
  ],
  'hindi-hall': [
    {
      id: 'hindi-1',
      prompt: '2000s Bollywood road-trip king?',
      options: ['Pritam', 'Shankar-Ehsaan-Loy', 'Vishal-Shekhar'],
    },
    {
      id: 'hindi-2',
      prompt: 'Midnight hostel antakshari opener?',
      options: ['Arijit Singh ballad', 'KK nostalgia', '90s upbeat'],
    },
  ],
};

/** Returns the real question pool for a hall (specific + general campus questions). */
export function getQuestionsForHall(hallId: string): HallQuestionDef[] {
  const specific = HALL_QUESTION_POOLS[hallId] ?? [];
  return [...specific, ...GENERAL_HALL_QUESTIONS];
}

/** Fisher-Yates shuffle used ONLY to randomize which question is shown next (never for percentages). */
export function shuffleQuestions(pool: HallQuestionDef[], avoidFirstId?: string): HallQuestionDef[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (avoidFirstId && copy.length > 1 && copy[0].id === avoidFirstId) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}
