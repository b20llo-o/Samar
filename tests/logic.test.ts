import { describe, expect, it } from "vitest";
import { attributes, levelFromXp, rankFor, totalXp, xpForDay, xpForLevel, activeDays, type Session } from "@/lib/rpg";
import { newCard, retention, review } from "@/lib/srs";
import { buildPlan, makeCards, makeQuestions, parseExamRequest, summarize } from "@/lib/study-text";
import { activeOccasions, OCCASIONS } from "@/lib/occasions";

const c0 = { tasksDone: 0, tasksOnTime: 0, tasksTotal: 0, reviews: 0, booksDone: 0, exams: 0, notes: 0, maps: 0, creations: 0 };
const ses = (day: number, minutes: number): Session => ({ id: `${day}`, start: new Date(2026, 2, day, 10).getTime(), minutes, planned: minutes, completed: true, subject: "", place: "cabin" });

describe("التقدم", () => {
  it("المستوى 42 يحتاج 10,000 نقطة", () => expect(xpForLevel(42)).toBe(10000));
  it("يحوّل النقاط إلى مستوى", () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, into: 0 });
    let t = 0; for (let i = 1; i < 42; i++) t += xpForLevel(i);
    expect(levelFromXp(t + 7200)).toEqual({ level: 42, into: 7200, need: 10000 });
  });
  it("الرتب عند حدودها", () => {
    expect([0, 9.9, 10, 100, 4999, 5000].map((h) => rankFor(h).index)).toEqual([0, 0, 1, 3, 7, 8]);
  });
  it("لا يكافئ الإفراط", () => {
    expect(xpForDay(360)).toBe(720);
    expect(xpForDay(480)).toBe(780);
    expect(xpForDay(900)).toBe(780);
  });
  it("الراحة لا تنقص شيئًا", () => {
    const s = [ses(1, 60), ses(2, 60), ses(20, 60)];
    expect(activeDays(s)).toBe(3);
    expect(totalXp(s, c0)).toBe(360);
    expect(totalXp(s.slice(0, 2), c0)).toBeLessThan(totalXp(s, c0));
  });
  it("السمات بين 0 و100", () => Object.values(attributes([ses(1, 60)], { ...c0, reviews: 1e6 })).forEach((v) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }));
});

describe("التكرار المتباعد", () => {
  it("تتباعد المواعيد ثم تعود عند النسيان", () => {
    let c = newCard("1", "d", "a", "b", 0);
    const iv: number[] = [];
    for (let i = 0; i < 4; i++) { c = review(c, 2, c.due); iv.push(c.interval); }
    expect(iv).toEqual([1, 6, 15, 38]);
    expect(retention(c, c.due)).toBeCloseTo(0.9);
    expect(review(c, 0, 0)).toMatchObject({ reps: 0, interval: 0 });
  });
});

describe("المحرك المحلي", () => {
  it("يفهم مثال الوصف", () => {
    expect(parseExamRequest("لدي امتحان في قواعد البيانات بعد خمسة أيام، ولم أدرس التطبيع والجبر العلائقي بعد.")).toEqual({ subject: "قواعد البيانات", days: 5, topics: ["التطبيع", "الجبر العلائقي"] });
    expect(parseExamRequest("I have an exam in databases in five days, and I haven't studied normalization and relational algebra yet.")).toEqual({ subject: "databases", days: 5, topics: ["normalization", "relational algebra"] });
    expect(parseExamRequest("5 gün sonra veritabanı sınavım var, normalizasyon ve ilişkisel cebir konularını henüz çalışmadım.")).toEqual({ subject: "veritabanı", days: 5, topics: ["normalizasyon", "ilişkisel cebir"] });
    expect(parseExamRequest("مرحبا")).toBeNull();
  });
  it("الخطة ضمن الأيام وتنتهي بامتحان تجريبي", () => {
    for (const days of [1, 2, 5, 14]) {
      const p = buildPlan({ subject: "x", days, topics: ["a", "b"] });
      expect(Math.max(...p.map((i) => i.day))).toBeLessThan(days);
      expect(Math.min(...p.map((i) => i.day))).toBe(0);
      expect(p.some((i) => i.kind === "mock" && i.day === days - 1)).toBe(true);
    }
  });
  const text = `Normalization: organizing tables to reduce redundancy and dependency.
A primary key is a column that uniquely identifies every record in a table. A foreign key references the primary key of another table.
Transactions guarantee atomicity, consistency, isolation and durability in the database. Indexes speed up lookup queries but slow down writes.
Relational algebra defines operations such as selection, projection and join on relations.`;
  it("يصنع بطاقات وأسئلة صحيحة الإجابة", () => {
    expect(makeCards(text)[0]).toEqual({ front: "Normalization", back: "organizing tables to reduce redundancy and dependency." });
    const q = makeQuestions(text, 4);
    expect(q.length).toBeGreaterThan(1);
    q.forEach((x) => { expect(new Set(x.options).size).toBe(4); expect(x.q.replace("______", x.options[x.answer])).toBe(x.why); });
    expect(summarize(text, 2)).toHaveLength(2);
  });
});

describe("المناسبات", () => {
  const ids = (d: string, en = OCCASIONS.map((o) => o.id)) => activeOccasions(en, new Date(d)).map((o) => o.id);
  it("يعرف رمضان والعيد بالتقويم الهجري", () => {
    expect(ids("2026-02-25T12:00")).toContain("ramadan");
    expect(ids("2026-03-20T12:00")).toContain("fitr");
    expect(ids("2026-05-27T12:00")).toContain("adha");
  });
  it("يحترم اختيار المستخدم", () => expect(ids("2026-02-25T12:00", ["spring"])).toEqual([]));
});

import { dirOf } from "@/lib/study-text";
it("اتجاه السؤال من غالب حروفه", () => { expect(dirOf("______ TCP هو بروتوكول موثوق")).toBe("rtl"); expect(dirOf("The word سمر means night talk")).toBe("ltr"); expect(dirOf("Ağ nedir?")).toBe("ltr"); });
