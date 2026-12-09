import { Photo, Spark } from './Icons'

export default function Phone({ image }: { image: string }) {
  return (
    <div className="phone-stage" aria-hidden="true">
      <Spark className="phone-spark" />
      <div className="phone">
        <div className="phone-notch" /><span className="phone-time">9:41</span>
        <strong>loop & purl<span> ✿</span></strong>
        <div className="phone-photo"><Photo src={image} alt="" width={140} height={81} /></div>
        <div className="phone-progress"><b>Sunday Scarf</b><span>ROW 24 / 60</span><i /></div>
        <div className="phone-controls">− <b>24</b> +</div>
      </div>
      <span className="phone-note">a little progress<br />is still progress ↗</span>
    </div>
  )
}
