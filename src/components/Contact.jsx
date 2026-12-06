import { contact, profile } from '../content'

export default function Contact() {
  return (
    <footer id="contact" aria-labelledby="contact-title" className="bg-ink text-paper">
      <div className="mx-auto w-full max-w-[1440px] px-6 py-20 md:px-16 md:py-28">
        <h2 id="contact-title" className="max-w-[16ch] text-[length:var(--text-display-s)]">
          Let us build something together.
        </h2>
        <p className="lead mt-6 text-paper-3">{contact.line}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href={`mailto:${profile.email}`}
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
        <p className="mt-20 text-sm text-paper-3">Copyright [YEAR] {profile.name}</p>
      </div>
    </footer>
  )
}
