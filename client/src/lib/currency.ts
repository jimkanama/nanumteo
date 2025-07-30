/**
 * Korean Won currency formatting utility
 * For amounts >= 100,000,000 (1억): displays as "X억원" or "X억Y,YYY원" 
 * For amounts < 100,000,000: displays as "X,XXX원"
 */
export function formatCurrency(amount: number): string {
  if (amount >= 100000000) {
    const eok = Math.floor(amount / 100000000);
    const remainder = amount % 100000000;
    
    if (remainder === 0) {
      return `${eok}억원`;
    } else {
      return `${eok}억${remainder.toLocaleString()}원`;
    }
  }
  return `${amount.toLocaleString()}원`;
}