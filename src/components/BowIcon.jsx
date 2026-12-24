export default function BowIcon({ className = '' }) {
  return (
    <svg className={`bow-icon ${className}`} viewBox="0 0 120 84" aria-hidden="true">
      <g fill="#ffa9c4">
        <path d="M54 42 C 44 56, 34 70, 24 80 L 38 77 L 44 84 C 52 70, 58 56, 62 44 Z" />
        <path d="M66 42 C 76 56, 86 70, 96 80 L 82 77 L 76 84 C 68 70, 62 56, 58 44 Z" />
      </g>
      <g fill="#ffc4d7">
        <path d="M58 34 C 42 10, 16 2, 8 12 C 1 22, 1 46, 9 55 C 18 64, 44 54, 58 40 Z" />
        <path d="M62 34 C 78 10, 104 2, 112 12 C 119 22, 119 46, 111 55 C 102 64, 76 54, 62 40 Z" />
      </g>
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.75">
        <path d="M18 20 C 26 18, 36 23, 44 30" />
        <path d="M102 20 C 94 18, 84 23, 76 30" />
      </g>
      <rect x="49" y="26" width="22" height="24" rx="10" fill="#ff8fb3" />
    </svg>
  )
}
