// Launch & Testing Redeem Codes (mirrors Neon Postgres `redeem_codes` for guest fallback)

export const REDEEM_CODES = {
  TEMPLEOFRA: {
    code: 'TEMPLEOFRA',
    title: 'Launch Blessing of Ra',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 5 },
      { kind: 'amber', label: 'Solar Amber', amount: 320 },
      { kind: 'gold', label: 'Solar Gold', amount: 5000 },
    ],
  },
  SOLARKING: {
    code: 'SOLARKING',
    title: 'Tribute of the Sun King',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 3 },
      { kind: 'dust', label: 'Solar Essence', amount: 2500 },
    ],
  },
  KEMET2026: {
    code: 'KEMET2026',
    title: 'Eternal Dynasty Gift',
    rewards: [
      { kind: 'amber', label: 'Solar Amber', amount: 480 },
      { kind: 'gold', label: 'Solar Gold', amount: 3000 },
    ],
  },
  TESTCODE: {
    code: 'TESTCODE',
    title: 'Royal Architect Test Vault',
    rewards: [
      { kind: 'ankh', label: 'Royal Ankh Seal', amount: 100 },
      { kind: 'amber', label: 'Solar Amber', amount: 10000 },
    ],
  },
};

export function normalizeCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}
