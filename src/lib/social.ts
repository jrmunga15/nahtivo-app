export type SocialLink = {
  name: string;
  href: string;
  icon: string;
};

export const whatsAppUrl = "https://wa.me/50370658859";

export const socialLinks: SocialLink[] = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/nahtivo_sv/",
    icon: "📷",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@nahtivo_sv",
    icon: "🎵",
  },
  {
    name: "WhatsApp",
    href: whatsAppUrl,
    icon: "💬",
  },
  {
    name: "Llamar",
    href: "tel:+50370658859",
    icon: "📞",
  },
];
