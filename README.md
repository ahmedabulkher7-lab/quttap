# تطبيق التحفيظ

منصة للمحفظين وطلابهم: الطالب يسجّل تسميعه، والمحفظ يصحّح على مستوى الكلمة.

- قواعد الشغل: [`CLAUDE.md`](CLAUDE.md)
- المواصفات والمراحل: [`docs/SPEC.md`](docs/SPEC.md)

## التشغيل المحلي

المتطلبات: Node 24، وDocker Desktop شغال.

```bash
npm install
npm run db:start                 # Supabase محلي (Docker)
cp .env.example .env.local       # وحط القيم اللي طلعت من db:start
npm run dev                      # http://localhost:3000
```

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل محلي |
| `npm run build` | build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` ثم `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run test:e2e` | Playwright (أول مرة: `npx playwright install chromium`) |
| `npm run db:start` / `db:stop` | تشغيل وإيقاف Supabase المحلي |
| `npm run db:reset` | إعادة بناء قاعدة البيانات من `supabase/migrations` |
| `npm run db:types` | توليد `lib/supabase/database.types.ts` من القاعدة المحلية (schemas: public وquran) |
| `npm run quran:import` | التحقق من بيانات Tanzil وQUL واستيرادها (`-- --dry-run` للتحقق بس). الملفات المطلوبة في [`data/raw/SOURCES.md`](data/raw/SOURCES.md) |
| `npm run quran:audio -- --pages 1,2,604` | تنزيل ملفات آيات الصفحات بصوت قارئ التطوير ورفعها على Supabase المحلي |

## تجهيز بيانات القرآن محليًا

1. نزّل ملفات المصادر في `data/raw/` زي ما هو مكتوب في [`data/raw/SOURCES.md`](data/raw/SOURCES.md) (الملفات دي مش في git).
2. `npm run db:reset` وبعده `npm run quran:import`. لو فيه أي اختلاف، السكربت بيقف ويكتب تقرير في `data/reports/`.
3. `npm run quran:audio -- --pages 1,2,604`، وبعدها افتح `/mushaf/1`.
