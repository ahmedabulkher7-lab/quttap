import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { requireRole, ROLE_LABEL, type Role } from "@/lib/auth/session";

const NAV: Record<Role, { href: string; label: string }[]> = {
  teacher: [
    { href: "/teacher", label: "الرئيسية" },
    { href: "/teacher/students", label: "الطلاب" },
    { href: "/mushaf/1", label: "المصحف" },
  ],
  student: [
    { href: "/student", label: "الرئيسية" },
    { href: "/mushaf/1", label: "المصحف" },
  ],
  parent: [{ href: "/parent", label: "الرئيسية" }],
  admin: [{ href: "/admin/teachers", label: "المحفظون" }],
};

/** غلاف شاشات كل دور: بيتأكد من الدخول والدور على السيرفر، ويعرض الشريط العلوي. */
export async function RoleShell({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const me = await requireRole(...roles);
  return (
    <>
      <header className="border-b border-current/10">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
          <nav aria-label="القائمة" className="flex flex-wrap gap-4">
            {NAV[me.role].map((item) => (
              <Link key={item.href} href={item.href} className="font-medium hover:text-primary">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3 text-sm">
            <span data-testid="current-user">
              {me.fullName} <span className="text-muted">({ROLE_LABEL[me.role]})</span>
            </span>
            <form action={signOut}>
              <button type="submit" className="text-primary underline underline-offset-4">
                خروج
              </button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}

export function ShellFallback() {
  return <p className="mx-auto w-full max-w-4xl px-6 py-12 text-muted">جارٍ التحميل…</p>;
}
