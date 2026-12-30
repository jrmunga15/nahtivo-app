export const formatUSD = (amount: number) =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

// Adding prices with cents drifts (12.1 × 3 = 36.300000000000004).
export const totalUSD = (price: number, people: number) =>
  Math.round(price * people * 100) / 100;
