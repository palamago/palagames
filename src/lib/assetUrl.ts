/**
 * Prefijo de despliegue (`basePath`) para assets en `public/` cuando Next usa `BASE_PATH`.
 */
export function assetUrl(resourcePath: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const path = resourcePath.startsWith("/") ? resourcePath : `/${resourcePath}`;
  return `${base}${path}`;
}
