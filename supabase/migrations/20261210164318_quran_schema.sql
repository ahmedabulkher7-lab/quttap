-- المرحلة 1: بيانات القرآن (schema اسمها quran).
-- البيانات بتتكتب بسكربت الاستيراد بس (scripts/import-quran.ts) بصلاحية service_role.
-- كل المستخدمين يقدروا يقروا بس، ومحدش منهم يقدر يكتب.

create schema if not exists quran;

grant usage on schema quran to anon, authenticated, service_role;

-- السور
create table quran.surahs (
  id          smallint primary key check (id between 1 and 114),
  name_ar     text     not null,
  ayah_count  smallint not null check (ayah_count > 0),
  revelation  text     not null check (revelation in ('meccan', 'medinan'))
);

-- الآيات: النص من Tanzil زي ما هو
create table quran.ayahs (
  surah         smallint not null references quran.surahs (id),
  ayah          smallint not null check (ayah > 0),
  text_uthmani  text     not null,
  page          smallint not null check (page between 1 and 604),
  juz           smallint not null check (juz between 1 and 30),
  hizb          smallint not null check (hizb between 1 and 60),
  rub           smallint not null check (rub between 1 and 4),
  primary key (surah, ayah)
);

create index ayahs_page_idx on quran.ayahs (page);

-- الكلمات: النص من Tanzil متقسم على ترقيم QUL، والصفحة والسطر من layout مجمع الملك فهد V2
create table quran.words (
  surah         smallint not null,
  ayah          smallint not null,
  position      smallint not null check (position > 0),
  text_uthmani  text     not null,
  page          smallint not null check (page between 1 and 604),
  line          smallint not null check (line between 1 and 15),
  primary key (surah, ayah, position),
  foreign key (surah, ayah) references quran.ayahs (surah, ayah)
);

create index words_page_line_idx on quran.words (page, line);

-- القراء: ميظهرش للمستخدمين غير لو الرخصة متأكدة
create table quran.reciters (
  id              text    primary key check (id ~ '^[a-z0-9-]+$'),
  name_ar         text    not null,
  audio_base_url  text    not null,
  source          text    not null,
  license         text    not null,
  license_status  text    not null default 'unconfirmed'
                          check (license_status in ('confirmed', 'unconfirmed')),
  has_segments    boolean not null default false,
  enabled         boolean not null default false,
  constraint reciters_enabled_requires_license
    check (not enabled or license_status = 'confirmed')
);

-- توقيت كل كلمة في ملف الآية بتاع القارئ (أول مرة الكلمة اتقريت فيها)
create table quran.word_segments (
  reciter_id  text     not null references quran.reciters (id) on delete cascade,
  surah       smallint not null,
  ayah        smallint not null,
  position    smallint not null,
  start_ms    integer  not null check (start_ms >= 0),
  end_ms      integer  not null,
  primary key (reciter_id, surah, ayah, position),
  foreign key (surah, ayah, position) references quran.words (surah, ayah, position),
  check (end_ms > start_ms)
);

-- صفحات المصحف: كل سطر نوعه إيه، وأول وآخر كلمة فيه
-- lines: [{ "line": 1, "type": "surah_name" | "basmallah" | "ayah", "centered": bool,
--           "surah": n | null, "first": "s:a:p" | null, "last": "s:a:p" | null }]
create table quran.mushaf_pages (
  page   smallint primary key check (page between 1 and 604),
  lines  jsonb    not null check (jsonb_typeof(lines) = 'array')
);

-- الصلاحيات: قراءة بس
alter table quran.surahs        enable row level security;
alter table quran.ayahs         enable row level security;
alter table quran.words         enable row level security;
alter table quran.reciters      enable row level security;
alter table quran.word_segments enable row level security;
alter table quran.mushaf_pages  enable row level security;

grant select on all tables in schema quran to anon, authenticated;
grant all on all tables in schema quran to service_role;

create policy "quran text is readable by everyone" on quran.surahs
  for select to anon, authenticated using (true);
create policy "quran text is readable by everyone" on quran.ayahs
  for select to anon, authenticated using (true);
create policy "quran text is readable by everyone" on quran.words
  for select to anon, authenticated using (true);
create policy "quran text is readable by everyone" on quran.mushaf_pages
  for select to anon, authenticated using (true);

create policy "only enabled reciters are visible" on quran.reciters
  for select to anon, authenticated using (enabled);

create policy "segments of enabled reciters only" on quran.word_segments
  for select to anon, authenticated
  using (exists (
    select 1 from quran.reciters r where r.id = reciter_id and r.enabled
  ));

-- ملفات صوت القراء: bucket خاص، وتتقري بـ signed URLs قصيرة العمر.
-- المسار: {reciter_id}/{SSS}{AAA}.mp3
insert into storage.buckets (id, name, public)
values ('reciter-audio', 'reciter-audio', false)
on conflict (id) do nothing;

create policy "audio of enabled reciters is readable" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'reciter-audio'
    and exists (
      select 1 from quran.reciters r
      where r.id = (storage.foldername(name))[1] and r.enabled
    )
  );
