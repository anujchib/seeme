import { about } from '../content'

function RuledList({ title, children }) {
  return (
    <div>
      <h3 className="mb-4 text-[length:var(--text-lead)]">{title}</h3>
      <ul className="m-0 list-none border-t border-ink p-0">{children}</ul>
    </div>
  )
}

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="border-t border-rule">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-16 px-6 py-20 md:px-16 md:py-28 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <h2 id="about-title">About</h2>
          {about.paragraphs.map((text) => (
            <p key={text} className="lead text-ink-2">
              {text}
            </p>
          ))}
          <div data-dots="cloud" aria-hidden="true" className="dot-slot min-h-64 lg:flex-1" />
        </div>

        <div className="flex flex-col gap-12">
          <RuledList title="Skills">
            {about.skills.map((skill, i) => (
              <li key={i} className="border-b border-rule py-3 font-semibold">
                {skill}
              </li>
            ))}
          </RuledList>

          <RuledList title="Education and experience">
            {about.timeline.map((item) => (
              <li key={item.title} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-rule py-4">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted">{item.detail}</p>
                </div>
                <p className="num text-sm text-muted">{item.years}</p>
              </li>
            ))}
          </RuledList>
        </div>
      </div>
    </section>
  )
}
