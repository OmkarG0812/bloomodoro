// Active recall tips: one is shown on the timer screen each day.
export const TIPS = [
  'Before you start, write down three questions this session should answer.',
  'After the timer, close your book and write everything you remember. Then check what you missed.',
  'Explain today’s topic out loud as if you were teaching a friend. The parts you stumble on are what to revise.',
  'Turn headings into questions. “Normalization” becomes “Why do we normalize tables?”',
  'Re-reading feels productive but tests nothing. Testing yourself is what makes it stick.',
  'Mix topics in one sitting. Switching between them makes you remember each one better.',
  'Review yesterday’s notes for five minutes before starting something new.',
  'Got something wrong in a practice question? Write down why. Mistakes are the best revision list.',
]

export function tipOfTheDay(date = new Date()) {
  const dayNumber = Math.floor(date.getTime() / 86_400_000)
  return TIPS[dayNumber % TIPS.length]
}
