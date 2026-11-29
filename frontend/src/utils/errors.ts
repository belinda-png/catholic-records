export const apiMessage = (e: unknown, fallback: string) => {
  const m = e instanceof Error ? e.message.match(/\{.*\}/) : null;
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      return o.error || o.detail || fallback;
    } catch {/* ignore */}
  }
  return fallback;
};