import { Photo } from './Icons'

/** A small real ball of yarn; its strand is the page thread (see Thread.tsx). */
export default function YarnStage() {
  return (
    <div className="hero-yarn" id="yarn-stage">
      <Photo src="/images/yarn.webp" alt="A ball of dusty pink yarn" eager width={480} height={489} />
    </div>
  )
}
