import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Agent OS", description: "Live dashboard" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="min-h-screen font-mono">{children}</body></html>;
}
