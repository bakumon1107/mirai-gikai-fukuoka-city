import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { AuthGate } from "@/components/layouts/auth-gate";
import { SiteShell } from "@/components/layouts/site-shell";

export default function MainGroupLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <>
      <AuthGate />
      <SiteShell header={<Header />}>{children}</SiteShell>
    </>
  );
}
