import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AiAssistantWidget from "@/components/AiAssistantWidget";

export const metadata = {
  title: "Bechedaw — Pre-Owned Marketplace",
  description:
    "Buy, sell, and manage verified second-hand listings with AI assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <AiAssistantWidget />
      </body>
    </html>
  );
}