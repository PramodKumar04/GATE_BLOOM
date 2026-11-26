export interface MilestoneDef {
  id: string;
  title: string;
  message: string;
  icon: string;
  group: 'Study' | 'Streak' | 'Syllabus' | 'Practice';
}

export interface MilestoneInput {
  sessions: number;
  hours: number;
  longestStreak: number;
  conceptsDone: number;
  subjectsDone: number;
  mocks: number;
  pyqSolved: number;
  syllabusPct: number;
}

export const MILESTONES: (MilestoneDef & { check: (i: MilestoneInput) => boolean; progress: (i: MilestoneInput) => number })[] = [
  { id: 'first-session', title: 'First Bloom', message: 'Your very first focus session. Every journey begins exactly like this.', icon: 'sprout', group: 'Study', check: (i) => i.sessions >= 1, progress: (i) => Math.min(1, i.sessions) },
  { id: 'first-topic', title: 'First Petal', message: 'Your first concept is complete. The syllabus just got a little smaller.', icon: 'flower', group: 'Syllabus', check: (i) => i.conceptsDone >= 1, progress: (i) => Math.min(1, i.conceptsDone) },
  { id: 'hours-10', title: '10 Hours', message: 'Ten honest hours of study. The roots are taking hold.', icon: 'clock', group: 'Study', check: (i) => i.hours >= 10, progress: (i) => i.hours / 10 },
  { id: 'hours-25', title: '25 Hours', message: 'Twenty-five hours in. You are building something real.', icon: 'clock', group: 'Study', check: (i) => i.hours >= 25, progress: (i) => i.hours / 25 },
  { id: 'hours-50', title: '50 Hours', message: 'Fifty hours of focus. Look at the person you are becoming.', icon: 'clock', group: 'Study', check: (i) => i.hours >= 50, progress: (i) => i.hours / 50 },
  { id: 'hours-100', title: '100 Hours', message: 'One hundred hours. This is what dedication looks like.', icon: 'trophy', group: 'Study', check: (i) => i.hours >= 100, progress: (i) => i.hours / 100 },
  { id: 'streak-7', title: '7-Day Streak', message: 'A full week of showing up. Consistency suits you.', icon: 'flame', group: 'Streak', check: (i) => i.longestStreak >= 7, progress: (i) => i.longestStreak / 7 },
  { id: 'streak-14', title: '14-Day Streak', message: 'Two weeks without stopping. This is a habit now.', icon: 'flame', group: 'Streak', check: (i) => i.longestStreak >= 14, progress: (i) => i.longestStreak / 14 },
  { id: 'streak-30', title: '30-Day Streak', message: 'Thirty days in a row. Your future self is beaming.', icon: 'crown', group: 'Streak', check: (i) => i.longestStreak >= 30, progress: (i) => i.longestStreak / 30 },
  { id: 'first-subject', title: 'Full Bloom', message: 'An entire subject, complete. Take a moment to feel proud.', icon: 'award', group: 'Syllabus', check: (i) => i.subjectsDone >= 1, progress: (i) => Math.min(1, i.subjectsDone) },
  { id: 'first-mock', title: 'First Mock', message: 'You faced your first mock test. That takes courage.', icon: 'clipboard', group: 'Practice', check: (i) => i.mocks >= 1, progress: (i) => Math.min(1, i.mocks) },
  { id: 'pyq-100', title: '100 PYQs', message: 'One hundred previous-year questions solved. Patterns are starting to show.', icon: 'target', group: 'Practice', check: (i) => i.pyqSolved >= 100, progress: (i) => i.pyqSolved / 100 },
  { id: 'pyq-500', title: '500 PYQs', message: 'Five hundred questions. The exam is starting to feel familiar.', icon: 'target', group: 'Practice', check: (i) => i.pyqSolved >= 500, progress: (i) => i.pyqSolved / 500 },
  { id: 'pyq-1000', title: '1000 PYQs', message: 'A thousand questions solved. Truly remarkable.', icon: 'gem', group: 'Practice', check: (i) => i.pyqSolved >= 1000, progress: (i) => i.pyqSolved / 1000 },
  { id: 'syllabus-25', title: '25% Syllabus', message: 'A quarter of the syllabus is done. The garden is growing.', icon: 'leaf', group: 'Syllabus', check: (i) => i.syllabusPct >= 25, progress: (i) => i.syllabusPct / 25 },
  { id: 'syllabus-50', title: 'Halfway There', message: 'Half of GATE CSE, complete. You are closer than ever.', icon: 'leaf', group: 'Syllabus', check: (i) => i.syllabusPct >= 50, progress: (i) => i.syllabusPct / 50 },
  { id: 'syllabus-75', title: '75% Syllabus', message: 'Three quarters done. The finish line is in sight.', icon: 'mountain', group: 'Syllabus', check: (i) => i.syllabusPct >= 75, progress: (i) => i.syllabusPct / 75 },
  { id: 'syllabus-100', title: 'Complete Syllabus', message: 'Every concept, covered. Now revise, practise and shine.', icon: 'sparkles', group: 'Syllabus', check: (i) => i.syllabusPct >= 100, progress: (i) => i.syllabusPct / 100 },
];
