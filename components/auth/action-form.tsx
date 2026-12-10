"use client";

import { createContext, useActionState, useContext, useId } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/auth/actions";

type Props = {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  children: React.ReactNode;
  /** لما الفورم ينجح ويطلع رسالة (زي "افتح بريدك")، بنخفي الحقول */
  hideOnNotice?: boolean;
  className?: string;
};

const ValuesContext = createContext<Record<string, string> | undefined>(undefined);

/** فورم بيبعت Server Action ويعرض رسالة الخطأ أو النجاح تحته. */
export function ActionForm({ action, submitLabel, children, hideOnNotice = false, className }: Props) {
  const [state, formAction] = useActionState(action, null);

  if (hideOnNotice && state?.notice) {
    return (
      <p role="status" className="rounded-lg border border-primary/40 bg-primary/10 p-4 leading-relaxed">
        {state.notice}
      </p>
    );
  }

  return (
    <form action={formAction} className={className ?? "flex flex-col gap-4"} noValidate>
      <ValuesContext value={state?.values}>{children}</ValuesContext>
      {state?.error && (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">
          {state.error}
        </p>
      )}
      {state?.notice && (
        <p role="status" className="text-sm text-primary">
          {state.notice}
        </p>
      )}
      <SubmitButton label={submitLabel} />
    </form>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-primary px-5 py-2.5 font-medium text-background disabled:opacity-60"
    >
      {pending ? "جارٍ الإرسال…" : label}
    </button>
  );
}

type FieldProps = {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  hint?: string;
};

export function Field({ name, label, type = "text", autoComplete, hint }: FieldProps) {
  const id = `${useId()}-${name}`;
  const values = useContext(ValuesContext);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        defaultValue={type === "password" ? undefined : values?.[name]}
        dir={type === "text" ? undefined : "ltr"}
        className="rounded-lg border border-current/25 bg-transparent px-3 py-2 text-start outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
      />
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}
