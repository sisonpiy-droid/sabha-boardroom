import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sabha: a boardroom for your hardest business decision",
  description:
    "Six operators and investors debate your decision in their own voices, a Contrarian attacks the winner, and you get a scored verdict with next steps. AI simulations built from public work.",
  openGraph: {
    title: "Sabha: a boardroom for your hardest business decision",
    description: "Six minds, one Contrarian, three rounds. A verdict no single chatbot would give you.",
    type: "website",
  },
};
export const viewport = { themeColor: "#f7f4ee" };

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
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#f7f4ee] antialiased selection:bg-[#ff7a59]/30">
        {children}
      </body>
    </html>
  );
}
