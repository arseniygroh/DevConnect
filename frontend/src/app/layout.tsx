import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import AppShell from "@/components/AppShell/AppShell";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

export const metadata: Metadata = {
  title: "DevConnect",
  description: "Platform that unites developers around the world",
};

const queryClient = new QueryClient()

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <AppShell>
            <QueryClientProvider client={queryClient}>
              {children}
            </QueryClientProvider>
          </AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
