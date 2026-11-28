// TODO(confirmar com o cliente)
export const STORE_STATS = {
  satisfaction: "98%",
  products: "50+",
  customers: "10K+",
};

const configuredWhatsApp = import.meta.env.VITE_WHATSAPP_NUMBER?.replace(/\D/g, "");

// TODO(confirmar com o cliente)
export const WHATSAPP_NUMBER = configuredWhatsApp || "TODO(confirmar com o cliente)";
export const WHATSAPP_CONFIGURED = Boolean(configuredWhatsApp);
export const WHATSAPP_URL = configuredWhatsApp
  ? `https://wa.me/${configuredWhatsApp}`
  : "#";

export const buildWhatsAppUrl = (message) =>
  WHATSAPP_CONFIGURED
    ? `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`
    : "#";

export const PAYMENTS_ENABLED = false;
export const DELIVERY_ENABLED = false;

export const CATEGORY_LABELS = {
  Face: "Rosto",
  Olhos: "Olhos",
  "Lábios": "Lábios",
  Skin: "Película",
  Skincare: "Película",
  Pele: "Película",
  Cabelo: "Cabelo",
  Acessórios: "Acessórios",
  Maquiagem: "Maquiagem",
  Perfume: "Perfume",
  Todos: "Todos",
  "Mais Vendidos": "Mais Vendidos",
};

export const localizeCategory = (value) => CATEGORY_LABELS[value] ?? value;
