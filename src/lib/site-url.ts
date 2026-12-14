function parseUrl(raw: string | undefined): URL | null {
  if (!raw) return null
  try {
    return new URL(raw)
  } catch {
    return null
  }
}

function getAllowedHosts(): Set<string> {
  const hosts = new Set<string>()

  const configured = parseUrl(process.env.NEXT_PUBLIC_SITE_URL)
  if (configured) hosts.add(configured.host)

  const figmaUrl = parseUrl(process.env.FIGMA_PUBLIC_URL)
  if (figmaUrl) hosts.add(figmaUrl.host)

  if (process.env.VERCEL_URL) {
    hosts.add(process.env.VERCEL_URL)
  }

  if (process.env.NODE_ENV !== 'production') {
    hosts.add('localhost:3000')
    hosts.add('127.0.0.1:3000')
  }

  return hosts
}

/**
 * Resolves a trusted base URL from allowlisted origins/hosts to prevent
 * Host-header or Origin spoofing in auth redirect links.
 */
export function resolveTrustedSiteUrl(candidates: {
  originHeader?: string | null
  forwardedHost?: string | null
  forwardedProto?: string | null
  hostHeader?: string | null
  requestOrigin?: string | null
}): string {
  const allowedHosts = getAllowedHosts()

  const originUrl = parseUrl(candidates.originHeader ?? undefined)
  if (originUrl && allowedHosts.has(originUrl.host)) {
    return originUrl.origin
  }

  const candidateHost = candidates.forwardedHost || candidates.hostHeader
  if (candidateHost && allowedHosts.has(candidateHost)) {
    const isLocal =
      candidateHost.startsWith('localhost') || candidateHost.startsWith('127.0.0.1')
    const proto =
      candidates.forwardedProto === 'http' || candidates.forwardedProto === 'https'
        ? candidates.forwardedProto
        : isLocal
          ? 'http'
          : 'https'
    return `${proto}://${candidateHost}`
  }

  const reqOriginUrl = parseUrl(candidates.requestOrigin ?? undefined)
  if (reqOriginUrl && allowedHosts.has(reqOriginUrl.host)) {
    return reqOriginUrl.origin
  }

  return parseUrl(process.env.NEXT_PUBLIC_SITE_URL)?.origin || 'http://localhost:3000'
}
