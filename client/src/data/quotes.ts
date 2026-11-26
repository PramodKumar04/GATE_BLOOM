export type QuoteCategory =
  | 'Discipline' | 'Consistency' | 'IIT Dreams' | 'Hard Work' | 'Failure'
  | 'Comeback' | 'Focus' | 'Self-belief' | 'Patience' | 'Progress';

export interface Quote { id: string; text: string; category: QuoteCategory | 'Mine' }

const Q: Record<QuoteCategory, string[]> = {
  Discipline: [
    'Discipline is choosing what you want most over what you want right now.',
    'You do not need to feel ready. You only need to sit down and open the notebook.',
    'Motivation gets you started. A routine quietly carries you the rest of the way.',
    'The phone can wait an hour. Your dream has already waited long enough.',
    'Keep the promise you made to yourself this morning. That is what discipline really is.',
    'A calm, repeated habit will take you further than one dramatic night of studying.',
    'Close the extra tabs. Leave one problem open. Begin.',
    'Not every day will feel inspired. Show up on the ordinary ones too.',
    'Being strict with your schedule is a way of being kind to your future.',
    'Small rules, kept daily, build a life you will be proud of.',
    'Your desk is waiting. Sit down for five minutes and let the momentum find you.',
  ],
  Consistency: [
    'Two focused hours every day will beat ten exhausted hours once a week.',
    'The secret is not intensity. It is returning, again and again.',
    'Every day you study, the exam gets a little smaller and you get a little bigger.',
    'Consistency is quiet. Results are loud. Trust the quiet part.',
    'Do something for GATE today, even if it is only one question.',
    'A streak is just a promise you keep one day at a time.',
    'Show up today. Tomorrow you can show up again. That is the whole plan.',
    'One chapter a day turns into a whole syllabus faster than you think.',
    'Good days and slow days both count, as long as you keep coming back.',
    'The calendar fills up with small checkmarks long before it fills up with results.',
    'Steady beats spectacular. Keep your pace.',
  ],
  'IIT Dreams': [
    'Imagine the morning you walk through your IIT gates. Study as if you are already on your way there.',
    'Somewhere there is a hostel room, a lab and a library waiting for you. Keep walking toward them.',
    'The rank you dream of is made of the hours you give today.',
    'Your future classmates are studying right now. So is the future version of you.',
    'One day you will tell someone how you prepared. Make it a story worth telling.',
    'Every concept you understand today is a brick in the path to your IIT.',
    'The result day will come either way. Let it find you prepared.',
    'Picture your name on the admission list. Now go earn it, one topic at a time.',
    'Your dream IIT is not far away. It is exactly as far as today’s work brings it closer.',
    'Somewhere in the future, a proud version of you is thanking you for this hour.',
    'The campus you dream about is real, and so is the path that leads there. You are on it.',
  ],
  'Hard Work': [
    'Hard work does not have to be loud. It can be one more problem, solved quietly.',
    'Effort compounds. Every hour you invest keeps growing long after you close the book.',
    'The difficult chapter is not a wall. It is the part that makes you better than you were.',
    'When a topic feels heavy, that is usually the moment you are getting stronger.',
    'You are allowed to find it hard. You are also capable of doing it anyway.',
    'Every solved question is proof that effort works.',
    'There is no shortcut through Algorithms. There is only through.',
    'Work honestly today, and let the result take care of itself.',
    'The marks in a mock test are a reflection of hours, not of worth. Keep adding hours.',
    'Pour your effort into the process, and the outcome will start to look after itself.',
    'A tired mind that keeps going a little further is how toppers are made.',
  ],
  Failure: [
    'A low mock score is information, not a verdict.',
    'Every mistake you log today is one you will not make in the real exam.',
    'Getting it wrong is part of how you learn to get it right.',
    'You did not fail. You found out exactly what to revise next.',
    'Some days the questions win. Come back tomorrow and win more of them.',
    'Your error notebook is not a list of failures. It is a map to your rank.',
    'One bad test cannot undo months of honest work.',
    'Be gentle with yourself after a hard day, and firm with yourself the next morning.',
    'The questions you got wrong are the most valuable ones you solved today.',
    'Falling short today means you know exactly where to grow tomorrow.',
    'You are not behind. You are simply in the middle of your story.',
  ],
  Comeback: [
    'One distracted hour cannot define you. But one focused hour can change the direction of your day.',
    'Don’t aim for perfection today. Just come back and do the next question.',
    'You didn’t start this journey to give up when it gets difficult.',
    'It is never too late in the day to have a good study session.',
    'Missed yesterday? That is fine. Today is still completely yours.',
    'You can restart at any moment. Even now. Especially now.',
    'Losing focus is normal. Returning to it is the skill.',
    'Take a breath, put the phone face down, and pick up where you left off.',
    'A broken streak is just the first day of a new one.',
    'Your comeback does not need to be dramatic. It just needs to begin.',
    'The best time to return to your desk was five minutes ago. The next best time is now.',
  ],
  Focus: [
    'Give this one topic your whole attention. Everything else can wait.',
    'Deep work is rare, and that is exactly why it wins.',
    'Twenty-five honest minutes are worth more than three distracted hours.',
    'Let the world be noisy. Your desk can still be quiet.',
    'Focus is not about doing more. It is about being fully here for one thing.',
    'When your mind wanders, gently bring it back. That is how focus is trained.',
    'Turn off the notifications. Turn on the version of you who gets things done.',
    'One question at a time. One page at a time. That is all you have to do.',
    'You will never regret a focused hour.',
    'Protect your study time like it is your future, because it is.',
    'Remember the dream. Remember why you started.',
  ],
  'Self-belief': [
    'You are more capable than your doubts are willing to admit.',
    'You were not given this dream by accident. You can carry it.',
    'Believe in the girl who keeps showing up. She is going places.',
    'You have understood hard things before. You will understand this one too.',
    'Your future self is waiting for you. Give her a reason to be proud.',
    'Comparison steals your calm. Your only competition is who you were yesterday.',
    'You do not have to be the smartest in the room. You only have to be the most persistent.',
    'Doubt is just a feeling. Your progress tracker shows the facts.',
    'You are building something that no one can take from you.',
    'Trust your preparation, and keep preparing so you can trust it more.',
    'You belong in the place you are working so hard to reach.',
  ],
  Patience: [
    'Flowers do not bloom overnight, yet every spring they arrive. So will your results.',
    'The roots grow long before the blossoms appear. You are in the roots season.',
    'Some concepts take three readings. That is normal. Read the third time.',
    'Slow progress is still progress, and it is still yours.',
    'Revision is where understanding settles. Give it time.',
    'You do not have to finish everything today. You only have to keep going.',
    'Trust the slow days. They are doing more than you realize.',
    'Your preparation is a long river. Calm, steady and always moving forward.',
    'Rushing makes you forget. Patience makes you remember.',
    'It is a marathon of small sprints. Pace yourself gently.',
    'Let today be enough, and let tomorrow add a little more.',
  ],
  Progress: [
    'Every chapter you finish is one step closer to the life you dream of.',
    'Look how far you have come since the day you started. Keep going.',
    'Somewhere, your future is being built by the decisions you make today.',
    'Imagine the day you walk through the gates of your IIT. Every hour you study today is a small step toward that moment.',
    'A checked box is a tiny celebration. Collect as many as you can today.',
    'Little steps. Daily growth. One big dream.',
    'Progress is not always visible, but it is always happening when you show up.',
    'One more concept marked complete. One more reason to believe.',
    'You are closer today than you were yesterday. That is the whole point.',
    'Count the topics you have finished, not just the ones left.',
    'The syllabus shrinks a little each time you study. Watch it bloom.',
  ],
};

