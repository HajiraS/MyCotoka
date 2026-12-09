import { cloneElement, useId } from 'react'

// Label + control. The child (an <input> or <select>) gets the generated id.
export default function FormField({ label, hint, children }) {
  const id = useId()
  return (
    <div className="fd">
      <label className="k" htmlFor={id}>
        {label}
      </label>
      {cloneElement(children, { id })}
      {hint && <span className="mu">{hint}</span>}
    </div>
  )
}
