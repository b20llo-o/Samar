# سَمَر

عالم افتراضي يدرس فيه الطالب مع شخصيته ورفاقه: عالم مرسوم كله بالبكسل، واستوديو شخصيات، ومحرك أصوات، وغرفة خاصة، وست عشرة أداة دراسة، ومكتبة، وجامعة، وغرف جماعية. بالعربية والإنجليزية والتركية.

الرؤية كاملة في صفحة `/ar/vision`، والخطة في [docs/roadmap.md](docs/roadmap.md)، وبنية الكود في [docs/architecture.md](docs/architecture.md).

## التشغيل

```bash
npm install
```

```bash
npm run dev
```

ثم افتح `http://localhost:3000`. يعمل الموقع بلا أي مفاتيح: تُحفظ البيانات في المتصفح، ويعمل المجتمع على الجهاز نفسه، وتجيب محركات محلية مكان الذكاء الاصطناعي.

## ربط الخدمات

انسخ `.env.example` إلى `.env.local` واملأ ما تحتاجه:

| المتغير | ما يفتحه |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | الحسابات، والمزامنة، والمجتمع، والغرف بين الأجهزة |
| `ANTHROPIC_API_KEY` | المعلم والرفيق والمرشد وتحويل المحاضرات |
| `AI_DAILY_LIMIT` | سقف طلبات الطالب في اليوم |

لإعداد Supabase: أنشئ مشروعًا جديدًا، وطبّق ملفات `supabase/migrations` بالترتيب، وأضف عنوان الموقع في إعدادات روابط الدخول. ولتعيين مشرف أضف معرّفه إلى جدول `moderators` من لوحة Supabase.

## الفحص

```bash
npm run typecheck
```

```bash
npm test
```

```bash
bash supabase/test.sh
```

الأخير يشغّل اختبارات الصلاحيات على Postgres مؤقت، ويحتاج Postgres مثبتًا.

## النشر على Cloudflare

```bash
npm run preview
```

```bash
npm run deploy
```

أو من دون جهازك: اربط المستودع من لوحة Cloudflare (Workers & Pages ← Create application ← GitHub)، واجعل اسم المشروع `samar`، وأمر البناء `npx opennextjs-cloudflare build`، وأمر النشر `npx opennextjs-cloudflare deploy`. بعدها يُنشر كل تعديل يُرفع إلى الفرع الأساسي تلقائيًا.

قيم `NEXT_PUBLIC_*` تُقرأ وقت البناء من `.env.production`، وهي عامة. إن نسخت المشروع فضع قيم مشروعك فيه. أما المفتاح السري فيُحفظ في Cloudflare:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

## مصادر الشخصيات

الشخصيات الجاهزة هَنا وكَرمة ورَيّان من نماذج VRoid Project، ويارا من نماذج pixiv، ونانا من تصميم صاحب المشروع. ملفاتها في `public/models`.
