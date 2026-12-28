import { contact, profile } from '../content'

export default function Contact() {
  return (
    <footer id="contact" aria-labelledby="contact-title" data-dots-ink className="relative text-paper">
      <div className="absolute inset-0 -z-20 bg-ink" />
      <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-6 py-20 md:px-16 md:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
        <div>
          <h2 id="contact-title" className="max-w-[16ch] text-[length:var(--text-display-s)]">
            Let us build something together.
          </h2>
          <p className="lead mt-6 text-paper-3">{contact.line}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}`}
              data-dots-open
              className="rounded-[10px] border border-paper bg-paper px-5 py-3 font-semibold text-ink no-underline transition-colors duration-[var(--dur-micro)] hover:bg-paper-3"
            >
              {profile.email}
            </a>
            <a
              href={profile.github}
              className="rounded-[10px] border border-paper-3 px-5 py-3 font-semibold text-paper no-underline transition-colors duration-[var(--dur-micro)] hover:border-paper"
            >
              GitHub
            </a>
            <a
              href={profile.linkedin}
              className="rounded-[10px] border border-paper-3 px-5 py-3 font-semibold text-paper no-underline transition-colors duration-[var(--dur-micro)] hover:border-paper"
            >
              LinkedIn
            </a>
          </div>
        </div>
        <div data-dots="envelope" aria-hidden="true" className="dot-slot h-80 lg:h-auto lg:min-h-80" />
        <p className="text-sm lg:col-span-2 text-paper-3">Copyright [YEAR] {profile.name}</p>
      </div>
    </footer>
  )
}
