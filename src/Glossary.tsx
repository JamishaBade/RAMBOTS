import { useState } from 'react'
import { Search } from 'lucide-react'
import { allLessons } from './courses'
import { terms } from './terms'
import { matches } from './Workspace'

export default function Glossary({ route }: { route: string }) {
  const target = terms.find(term => term.id === route.split('/')[1])
  const [query, setQuery] = useState(target?.name ?? '')
  const filtered = terms.filter(t => matches(query, t.name, t.meaning, ...t.aliases))
    .sort((a, b) => Number(b.name.toLowerCase() === query.toLowerCase()) - Number(a.name.toLowerCase() === query.toLowerCase()))
  return <section className="collection dictionary">
    <h1>Glossary</h1>
    <p>Look up a robot term or select a dotted word in any lesson to see its meaning.</p>
    <label className="filter"><Search /><input type="search" value={query} onChange={e => setQuery(e.target.value)}
      placeholder="Try CAN bus or subsystem…" aria-label="Search glossary" /></label>
    <div className="row">
      <span role="status">{filtered.length} {filtered.length === 1 ? 'term' : 'terms'}</span>
      {query && <button onClick={() => {
        if (target) location.replace('#glossary')
        setQuery('')
      }}>Show all</button>}
    </div>
    {filtered.map(({name, id, lesson, meaning}) => <section key={id}>
      <h2>{name}</h2>
      <div><p>{meaning}</p>
        <a href={'#' + lesson}>{allLessons.find(l => l.id === lesson)?.title} →</a>
      </div>
    </section>)}
    {!filtered.length && <p>Try a shorter word or search the lessons for more detail.</p>}
  </section>
}
