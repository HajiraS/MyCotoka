export default function SearchBar({ value, onChange, placeholder, label = 'Search' }) {
  return (
    <form className="sr" role="search" onSubmit={(e) => e.preventDefault()}>
      <input
        type="text"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="submit" className="bt bt-md">
        Search
      </button>
    </form>
  )
}