export const QUOTES: Quote[] = Object.entries(Q).flatMap(([cat, list]) =>
  list.map((text, i) => ({ id: `${cat.toLowerCase().replace(/[^a-z]/g, '')}-${i}`, text, category: cat as QuoteCategory })),
);

export const QUOTE_CATEGORIES = Object.keys(Q) as QuoteCategory[];

export const DISTRACTION_MESSAGES = [
  'You didn’t start this journey to give up when it gets difficult.',
  'Imagine the day you walk through the gates of your IIT. Every hour you study today is a small step toward that moment.',
  'Your future self is waiting for you. Give her a reason to be proud.',
  'One distracted hour cannot define you. But one focused hour can change the direction of your day.',
  'Don’t aim for perfection today. Just come back and do the next question.',
  'Somewhere, your future is being built by the decisions you make today.',
  'Remember the dream. Remember why you started.',
];

/** Same quote for the whole day, changes at midnight. */
export function dailyQuote(all: Quote[] = QUOTES, date = new Date()): Quote {
  const dayNum = Math.floor(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 86400000);
  // Spread consecutive days across categories so it never feels repetitive.
  const idx = (dayNum * 37) % all.length;
  return all[idx];
}

export function randomQuote(all: Quote[] = QUOTES, exclude?: string): Quote {
  if (all.length < 2) return all[0];
  let q = all[Math.floor(Math.random() * all.length)];
  while (q.id === exclude) q = all[Math.floor(Math.random() * all.length)];
  return q;
}
