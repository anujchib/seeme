import { profile } from '../content'

export default function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="mx-auto w-full max-w-[1440px] px-6 pb-20 pt-16 md:px-16 md:pb-28 md:pt-24">
      <h1
        id="hero-title"
        className="max-w-[16ch] text-[clamp(3rem,8vw,7.5rem)] leading-[1.0]"
      >
        {profile.headline}
      </h1>
      <p className="lead mt-8 text-ink-2">{profile.intro}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <a
          href="#work"
          className="rounded-[10px] border border-ink bg-ink px-5 py-3 font-semibold text-paper no-underline transition-colors duration-[var(--dur-micro)] hover:bg-ink-2"
        >
          See my work
        </a>
        <a
          href="#contact"
          className="rounded-[10px] border border-rule bg-paper-2 px-5 py-3 font-semibold text-ink no-underline transition-colors duration-[var(--dur-micro)] hover:border-ink"
        >
          Get in touch
        </a>
      </div>
    </section>
  )
}
