/* Small hand-drawn bakery doodles around the homepage headline. Decorative only. */

const INK = '#623932'
const RED = '#d12914'
const PINK = '#f2a7c3'
const CRUMB = '#d9a066'

/** A pie with a little steam and a whisk, set after the eyebrow line. */
export function PieWhisk() {
  return (
    <svg className="hero-piewhisk" viewBox="0 0 72 44" aria-hidden="true">
      <path d="M14 8c-2 3 2 4 0 7M20 6c-2 3 2 4 0 7M26 8c-2 3 2 4 0 7" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 26c0-7 9-11 18-11s18 4 18 11z" fill="#e8ad6c" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M11 21l3 3M19 19l2 4M27 19l-1 4M34 21l-3 3" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M2 26h40l-4 9c-1 2-2 3-4 3H10c-2 0-3-1-4-3z" fill={PINK} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M52 30l9-15" stroke={PINK} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M52 30l9-15" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity=".5" />
      <path d="M61 15c-3-6 0-12 5-13 5 1 6 8 1 14M61 15c1-6 4-11 5-13M61 15c4-4 6-9 5-13" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function Cookie() {
  return (
    <svg className="doodle doodle-cookie" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M30 4c8 0 11 4 16 6s10 9 9 18-2 12-7 18-12 9-19 9-15-4-19-10-7-12-5-20 7-14 12-17 7-4 13-4z" fill="#e9b77a" stroke={INK} strokeWidth="2" />
      {[[20, 20], [36, 16], [42, 32], [26, 36], [32, 46], [16, 40], [44, 44]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y}l3-1 2 2-1 3-3 0z`} fill={INK} />
      ))}
    </svg>
  )
}

function Cupcake() {
  return (
    <svg className="doodle doodle-cupcake" viewBox="0 0 50 54" aria-hidden="true">
      <path d="M8 26h34l-5 24H13z" fill={PINK} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 27l2 22M25 27v22M34 27l-2 22" stroke={INK} strokeWidth="1.2" opacity=".55" />
      <path d="M6 27c-3-6 3-10 7-9 0-6 7-9 12-6 4-4 12-2 12 4 5 0 9 5 7 11z" fill="#fffaf6" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="25" cy="9" r="4.5" fill={RED} stroke={INK} strokeWidth="1.5" />
      <path d="M25 5c1-3 3-4 5-4" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function Sparkle({ className }: { className: string }) {
  return (
    <svg className={`doodle ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1c1 6 4 10 11 11-7 1-10 5-11 11-1-6-4-10-11-11 7-1 10-5 11-11z" fill="none" stroke={PINK} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

/** Cookie, cupcake and sparkles floating at the edge of the headline. */
export function HeroDoodles() {
  return (
    <>
      <Cookie />
      <Cupcake />
      <Sparkle className="doodle-spark-a" />
      <Sparkle className="doodle-spark-b" />
      <Sparkle className="doodle-spark-c" />
    </>
  )
}

const crumb = (x: number, y: number, s = 1) =>
  `M${x} ${y}l${4 * s} ${-2 * s} ${3 * s} ${3 * s} ${-1 * s} ${4 * s} ${-4 * s} ${1 * s} ${-3 * s} ${-3 * s}z`

/** A brush-stroke underline broken by a scatter of crumbs, with a thin pink line beneath. */
export function CrumbUnderline() {
  return (
    <svg className="hero-underline" viewBox="0 0 440 48" aria-hidden="true">
      <path d="M8 34C70 27 140 27 196 29" fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round" />
      <path d="M252 28c58-3 112-6 150-6" fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round" />
      <path d="M414 19l18-3" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      <path d="M232 40c50-3 100-4 150-3" fill="none" stroke={PINK} strokeWidth="2" strokeLinecap="round" />
      {[crumb(206, 24), crumb(222, 34, 1.3), crumb(240, 20, 0.8), crumb(214, 42, 0.7), crumb(398, 8, 1.2), crumb(2, 12, 1.1)].map((d) => (
        <path key={d} d={d} fill={CRUMB} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      ))}
      {[[230, 14], [196, 40], [420, 30], [12, 24], [386, 40]].map(([cx, cy]) => (
        <circle key={`${cx}`} cx={cx} cy={cy} r="2" fill={PINK} />
      ))}
    </svg>
  )
}
