import { z } from "zod";
/** عقد الذكاء الاصطناعي بين المتصفح والخادم. الخادم لا يقبل إلا هذه المهام، فلا يصبح وسيطًا مفتوحًا لأي طلب. */
const q = z.object({ q: z.string(), options: z.array(z.string()), answer: z.number().int(), why: z.string() });
export const SCHEMAS = {
  plan: z.object({ subject: z.string(), days: z.number().int(), note: z.string(), items: z.array(z.object({ day: z.number().int(), topic: z.string(), kind: z.enum(["learn", "practice", "review", "mock"]), minutes: z.number().int() })), summary: z.array(z.string()), questions: z.array(q), cards: z.array(z.object({ front: z.string(), back: z.string() })), companion: z.object({ name: z.string(), specialty: z.string() }) }),
  study: z.object({ title: z.string(), summary: z.array(z.string()), questions: z.array(q), cards: z.array(z.object({ front: z.string(), back: z.string() })), map: z.array(z.object({ topic: z.string(), points: z.array(z.string()) })) }),
  room: z.object({ name: z.string(), type: z.enum(["room", "palace", "library", "cafe"]), floorMat: z.string(), wallMat: z.string(), items: z.array(z.object({ kind: z.string(), x: z.number(), z: z.number(), rot: z.number().int(), color: z.string() })) }),
  character: z.object({ name: z.string(), sex: z.enum(["male", "female"]), age: z.number(), skin: z.string(), hairColor: z.string(), hairTip: z.string(), eyeColor: z.string(), fringe: z.number().int(), back: z.number().int(), hairLength: z.number(), eyeShape: z.number().int(), beard: z.number().int(), top: z.string(), topColor: z.string(), bottom: z.string(), bottomColor: z.string(), outer: z.string(), outerColor: z.string(), head: z.string(), headColor: z.string(), shoes: z.string(), accessories: z.array(z.string()) }),
  mix: z.object({ name: z.string(), sounds: z.array(z.object({ id: z.string(), level: z.number().int() })) }),
  translate: z.object({ lines: z.array(z.string()) }),
  scene: z.object({ place: z.string(), hour: z.number(), season: z.enum(["spring", "summer", "autumn", "winter"]), weather: z.enum(["clear", "cloudy", "rain", "storm", "snow", "fog"]), lamps: z.number(), people: z.number(), fire: z.boolean(), windowOpen: z.boolean() }),
};
export type Task = keyof typeof SCHEMAS;
export type TaskOut<K extends Task> = z.infer<(typeof SCHEMAS)[K]>;
export const RULES: Record<Task, string> = {
  plan: "Build a realistic revision plan for the exam the student describes. Never schedule more than 180 focused minutes a day, keep the last day light, and never suggest losing sleep. Put prerequisites first. Give 5-8 summary points, 6-10 multiple choice questions with exactly 4 options (answer is the zero-based index) and 8-12 flashcards about the actual topics, and suggest a companion with a specialty in the subject.",
  study: "Turn the supplied study material into a faithful summary, multiple choice questions with exactly 4 options (answer is the zero-based index, why quotes or explains from the material), flashcards and a mind map of up to 6 topics with up to 3 points each. Use only what the material says.",
  room: "Design a furnished room from the description using only the ids in the catalogue. The floor is a square; x and z are metres from the centre, inside the given half size, 0.5 steps. rot is 0-3 quarter turns; furniture against the back wall (negative z) uses rot 0. Leave walking space and do not overlap items.",
  character: "Design an original character from the description using only the ids and index ranges in the catalogue. Colours are #rrggbb. Numbers called age and hairLength run from 0 to 1. Always dress the character modestly. Do not imitate a named character from an existing work or a real person; make an original one with a similar mood.",
  mix: "Compose an ambient sound mix from the catalogue. Levels run 0-100. Use 3 to 7 sounds.",
  translate: "Translate every line into the target language, keeping the order and the number of lines, and keeping the speaker's tone.",
  scene: "Pick the place and conditions that best match the wish, using only the place ids in the catalogue. hour is 0-24, lamps and people are 0-1.",
};
export const ChatBody = z.object({ task: z.literal("chat"), lang: z.enum(["ar", "en", "tr"]), persona: z.string().max(1500), context: z.string().max(6000).default(""), messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(8000) })).min(1).max(30) });
export const JsonBody = z.object({ task: z.enum(Object.keys(SCHEMAS) as [Task, ...Task[]]), lang: z.enum(["ar", "en", "tr"]), input: z.string().min(1).max(60000), context: z.string().max(12000).default("") });
