const ENTITY_MAP = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

export function decodeEntities(text = "") {
  return String(text).replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITY_MAP[m] || m);
}

export function normalizeSource(source = "") {
  const cleaned = decodeEntities(source).replace(/_/g, " ").trim();
  return cleaned || "Market Feed";
}

export function formatPrice(value) {
  if (value === null || value === undefined || value === "" || value === "?") {
    return null;
  }
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPct(value) {
  if (value === null || value === undefined || value === "" || value === "?") {
    return null;
  }
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}
