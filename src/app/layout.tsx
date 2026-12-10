import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sabha — Indian Founder Strategy Boardroom",
  description:
    "Six builders and a Contrarian, each debating in their own voice debate your high-stakes business decision across three structured rounds, enforce deterministic ruin-risk guardrails, and issue an auditable board resolution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#c25934]/20 selection:text-[#191714]">
        {children}
      </body>
    </html>
  );
}
