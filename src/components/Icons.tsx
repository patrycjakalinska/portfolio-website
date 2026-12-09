export function Spark({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 60 60" fill="none" aria-hidden="true"><path d="M30 2c0 19-9 28-28 28 19 0 28 9 28 28 0-19 9-28 28-28C39 30 30 21 30 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
}
export function Arrow({ className = '' }: { className?: string }) {
  return <svg className={className} aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"><path d="M5 19 19 5M6 5h13v13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
}
export function Label({ children }: { children: React.ReactNode }) {
  return <span className="section-label">{children}</span>
}
export function Photo({ src, alt, className = '', eager = false, width, height }: { src: string; alt: string; className?: string; eager?: boolean; width?: number; height?: number }) {
  return <img className={className} src={src} alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" />
}
