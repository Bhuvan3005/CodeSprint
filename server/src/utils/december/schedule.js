const hashing = require('./hashing');
const linkedLists = require('./linkedLists');

const hashingTopics = [
  ['Hashing', 'Arrays'], ['Hashing', 'Strings'], ['Hashing', 'Arrays'], ['Hashing', 'Strings'],
  ['Hashing', 'Arrays'], ['Hashing', 'Strings'], ['Hashing', 'Strings'], ['Hashing', 'Heaps'],
  ['Hashing', 'Arrays'], ['Hashing', 'Arrays'],
];

module.exports = hashing.map((hashQuestion, index) => {
  const difficulty = index < 6 ? 'Easy' : 'Medium';
  return {
    date: `2026-12-${11 + index}`,
    questions: [
      { ...hashQuestion, difficulty, topics: hashingTopics[index] },
      { ...linkedLists[index], difficulty, topics: ['Linked Lists', 'Two Pointers'] },
    ],
  };
});
