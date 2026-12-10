import Link from "next/link";
import { Suspense } from "react";
import { signOut, signUpWithInvite } from "@/app/auth/actions";
import { ActionForm, Field } from "@/components/auth/action-form";
import { getSessionProfile, ROLE_LABEL } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { acceptInvite } from "./actions";

export const metadata = { title: "الانضمام بدعوة" };

export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-bold">الانضمام بدعوة</h1>
      <Suspense fallback={<p className="text-muted">جارٍ التحميل…</p>}>
        {params.then(({ code }) => (
          <JoinContent code={decodeURIComponent(code)} />
        ))}
      </Suspense>
    </main>
  );
}

async function JoinContent({ code }: { code: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_preview", { p_code: code });
  const invite = data?.[0];

  if (!invite?.valid) {
    return (
      <p role="alert" className="leading-relaxed">
        هذه الدعوة غير صالحة، أو استُخدمت، أو انتهت صلاحيتها. اطلب من المحفظ دعوة جديدة.
      </p>
    );
  }

  const isParent = invite.kind === "parent";
  const me = await getSessionProfile();

  return (
    <>
      <p className="leading-relaxed" data-testid="invite-summary">
        {isParent ? (
          <>
            دعاك المحفظ <strong>{invite.teacher_name}</strong> لمتابعة الطالب <strong>{invite.student_name}</strong>{" "}
            كولي أمر.
          </>
        ) : (
          <>
            دعاك المحفظ <strong>{invite.teacher_name}</strong> للانضمام إلى طلابه.
          </>
        )}
      </p>

      {me ? (
        me.role === invite.kind ? (
          <ActionForm action={acceptInvite} submitLabel="قبول الدعوة">
            <input type="hidden" name="code" value={code} />
            <p>
              أنت داخل باسم <strong>{me.fullName}</strong>.
            </p>
            {isParent && <ConsentCheckbox studentName={invite.student_name ?? ""} />}
          </ActionForm>
        ) : (
          <div className="flex flex-col gap-3">
            <p role="alert">
              هذه الدعوة لحساب {ROLE_LABEL[invite.kind]}، وأنت داخل بحساب {ROLE_LABEL[me.role]}. اخرج وادخل بالحساب
              المناسب، أو أنشئ حسابًا جديدًا.
            </p>
            <form action={signOut}>
              <button type="submit" className="text-primary underline underline-offset-4">
                خروج
              </button>
            </form>
          </div>
        )
      ) : (
        <>
          <ActionForm action={signUpWithInvite} submitLabel="إنشاء الحساب" hideOnNotice>
            <input type="hidden" name="code" value={code} />
            <Field name="full_name" label={isParent ? "اسم ولي الأمر" : "اسم الطالب الكامل"} autoComplete="name" />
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
            <Link
              href={`/login?next=${encodeURIComponent(`/join/${code}`)}`}
              className="text-primary underline underline-offset-4"
            >
              سجّل الدخول ثم اقبل الدعوة
            </Link>
          </p>
        </>
      )}
    </>
  );
}

function ConsentCheckbox({ studentName }: { studentName: string }) {
  return (
    <label className="flex items-start gap-2 leading-relaxed">
      <input type="checkbox" name="consent" required className="mt-1.5 size-4" />
      <span>
        أوافق على أن يسجّل <strong>{studentName}</strong> تسميعه بصوته في التطبيق، وأن يستمع إليه المحفظ.
      </span>
    </label>
  );
}
