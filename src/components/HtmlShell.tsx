import type { Locale } from "@/lib/i18n/config";
import { fontVariables } from "@/lib/fonts";
import "@/app/globals.css";

// The <html> and <body> shared by the root layouts: the public site needs its
// own so that <html lang> can follow the locale in the URL.
export default function HtmlShell({
  lang,
  children,
}: {
  lang: Locale;
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-bosque">
        {children}
      </body>
    </html>
  );
}
