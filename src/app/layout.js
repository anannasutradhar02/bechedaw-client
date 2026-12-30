import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import AiAssistantWidget from "@/components/AiAssistantWidget";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Bechedaw | Pre-Owned Marketplace",
  description: "Buy and sell verified pre-owned items across Bangladesh.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <AiAssistantWidget />
        </ToastProvider>
      </body>
    </html>
  );
}