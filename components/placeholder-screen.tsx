import Link from "next/link";

type PlaceholderScreenProps = {
  title: string;
  description: string;
};

/** شاشة مؤقتة للمسارات التي لم تُبنَ بعد. */
export function PlaceholderScreen({ title, description }: PlaceholderScreenProps) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted">{description}</p>
      <Link href="/" className="text-primary underline underline-offset-4">
        العودة إلى الصفحة الرئيسية
      </Link>
    </main>
  );
}
