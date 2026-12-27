import "./globals.css";
import Navbar from "@/components/Navbar";
import AiAssistantWidget from "@/components/AiAssistantWidget";

export const metadata = {
  title: "Bechedaw.com — Community Buy & Sell Marketplace",
  description: "Pre-owned marketplace with RBAC, Stripe, AI Assistant, and Analytics",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <Navbar />
        {children}
        <AiAssistantWidget />
      </body>
    </html>
  );
}