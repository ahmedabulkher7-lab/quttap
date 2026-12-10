import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

// خط الواجهة (رخصة SIL OFL).
const uiFont = IBM_Plex_Sans_Arabic({
  variable: "--font-ui",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

// خط النص القرآني بس: Amiri Quran 1.003 (SIL OFL 1.1). المصدر والرخصة في app/fonts/amiri-quran/.
const quranFont = localFont({
  src: "./fonts/amiri-quran/AmiriQuran.ttf",
  variable: "--font-quran-face",
  display: "swap",
  preload: false,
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
    <html lang="ar" dir="rtl" className={`${uiFont.variable} ${quranFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
