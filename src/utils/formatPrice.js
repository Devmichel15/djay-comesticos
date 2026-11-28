export const parsePrice = (value) => {
  if (typeof value === "number") return value;

  const raw = String(value ?? "").trim();
  const normalized = raw
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");

  const parsed = Number(normalized);
  return Number.isFinite(parsed) && normalized !== "" ? parsed : null;
};

export const formatPrice = (value) => {
  const amount = parsePrice(value);

  if (amount === null) return "Preço a confirmar";

  const whole = Math.round(amount);
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  return `${grouped} kz`;
};
