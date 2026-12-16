export function Odometer({ value }: { value: number }) {
  const text = Math.max(0, Math.floor(value)).toLocaleString("en-US");
  return <span className="figure">{text}</span>;
}
