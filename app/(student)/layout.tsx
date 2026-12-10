import { Suspense } from "react";
import { RoleShell, ShellFallback } from "@/components/role-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <RoleShell roles={["student"]}>{children}</RoleShell>
    </Suspense>
  );
}
