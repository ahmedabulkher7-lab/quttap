import Link from "next/link";
import { Suspense } from "react";
import { sendMagicLink, signInWithPassword } from "@/app/auth/actions";
import { ActionForm, Field } from "@/components/auth/action-form";
import { safeNextPath } from "@/lib/auth/session";

export const metadata = { title: "الدخول" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-6 py-12">
      <h1 className="text-2xl font-bold">الدخول</h1>
      <Suspense>
        <LoginForms searchParams={searchParams} />
      </Suspense>
      <p className="text-muted">
        محفظ جديد؟{" "}
        <Link href="/signup" className="text-primary underline underline-offset-4">
          سجّل حسابك
        </Link>
        . الطلاب وأولياء الأمور ينضمون برابط الدعوة من المحفظ.
      </p>
    </main>
  );
}

async function LoginForms({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(params.next) ?? "";
  const linkError = params.error === "link";

  return (
    <>
      {linkError && (
        <p role="alert" className="rounded-lg border border-red-600/40 p-3 text-red-700 dark:text-red-400">
          الرابط غير صالح أو انتهت صلاحيته. سجّل الدخول، أو اطلب رابطًا جديدًا.
        </p>
      )}
      <ActionForm action={signInWithPassword} submitLabel="دخول">
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="البريد الإلكتروني" type="email" autoComplete="email" />
        <Field name="password" label="كلمة المرور" type="password" autoComplete="current-password" />
      </ActionForm>

      <section className="flex flex-col gap-3 border-t border-current/15 pt-6">
        <h2 className="font-bold">أو ادخل برابط على بريدك</h2>
        <ActionForm action={sendMagicLink} submitLabel="أرسل رابط الدخول">
          <Field name="email" label="البريد الإلكتروني" type="email" autoComplete="email" />
        </ActionForm>
      </section>
    </>
  );
}
