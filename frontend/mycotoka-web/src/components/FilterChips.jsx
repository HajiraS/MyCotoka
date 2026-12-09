// options: [{ key, label }]   tone="teal" gives the selected chip teal text (Devices page).
export default function FilterChips({ options, value, onChange, tone }) {
  return (
    <div className="chips" role="group" aria-label="Filter">
      {options.map((o) => {
        const on = value === o.key
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={on}
            className={`p r chip${on ? ' on' : ''}${tone === 'teal' ? ' teal' : ''}`}
            onClick={() => onChange(o.key)}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
