import { useEffect, useState } from 'react'

export function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && setReady(true))
    return () => { live = false }
  }, [])
  return ready
}
