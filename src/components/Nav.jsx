import { profile } from '../content'

const links = [
  { href: '#work', label: 'Work' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

export default function Nav() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-4 md:px-16">
        <a href="#top" className="font-display text-lg font-bold no-underline">
          {profile.name}
        </a>
        <nav aria-label="Main" className="flex gap-6">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="link-quiet py-2 no-underline">
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
