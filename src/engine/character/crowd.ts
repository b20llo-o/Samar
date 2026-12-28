import { randomCharacter, type CharacterSpec } from "./spec";
/** زوار الأماكن: شخصيات ثابتة لكل رقم، بلا محرك رسم. */
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const crowd = new Map<number, CharacterSpec>();
export const npc = (i: number) => { if (!crowd.has(i)) { const s = randomCharacter(`npc${i}`, seeded(i * 7919 + 13)); s.style = "modern"; s.hair.extra = 0; s.accessories = s.accessories.filter((x) => !["wings", "halo", "horns", "cat-ears"].includes(x)); if (["witch", "crown", "straw"].includes(s.head.id)) s.head.id = "none"; if (["mage", "elf"].includes(s.top.id)) s.top.id = "sweater"; if (["cloak", "robe"].includes(s.outer.id)) s.outer.id = "cardigan"; crowd.set(i, s); } return crowd.get(i)!; };
