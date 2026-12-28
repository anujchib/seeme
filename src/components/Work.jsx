import { useState } from 'react'
import { filters, projects } from '../content'

function FilterTag({ label, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        'rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-[var(--dur-micro)] ' +
        (active
          ? 'bg-ink text-paper'
          : 'bg-transparent text-muted shadow-[inset_0_0_0_1px_var(--color-rule)] hover:text-ink')
      }
    >
      {label}
    </button>
  )
}

// Three columns only when they fill evenly; otherwise two, so no row is left mostly empty.
const columns = projects.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
const plateHeight = projects.length % 3 === 0 ? '' : ' lg:h-64'

export default function Work() {
  const [active, setActive] = useState('All')
  const visible = active === 'All' ? projects : projects.filter((p) => p.type === active)

  return (
    <section id="work" aria-labelledby="work-title" className="border-t border-ink">
      <div className="mx-auto w-full max-w-[1440px] px-6 py-20 md:px-16 md:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="work-title">Selected work</h2>
          <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <FilterTag key={f} label={f} active={active === f} onClick={() => setActive(f)} />
            ))}
          </div>
        </div>

        <ul key={active} className={'mt-12 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 ' + columns}>
          {visible.map((project) => (
            <li key={project.title} className="card-in">
              <a
                href={project.href}
                data-dots-card
                className="group flex h-full flex-col overflow-hidden rounded-card border border-rule no-underline transition-colors duration-[var(--dur-short)] hover:border-ink"
              >
                <div
                  data-dots="plate"
                  data-dots-seed={projects.indexOf(project)}
                  aria-hidden="true"
                  className={'dot-plate h-44 shrink-0 md:h-52' + plateHeight}
                />
                <div className="flex flex-1 flex-col gap-4 border-t border-rule bg-paper-2 p-6">
                  <p className="text-sm text-muted">{project.type} projects, {project.year}</p>
                  <h3 className="text-[length:var(--text-title)]">{project.title}</h3>
                  <p className="text-ink-2">{project.summary}</p>
                  <span className="mt-auto pt-4 font-semibold underline decoration-rule underline-offset-4 group-hover:decoration-accent">
                    View project
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
