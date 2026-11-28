/** Only relative paths, so a crafted ?next= cannot bounce the user off-site. */
export function safeRedirect(target: string | undefined, fallback: string): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || /[\\\r\n]/.test(target)) {
    return fallback;
  }
  return target;
}
