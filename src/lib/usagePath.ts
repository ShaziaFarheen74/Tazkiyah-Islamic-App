/** Screen paths without ids, so /entry/3f2c… becomes /entry/:id. Query strings are dropped. */
export function cleanPath(path: string): string {
  const p = path.split('?')[0].split('#')[0] || '/';
  return p.split('/').map(seg => (/^[0-9a-f-]{8,}$/i.test(seg) || /^\d+$/.test(seg) || /^[A-Za-z0-9_-]{16,}$/.test(seg) ? ':id' : seg)).join('/').slice(0, 80);
}
