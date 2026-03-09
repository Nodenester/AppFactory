// Pre-built seed lists organized by niche category
// Run: node src/pipeline.js -s "$(node -e "import('./src/niches.js').then(m=>console.log(m.NICHES.productivity.join(',')))")"

export const NICHES = {
  productivity: [
    'habit tracker', 'daily planner', 'todo list', 'time tracker',
    'focus timer', 'goal setting', 'routine planner', 'task manager',
  ],
  health: [
    'water reminder', 'calorie counter', 'sleep tracker', 'mood tracker',
    'meditation timer', 'workout log', 'fasting tracker', 'symptom tracker',
  ],
  finance: [
    'budget tracker', 'expense tracker', 'savings goal', 'bill reminder',
    'debt payoff', 'investment tracker', 'money manager', 'receipt scanner',
  ],
  education: [
    'flashcard maker', 'study planner', 'vocabulary builder', 'math solver',
    'language learning', 'note taking', 'quiz maker', 'reading tracker',
  ],
  lifestyle: [
    'meal planner', 'recipe organizer', 'wardrobe organizer', 'plant care',
    'pet tracker', 'cleaning schedule', 'gift list', 'travel planner',
  ],
  social: [
    'event planner', 'group chat', 'contact manager', 'birthday reminder',
    'couple app', 'family organizer', 'roommate app', 'neighbor app',
  ],
  utility: [
    'qr scanner', 'unit converter', 'wifi analyzer', 'screen recorder',
    'pdf scanner', 'voice recorder', 'file manager', 'battery saver',
  ],
  creative: [
    'photo editor', 'video maker', 'music maker', 'drawing app',
    'meme maker', 'collage maker', 'font finder', 'color palette',
  ],
  parenting: [
    'baby tracker', 'pregnancy tracker', 'chore chart kids', 'screen time',
    'family calendar', 'allowance tracker', 'kids learning', 'lullaby app',
  ],
  pets: [
    'dog training', 'pet health tracker', 'dog walk tracker', 'pet food reminder',
    'vet appointment', 'pet adoption', 'cat care', 'fish tank monitor',
  ],
};

// Quick scan all niches (surface-level only, no deep analysis)
export const ALL_SEEDS = Object.values(NICHES).flat();

// High-potential niches based on typical market gaps
export const RECOMMENDED_SEEDS = [
  'habit tracker', 'mood journal', 'water reminder', 'fasting tracker',
  'cleaning schedule', 'plant care', 'pet health tracker', 'debt payoff',
  'chore chart kids', 'meal planner', 'wardrobe organizer', 'gift list',
];

if (process.argv[1]?.endsWith('niches.js')) {
  const category = process.argv[2];

  if (category && NICHES[category]) {
    console.log(`Seeds for "${category}":`);
    console.log(NICHES[category].join(','));
  } else {
    console.log('Available niche categories:');
    for (const [name, seeds] of Object.entries(NICHES)) {
      console.log(`  ${name.padEnd(15)} (${seeds.length} seeds): ${seeds.slice(0, 3).join(', ')}...`);
    }
    console.log(`\nUsage: node src/niches.js <category>`);
    console.log(`Example: node src/pipeline.js -s "$(node src/niches.js productivity)"`);
    console.log(`\nRecommended seeds: ${RECOMMENDED_SEEDS.join(', ')}`);
  }
}
