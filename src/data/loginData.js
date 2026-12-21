// Daily Login Bonus Tracks — Pharaoh's Welcome (One-Time 7-Day) & Weekly Blessing of Ra (Repeating 7-Day)

export const WELCOME_TRACK = [
  {
    day: 1,
    title: 'Dawn of the Nile',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 2 },
      { kind: 'gold', label: 'Solar Gold', amount: 2000 },
    ],
  },
  {
    day: 2,
    title: 'Amber of Heliopolis',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 160 },
      { kind: 'dust', label: 'Solar Essence', amount: 1200 },
    ],
  },
  {
    day: 3,
    title: 'Royal Invocation',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 3 },
    ],
  },
  {
    day: 4,
    title: 'Treasury Tithe',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 240 },
      { kind: 'gold', label: 'Solar Gold', amount: 3500 },
    ],
  },
  {
    day: 5,
    title: 'Astral Offering',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 3 },
      { kind: 'dust', label: 'Solar Essence', amount: 2000 },
    ],
  },
  {
    day: 6,
    title: 'Gilded Vault',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 320 },
      { kind: 'gold', label: 'Solar Gold', amount: 5000 },
    ],
  },
  {
    day: 7,
    title: 'Sovereign’s Favor',
    isGrand: true,
    selectorOptions: ['bastet', 'horus'],
    rewards: [
      { kind: 'selector', label: '5★ Bastet or Horus', amount: 1 },
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 5 },
    ],
  },
];

export const WEEKLY_TRACK = [
  {
    day: 1,
    title: 'First Ray',
    rewards: [
      { kind: 'gold', label: 'Solar Gold', amount: 1800 },
    ],
  },
  {
    day: 2,
    title: 'Sunlit Essence',
    rewards: [
      { kind: 'dust', label: 'Solar Essence', amount: 1200 },
    ],
  },
  {
    day: 3,
    title: 'Amber Spark',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 120 },
    ],
  },
  {
    day: 4,
    title: 'Royal Seal',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 1 },
    ],
  },
  {
    day: 5,
    title: 'Pharaoh’s Coffer',
    rewards: [
      { kind: 'gold', label: 'Solar Gold', amount: 3500 },
      { kind: 'dust', label: 'Solar Essence', amount: 1800 },
    ],
  },
  {
    day: 6,
    title: 'Solar Prism',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 200 },
    ],
  },
  {
    day: 7,
    title: 'Blessing of Ra',
    isGrand: true,
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 3 },
      { kind: 'amber', label: 'Solar Amber', amount: 320 },
    ],
  },
];

export function getUtcDayKey(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
