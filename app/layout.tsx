import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Academic Paper Translator Lite",
  description: "영어 논문 PDF를 한국어 PDF로 번역합니다."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
