import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

export const metadata: Metadata = {
  title: "Página no encontrada",
  description:
    "Estás fuera de juego. La página que buscas no existe en Liga Femenina de Colombia. El enlace cambió, la dirección es incorrecta o la página fue eliminada.",
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#190f20] px-5 text-center font-sans text-[#fff9ef]">
      <p className="font-mono text-sm uppercase tracking-widest text-[#d6ff53]">Liga Femenina de Colombia</p>
      <p className="my-6 -skew-x-12 text-[clamp(7rem,24vw,17rem)] leading-none font-black tracking-tighter text-[#ff80cd]">404</p>
      <h1 className="text-4xl font-black tracking-tight uppercase italic">Fuera de juego</h1>
      <p className="mt-4 max-w-sm">La página que buscas no existe. Es posible que haya cambiado de dirección.</p>
      <Link href="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#d6ff53] px-5 py-3 font-bold text-[#190f20] hover:bg-[#fff9ef]">
        <ArrowLeft size={18} aria-hidden="true" />
        Volver al inicio
      </Link>
    </main>
  )
}
