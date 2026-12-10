import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

// خط الواجهة فقط (رخصة SIL OFL). خط المصحف يُضاف في المرحلة 1 بعد مراجعة رخصته.
const uiFont = IBM_Plex_Sans_Arabic({
  variable: "--font-ui",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "تطبيق التحفيظ",
  description: "منصة للمحفظين وطلابهم: تسميع، وتصحيح على مستوى الكلمة.",
};

export const viewport: Viewport = {
  themeColor: "#0f5132",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${uiFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
