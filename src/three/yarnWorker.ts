import { buildYarn, type BuildOpts } from './yarnBuild'

self.onmessage = (e: MessageEvent<BuildOpts>) => {
  const d = buildYarn(e.data)
  ;(self as unknown as Worker).postMessage(d, [d.pos.buffer, d.nrm.buffer, d.col.buffer, d.uv.buffer, d.idx.buffer, d.fibre.buffer, d.fibreCol.buffer])
}
