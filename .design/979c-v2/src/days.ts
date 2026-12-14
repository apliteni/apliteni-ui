import type { TimelineEvent } from '../../../react/src/Timeline';

const DAY_MS = 86_400_000;
const FIRST = Date.UTC(2026, 5, 15);
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PEOPLE = ['Mara Lind', 'Tomas Reis', 'Ines Duarte', 'Jonas Weber'];

export const DAYS = 182;
export const TODAY = DAYS - 1;
export const WEEKDAY_NAMES = WEEKDAYS;

const dateOf = (day: number) => new Date(FIRST + day * DAY_MS);
export const isoOf = (day: number) => dateOf(day).toISOString().slice(0, 10);
export const dayOf = (iso: string) => Math.round((Date.parse(iso) - FIRST) / DAY_MS);
export const monthOf = (day: number) => dateOf(day).getUTCMonth();
export const dateNumber = (day: number) => dateOf(day).getUTCDate();
export const monthName = (day: number) => MONTHS[monthOf(day)];
export const yearOf = (day: number) => dateOf(day).getUTCFullYear();
export const shortDay = (day: number) => `${dateNumber(day)} ${monthName(day)}`;
export const longDay = (day: number) => `${WEEKDAYS[day % 7]} ${shortDay(day)} ${yearOf(day)}`;
export const plural = (count: number) => `${count.toLocaleString('en-GB')} ${count === 1 ? 'action' : 'actions'}`;

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
};

const FIXED: Record<number, number> = { [TODAY]: 2, [TODAY - 1]: 0, [TODAY - 3]: 12 };

const countOf = (day: number) => {
  if (day in FIXED) return FIXED[day];
  const rand = random(day * 7919 + 13);
  const weekday = day % 7;
  if (weekday === 6) return 0;
  if (weekday === 5) return rand() < 0.3 ? 1 + Math.floor(rand() * 2) : 0;
  if (rand() < 0.06) return 0;
  const date = dateNumber(day);
  const close = date >= 27 || date <= 2 ? 4 + Math.floor(rand() * 5) : 0;
  return Math.min(16, 1 + Math.floor(rand() * 7) + close);
};

export const COUNTS = Array.from({ length: DAYS }, (_, day) => countOf(day));
export const MOST = Math.max(...COUNTS);
export const countIn = (from: number, to: number) => COUNTS.slice(from, to + 1).reduce((sum, count) => sum + count, 0);

const amount = (rand: () => number) => `€${(3 + Math.floor(rand() * 90)) * 10}`;

const describe = (rand: () => number): Pick<TimelineEvent, 'kind' | 'actor' | 'description'> => {
  const actor = PEOPLE[Math.floor(rand() * PEOPLE.length)];
  const others = PEOPLE.filter(person => person !== actor);
  const other = others[Math.floor(rand() * others.length)];
  const roll = rand();
  if (roll < 0.12) return { kind: 'rule', actor: 'Limit rule', description: `Stopped a card payment of ${amount(rand)} from ${other}. The payment was above the monthly limit.` };
  if (roll < 0.22) return { kind: 'rule', actor: 'Receipt rule', description: `Sent ${other} a reminder for the receipt of an expense of ${amount(rand)}.` };
  if (roll < 0.3) return { kind: 'reversal', actor, description: `Reversed the approval of an expense of ${amount(rand)} from ${other}.` };
  const texts = [
    `Approved an expense of ${amount(rand)} from ${other}.`,
    `Changed the monthly limit of ${other} from €1,000 to €2,000.`,
    `Added a card for ${other}.`,
    `Asked ${other} for a receipt.`,
    'Exported the expenses of the month.',
  ];
  return { kind: 'person', actor, description: texts[Math.floor(rand() * texts.length)] };
};

const two = (value: number) => String(value).padStart(2, '0');

const eventsOf = (day: number): TimelineEvent[] => {
  const rand = random(day * 104_729 + 7);
  const minutes = Array.from({ length: COUNTS[day] }, () => 8 * 60 + Math.floor(rand() * 600)).sort((a, b) => a - b);
  return minutes.map((minute, index) => {
    const time = `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
    return { id: `${day}-${index}`, dateTime: `${isoOf(day)}T${time}`, timestamp: `${shortDay(day)}, ${time}`, ...describe(rand) };
  });
};

export const eventsIn = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => eventsOf(from + index)).flat();
