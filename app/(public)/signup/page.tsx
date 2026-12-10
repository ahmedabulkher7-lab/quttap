import Link from "next/link";
import { signUpTeacher } from "@/app/auth/actions";
import { ActionForm, Field } from "@/components/auth/action-form";

export const metadata = { title: "تسجيل محفظ" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-bold">تسجيل محفظ جديد</h1>
      <p className="leading-relaxed text-muted">
        يبدأ حسابك بتجربة مجانية لمدة 14 يومًا. بعدها يفعّل الأدمن اشتراكك.
      </p>
      <ActionForm action={signUpTeacher} submitLabel="إنشاء الحساب" hideOnNotice>
        <Field name="full_name" label="الاسم الكامل" autoComplete="name" />
        <Field name="email" label="البريد الإلكتروني" type="email" autoComplete="email" />
        <Field
          name="password"
          label="كلمة المرور"
          type="password"
          autoComplete="new-password"
          hint="8 أحرف على الأقل."
        />
      </ActionForm>
      <p className="text-muted">
        عندك حساب؟{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">
          سجّل الدخول
        </Link>
      </p>
    </main>
  );
}
