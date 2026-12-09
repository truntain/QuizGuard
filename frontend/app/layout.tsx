import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: 'QuizGuard – Thi trắc nghiệm trực tuyến & Giám sát chống gian lận',
  description:
    'Hệ thống tạo đề thi trắc nghiệm tự động bằng AI từ tài liệu bài giảng và tổ chức phòng thi trực tuyến có giám sát hành vi theo thời gian thực.',
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
