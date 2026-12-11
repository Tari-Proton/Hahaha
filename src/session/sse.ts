export interface ParsedSSE {
  dataLines: string[]
  rest: string
}

export function parseSSEBuffer(buffer: string): ParsedSSE {
  const dataLines: string[] = []
  let rest = buffer
  for (;;) {
    const nl = rest.indexOf('\n')
    if (nl === -1) break
    let line = rest.slice(0, nl)
    rest = rest.slice(nl + 1)
    if (line.endsWith('\r')) line = line.slice(0, -1)
    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''))
    }
  }
  return { dataLines, rest }
}

export function extractDeltaContent(data: string): string {
  if (data === '[DONE]') return ''
  try {
    const json = JSON.parse(data) as {
      choices?: { delta?: { content?: string | null } }[]
    }
    return json.choices?.[0]?.delta?.content ?? ''
  } catch {
    return ''
  }
}
