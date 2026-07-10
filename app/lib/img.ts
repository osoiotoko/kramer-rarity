// Helius отдаёт cdn_uri вида .../cdn-cgi/image//<оригинал> (Cloudflare image
// resizing без опций). Вставляем ширину, чтобы не грузить оригиналы по 6 МБ.
export function thumb(url: string, width: number): string {
  return url.replace('/cdn-cgi/image//', `/cdn-cgi/image/w=${width},fit=cover/`)
}
