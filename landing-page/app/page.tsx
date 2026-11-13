import { Header } from "@/components/header"
import { Hero } from "@/components/hero"

export default function Home() {
  return (
    <main className="h-dvh overflow-hidden bg-[#070809]">
      <section
        id="overview"
        className="relative h-full w-full overflow-hidden bg-[#070809] text-white"
      >
        <Header />
        <Hero />
      </section>
    </main>
  )
}
