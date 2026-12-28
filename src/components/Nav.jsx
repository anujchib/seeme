import { profile } from '../content'

const links = [
  { href: '#work', label: 'Work' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

export default function Nav() {
  return (
    <header className="sticky top-0 z-[var(--z-sticky-nav)] border-b border-rule bg-paper">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-6 py-2 md:gap-8 md:px-16 md:py-4">
        <a href="#top" className="min-w-0 truncate py-2 font-display font-bold no-underline md:text-lg">
          {profile.name}
        </a>
        <nav aria-label="Main" className="flex shrink-0 gap-4 text-sm md:gap-6 md:text-base">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="link-quiet py-3 no-underline md:py-2">
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
