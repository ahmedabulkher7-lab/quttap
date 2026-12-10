// يحوّل حساب موجود لأدمن. ده الطريق الوحيد لعمل أدمن (التطبيق مبيعملش أدمن خالص).
// الاستخدام: npm run admin:grant -- someone@example.com
// قاعدة البيانات من SUPABASE_DB_URL (الافتراضي: Supabase المحلي).
import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("الاستخدام: npm run admin:grant -- email@example.com");
  process.exit(1);
}

async function main(email: string) {
  const db = new pg.Client({
    connectionString:
      process.env.SUPABASE_DB_URL ??
      "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  });
  await db.connect();
  try {
    const { rows } = await db.query<{
      id: string;
      full_name: string;
      old_role: string;
    }>(
      `update public.profiles p set role = 'admin'
     from auth.users u, (select id, role as old_role from public.profiles) old
     where u.id = p.id and old.id = p.id and lower(u.email) = $1
     returning p.id, p.full_name, old.old_role`,
      [email],
    );
    if (rows.length === 0) {
      console.error(
        `مفيش حساب بالبريد ${email}. لازم الحساب يتعمل ويتأكد الأول.`,
      );
      process.exitCode = 1;
    } else {
      const r = rows[0]!;
      console.log(
        `تم: ${r.full_name} (${email}) بقى أدمن (كان ${r.old_role}).`,
      );
    }
  } finally {
    await db.end();
  }
}

main(email).catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
