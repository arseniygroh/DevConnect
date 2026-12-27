import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import AppShell from "@/components/AppShell/AppShell";
import QueryProvider from "@/providers/QueryProvider";

export const metadata: Metadata = {
  title: "DevConnect",
  description: "Platform that unites developers around the world",
};


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <AuthProvider>
            <AppShell>
              {children}
            </AppShell>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
