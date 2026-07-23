export const DISCOVERY_EXCLUDED_DOMAINS = [
  "airbnb.com",
  "booking.com",
  "vrbo.com",
  "expedia.com",
  "despegar.com",
  "tripadvisor.com",
  "facebook.com",
  "instagram.com",
  "linkedin.com",
  "youtube.com",
  "tiktok.com",
  "x.com",
  "twitter.com",
  "guesty.com",
  "hostfully.com",
  "lodgify.com",
  "hospitable.com",
  "mercadolibre.com.co",
  "mitula.com",
  "mitula.com.co",
  "trovit.com",
  "trovit.com.co",
  "nuroa.com.co",
  "fincaraiz.com.co",
  "metrocuadrado.com",
  "idealista.com",
  "cozycozy.com",
  "theblueground.com",
] as const

export function discoveryExclusionReason(domain: string): string | null {
  const excluded = DISCOVERY_EXCLUDED_DOMAINS.find(
    (item) =>
      domain === item ||
      domain.endsWith(`.${item}`) ||
      domain === item.replace(/\.com$/, ".com.co") ||
      domain.endsWith(`.${item.replace(/\.com$/, ".com.co")}`)
  )
  return excluded ? `excluded_domain:${excluded}` : null
}
