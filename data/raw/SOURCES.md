# مصادر البيانات الخام

الملفات دي **ممنوع تتعدل**. هي نفسها مش متسجلة في git (الريبو public، ورخص QUL لسه مش متأكدة)، والملف ده بيسجل مصدر كل ملف والـ SHA-256 بتاعه، عشان أي حد ينزّل نفس النسخة بالظبط.

تاريخ التحميل لكل الملفات: 2026-12-10.

## Tanzil (`data/raw/tanzil/`)

الرخصة: Creative Commons Attribution 3.0، **والنص ممنوع يتعدل**. لازم نذكر إن المصدر Tanzil Project، ونحط لينك لـ https://tanzil.net، ونسيب بلوك حقوق الملكية في أي نسخة من النص.

| الملف | المصدر | SHA-256 | مستخدم؟ |
|---|---|---|---|
| `quran-uthmani-tatweel.xml` | https://tanzil.net/download/: Uthmani، XML، pause marks + sajdah signs + tatweel، من غير rub-el-hizb ولا sequential tanweens (نسخة 1.1) | `8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417` | **أيوه: النص الوحيد اللي بيتعرض** |
| `quran-uthmani.xml` | نفس الإعدادات من غير tatweel | `5ea5cbab9b4d031613a819a70822aff75e7c4500dea4946fc554b1bf84b7468a` | لأ (اتنزّل للمقارنة بس) |
| `quran-data.xml` | https://tanzil.net/res/text/metadata/quran-data.xml (metadata 1.0، license="cc-by") | `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a` | أيوه: أسماء السور، والأجزاء، والأرباع |

## QUL (`data/raw/qul/`)

المصدر: Quranic Universal Library، https://qul.tarteel.ai. التحميل محتاج حساب. الرخصة على صفحات الموارد دي: **"Not yet confirmed"**.

| الملف (zip) | صفحة المورد | SHA-256 للـ zip | الاستخدام |
|---|---|---|---|
| `1748435129-caz7w-uthmani.json.zip` | https://qul.tarteel.ai/resources/quran-script/uthmani-word-by-word | `d64020e85501ad3a06c658dbc8813797cbe7b0444c93b3f8f04d4f13b45ce5d3` | ترقيم الكلمات (`surah:ayah:position`) والـ id بتاع الـ layout، **مش النص المعروض** |
| `1748437073-fifcb-qpc-hafs-word-by-word.json.zip` | https://qul.tarteel.ai/resources/quran-script/kfgqpc-hafs-script-word-by-word | `ef5d389e8e1fcc0babfdc4f5d8c301e5951041c504bf9f7b1932f21ba33d8af2` | مش مستخدم (طريقة كتابة الحروف فيه مختلفة عن Tanzil) |
| `1748288147-1ggpu-qpc-v1-15-lines.db.zip` | https://qul.tarteel.ai/resources/mushaf-layout/kfgqpc-v1-layout-1405h-print | `fb04bdfb0da38925853bc0ccdecd08b1536ac74fb1c8e9ff27a9af7ad7a452f9` | **صفحة وسطر كل كلمة** (طبعة 1405هـ، 604 صفحة، 15 سطر). بداية الـ 604 صفحة فيه متطابقة مع `quran-data.xml` بتاع Tanzil |
| `1763498675-xwsi3-qpc-v2-15-lines.db.zip` | https://qul.tarteel.ai/resources/mushaf-layout/kfgqpc-v2-layout-1421h-print | `697cbc7f16db1f56b6d95c4d11a9eea074ad4759babd2d75abcad5738e2fdf96` | مش مستخدم: طبعة 1421هـ، وبداية 25 صفحة فيها مختلفة عن Tanzil |
| `1748327518-ii4rg-ayah-recitation-mahmoud-khalil-al-husary-murattal-hafs-957.json.zip` | https://qul.tarteel.ai/resources/recitation/mahmoud-khalil-al-husary-murattal | `b0c8726f575c0d80e386ee69e804cc6fd99f3e7189bbe43291cdf465bda13886` | segments بتاعة الحصري (مرتل، آية بآية) |

بعد التحميل، فُك كل zip في مجلد بنفس اسمه من غير `.zip`.

## صوت القراء (`data/raw/audio/`)

| القارئ | المصدر | الرخصة | الحالة |
|---|---|---|---|
| محمود خليل الحصري (مرتل) | ملفات الآيات من `audio_url` في ملف QUL اللي فوق (`audio-cdn.tarteel.ai/quran/husary/SSSAAA.mp3`). اتنزّل بس الآيات اللي محتاجينها للتطوير | غير مؤكدة | `enabled = false`، للتطوير بس |
