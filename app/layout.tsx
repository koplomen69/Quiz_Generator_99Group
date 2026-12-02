import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "99.co Property Quiz Builder",
  description:
    "Generate bilingual (English / Bahasa Indonesia) property industry quizzes for 99 Group employees using AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
