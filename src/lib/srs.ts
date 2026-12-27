/** تكرار متباعد SM-2. الدرجة: 0 نسيت، 1 صعب، 2 جيد، 3 سهل. */
export type Card = { id: string; deck: string; front: string; back: string; ease: number; interval: number; reps: number; due: number; last?: number };
export const newCard = (id: string, deck: string, front: string, back: string, now = Date.now()): Card => ({ id, deck, front, back, ease: 2.5, interval: 0, reps: 0, due: now });
export function review(c: Card, grade: 0 | 1 | 2 | 3, now = Date.now()): Card {
  if (grade === 0) return { ...c, reps: 0, interval: 0, ease: Math.max(1.3, c.ease - 0.2), due: now + 10 * 6e4, last: now };
  const ease = Math.max(1.3, c.ease + [0, -0.15, 0, 0.15][grade]);
  const interval = c.reps === 0 ? (grade === 3 ? 4 : 1) : c.reps === 1 ? (grade === 1 ? 3 : grade === 3 ? 8 : 6) : Math.max(c.interval + 1, Math.round(c.interval * (grade === 1 ? 1.2 : ease * (grade === 3 ? 1.3 : 1))));
  return { ...c, ease, interval, reps: c.reps + 1, due: now + interval * 864e5, last: now };
}
/** احتمال التذكر الآن وفق منحنى أسّي معاير على 90% عند موعد الاستحقاق. */
export const retention = (c: Card, now = Date.now()) => (!c.last || !c.interval ? 0 : Math.exp((Math.log(0.9) * (now - c.last)) / (c.interval * 864e5)));
