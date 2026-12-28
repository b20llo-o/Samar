import { l, type L } from "@/lib/i18n";
/** نباتات الحديقة: بيانات بلا رسم. */
export const PLANTS: { id: string; name: L; c: string; leaf: string; kind: "bush" | "tree" | "flower" | "vine"; rare?: boolean }[] = [
  { id: "jasmine", name: l("ياسمين", "Jasmine", "Yasemin"), c: "#fffdf2", leaf: "#4d8056", kind: "vine" }, { id: "rose", name: l("ورد جوري", "Damask rose", "Şam gülü"), c: "#d9576e", leaf: "#456f4a", kind: "bush" }, { id: "lavender", name: l("خزامى", "Lavender", "Lavanta"), c: "#9a86e0", leaf: "#7a9a78", kind: "flower" }, { id: "sunflower", name: l("دوار الشمس", "Sunflower", "Ayçiçeği"), c: "#f2b93c", leaf: "#5c8a4a", kind: "flower" }, { id: "lemon", name: l("ليمون", "Lemon tree", "Limon"), c: "#f3dc4e", leaf: "#4f8a55", kind: "tree" }, { id: "olive", name: l("زيتون", "Olive tree", "Zeytin"), c: "#5a6340", leaf: "#8aa07a", kind: "tree" },
  { id: "moonflower", name: l("زهرة القمر", "Moonflower", "Ay çiçeği"), c: "#cfe0ff", leaf: "#5a7f94", kind: "vine", rare: true }, { id: "embertree", name: l("شجرة الجمر", "Ember tree", "Kor ağacı"), c: "#ff9a4a", leaf: "#a85a3c", kind: "tree", rare: true },
];
export const SLOTS = 12;
