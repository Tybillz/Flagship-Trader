const PREFILLED_MESSAGE = encodeURIComponent(
  "Hello Flagship Trader, I'd like to know more about copytrading."
);

export const WHATSAPP_CONTACTS = [
  {
    label: "WhatsApp (UK): +44 7474 591465",
    href: `https://wa.me/447474591465?text=${PREFILLED_MESSAGE}`,
  },
  {
    label: "WhatsApp (Nigeria): +234 912 991 7097",
    href: `https://wa.me/2349129917097?text=${PREFILLED_MESSAGE}`,
  },
] as const;
