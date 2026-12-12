/** Confirmed payments (net of refunds) per month, oldest first. */
export function buildMonthlyTotals(payments, months = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString('en-NG', { month: 'short' }),
      long: d.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }),
      total: 0,
    });
  }
  const index = Object.fromEntries(buckets.map((b, i) => [b.key, i]));
  payments.forEach((p) => {
    if (p.status !== 'successful') return;
    const when = new Date(p.verified_at || p.paid_at || p.created_at);
    const i = index[`${when.getFullYear()}-${when.getMonth()}`];
    if (i !== undefined) buckets[i].total += Number(p.amount || 0) - Number(p.refunded_amount || 0);
  });
  return buckets;
}
