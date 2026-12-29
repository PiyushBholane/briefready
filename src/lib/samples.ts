import type { SampleRequest } from "./types";

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "vague-one-liner",
    title: "Vague One-Liner",
    subtitle: "Minimal input, maximum ambiguity",
    text: "Build a modern website quickly",
  },
  {
    id: "whatsapp-bakery",
    title: "WhatsApp Bakery Inquiry",
    subtitle: "Partial confirmed details + missing content/deadline",
    text: `Hey! We are opening a neighborhood sourdough bakery ("Hearth & Crumb") in Austin and need a website. Definitely need a Home page, Menu page with our daily bread list, and a Contact page with our address and opening hours. We already have our logo and 10 photos ready to send, and we'd love it to look clean and professional. Ideally launching soon before our soft opening—let me know what's reasonable!`,
  },
  {
    id: "ambiguous-saas",
    title: "Ambiguous SaaS / E-Commerce Email",
    subtitle: "Vague scope, ASAP timeline & payment ambiguity",
    text: `Hi team,

Looking to launch a simple, user-friendly web portal for our B2B wholesale buyers ASAP. Users should be able to browse our catalog, request quotes, and we also want to let users pay online, track orders, etc.

It needs to be fast, scalable, and affordable. We'll probably provide product descriptions later, maybe next week. Can you send over a quote and start this week?`,
  },
];
