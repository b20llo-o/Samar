/** أسماء تعابير الوجه، منفصلة عن رسمها لتقرأها الصفحات بلا محرك رسم. */
export const EXPRESSIONS = ["neutral", "happy", "laugh", "sad", "angry", "surprised", "sleepy", "focus", "wink", "shy", "proud", "worried", "sing", "tears"] as const;
export type Expression = (typeof EXPRESSIONS)[number];
