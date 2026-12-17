import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import Header from "@/components/Header/Header";
import AppShell from "@/components/AppShell/AppShell";

export const metadata: Metadata = {
  title: "DevConnect",
  description: "Platform that unites developers around the world",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AppShell>
            <Header />
            {children}
          </AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
