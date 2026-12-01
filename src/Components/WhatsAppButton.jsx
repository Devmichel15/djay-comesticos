import { useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { WHATSAPP_URL } from "../config/store";

const WhatsAppButton = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith("/admin")) return null;

  return (
    <a
      href={WHATSAPP_URL}
      target={WHATSAPP_URL === "#" ? undefined : "_blank"}
      rel={WHATSAPP_URL === "#" ? undefined : "noopener noreferrer"}
      aria-label="Falar no WhatsApp"
      className="fixed bottom-4 left-4 md:bottom-6 md:left-6 z-[60] inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/90 px-4 py-3 text-xs font-mono uppercase tracking-wider text-gold-light shadow-lg backdrop-blur-md transition-colors hover:border-gold hover:text-white"
    >
      <MessageCircle className="w-4 h-4" aria-hidden="true" />
      <span>Falar no WhatsApp</span>
    </a>
  );
};

export default WhatsAppButton;
