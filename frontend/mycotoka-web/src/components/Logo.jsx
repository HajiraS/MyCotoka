export default function Logo({ size = 38 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#1F7F7B" />
      <path d="M24.5 12.5a8 8 0 1 0 0 11" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="25" cy="18" r="2.2" fill="#fff" />
    </svg>
  )
}
