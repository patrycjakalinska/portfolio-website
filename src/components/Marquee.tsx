export default function Marquee() {
  return (
    <div className="marquee" role="img" aria-label="Code, knit, crochet, draw">
      <div className="marquee-track" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <span key={i}>CODE <b>✦</b> KNIT <b>✦</b> CROCHET <b>✦</b> DRAW <b>✦</b>&nbsp;</span>)}
      </div>
    </div>
  )
}
