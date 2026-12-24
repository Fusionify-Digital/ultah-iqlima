// One continuous pastel sky behind every stage, so scenes melt into each other.
// The tint follows the story: pink morning, peach candlelight, lilac evening.
const TINTS = { opening: 'pink', cake: 'peach', memories: 'pink', reasons: 'lilac', letter: 'lilac' }

function Cloud({ className }) {
  return (
    <svg className={`sky__cloud ${className}`} viewBox="0 0 320 150">
      <g fill="#fff">
        <ellipse cx="160" cy="112" rx="150" ry="34" />
        <circle cx="96" cy="84" r="44" />
        <circle cx="160" cy="62" r="56" />
        <circle cx="226" cy="86" r="42" />
      </g>
    </svg>
  )
}

export default function DreamSky({ stage }) {
  const tint = TINTS[stage]
  return (
    <div className="sky" aria-hidden="true">
      <div className={`sky__tint sky__tint--peach${tint === 'peach' ? ' is-on' : ''}`} />
      <div className={`sky__tint sky__tint--lilac${tint === 'lilac' ? ' is-on' : ''}`} />
      <Cloud className="sky__cloud--1" />
      <Cloud className="sky__cloud--2" />
      <Cloud className="sky__cloud--3" />
      <Cloud className="sky__cloud--4" />
    </div>
  )
}
