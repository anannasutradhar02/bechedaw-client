import "./globals.css";
import Navbar from "@/components/Navbar";
import AiAssistantWidget from "@/components/AiAssistantWidget";

export const metadata = {
  title: "Bechedaw — Pre-Owned Marketplace",
  description:
    "Buy, sell, and manage verified second-hand listings with AI assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main>{children}</main>
        <AiAssistantWidget />
      </body>
    </html>
  );
}