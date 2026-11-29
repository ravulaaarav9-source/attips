import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { StickyCartBar } from "@/components/StickyCartBar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "ATTIPS — Everything at Your Fingertips",
  description:
    "Order fresh vegetables, groceries, meats, everyday essentials, and local cabs in seconds with ATTIPS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#F4F6FB] text-[#1A1D21] selection:bg-[#3B006B] selection:text-white">
        <StoreProvider>
          <Navbar />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <StickyCartBar />
          <Footer />
          <FloatingWhatsApp />
        </StoreProvider>
      </body>
    </html>
  );
}
