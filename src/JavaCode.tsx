import { memo, type Ref } from 'react'
import Prism from 'prismjs'
import 'prismjs/components/prism-java'

export const JavaCode = memo(function JavaCode({ children, ref }: { children: string; ref?: Ref<HTMLElement> }) {
  const html = Prism.highlight(children, Prism.languages.java, 'java')
  return <code className="java" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
})
