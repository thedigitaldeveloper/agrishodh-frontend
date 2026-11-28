/**
 * Value formatting shared across server and client components.
 *
 * `formatFee` lived on the program card until the course finder needed it: that
 * section recomputes a "from ₹X" line as its filters change, so the function has
 * to run in the browser — and importing it from a card module would have pulled
 * next/image, Badge and the rating stars into the client bundle behind it.
 */

/** Formats an annual fee as compact Indian currency — "₹2.5 L", "₹1.2 Cr". */
export function formatFee(fee: number | null): string | null {
  if (fee === null || fee === undefined) return null;
  // Strapi decimal values can arrive as strings from SQL drivers.
  const numericFee = Number(fee);
  if (!Number.isFinite(numericFee) || numericFee <= 0) return null;
  if (numericFee >= 10_000_000) return `₹${(numericFee / 10_000_000).toFixed(1)} Cr`;
  if (numericFee >= 100_000) return `₹${(numericFee / 100_000).toFixed(1)} L`;
  return `₹${numericFee.toLocaleString('en-IN')}`;
}
