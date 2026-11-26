import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Todos nuestros cursos – Universidad IINICIA | Instituto de Innovación y Ciencias Aplicadas",
  description: "Tu formación IINICIA hoy. Impulsa tu carrera con educación digital de calidad.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="h-full antialiased scroll-smooth">
      <body className="min-h-full flex flex-col font-sans bg-white text-slate-900 selection:bg-[#0066ff] selection:text-white">
        {children}
      </body>
    </html>
  );
}
