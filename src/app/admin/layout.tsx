import type { Metadata } from "next";
import HtmlShell from "@/components/HtmlShell";

export const metadata: Metadata = {
  title: "Panel de Nahtivo",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <HtmlShell lang="es">{children}</HtmlShell>;
}
