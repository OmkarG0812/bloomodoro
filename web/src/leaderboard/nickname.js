// Leaderboard nicknames: the same rules as the database (0006_leaderboard.sql),
// a check that stops students using their real name by mistake, and cute
// suggestions in the garden's style.

export const NICKNAME_MIN = 3
export const NICKNAME_MAX = 20

// [...text] splits by whole characters, so an emoji counts as one, like
// in the database (text.length would count some emoji as two)
function characters(text) {
  return [...text]
}

// What's wrong with a nickname, or '' if it's fine.
// realName: the name the student signed up with.
export function nicknameProblem(nickname, realName = '') {
  const name = nickname.trim()
  const length = characters(name).length
  if (length < NICKNAME_MIN) return `Use at least ${NICKNAME_MIN} characters.`
  if (length > NICKNAME_MAX) return `Keep it to ${NICKNAME_MAX} characters or fewer.`
  const invisible = characters(name).some((ch) => ch.codePointAt(0) < 32 || ch.codePointAt(0) === 127)
  if (invisible) return 'Use letters, numbers and spaces.'
  if (looksLikeRealName(name, realName)) return 'That looks like your real name. Pick a nickname instead.'
  return ''
}

// "Omkar", "omkar_g" or "OMKAR123" all contain the real name "Omkar Gopale".
// \p{L} means "any letter", in any language.
function looksLikeRealName(nickname, realName) {
  const lettersOnly = (text) => text.toLowerCase().replace(/[^\p{L}]/gu, '')
  const nick = lettersOnly(nickname)
  return realName
    .split(/\s+/)
    .map(lettersOnly)
    .some((part) => part.length >= 3 && nick.includes(part))
}

const LOOKS = ['Sleepy', 'Brave', 'Calm', 'Happy', 'Quiet', 'Busy', 'Bright', 'Gentle', 'Clever', 'Lucky', 'Sunny', 'Swift', 'Cosy', 'Dreamy']
const THINGS = ['Petal', 'Blossom', 'Sprout', 'Lantern', 'Koi', 'Owl', 'Bunny', 'Breeze', 'Pebble', 'Bloom', 'Firefly', 'Maple', 'Moss', 'Teacup']

// A nickname like "SleepyKoi42". random() is a parameter so tests can fix it.
export function suggestNickname(random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)]
  return `${pick(LOOKS)}${pick(THINGS)}${10 + Math.floor(random() * 90)}`
}
