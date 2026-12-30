export function money(value: number, digits = 0) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function dollars(value: number) {
  return Math.round(value).toLocaleString("en-US");
}

const YEAR = 365.25 * 24 * 60 * 60;

export function perSecond(annualRunRate: number) {
  return annualRunRate / YEAR;
}
