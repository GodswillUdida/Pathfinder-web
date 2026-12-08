

export const getLegalLinks = () => {
  return [
    { name: "Privacy Policy", href: "/legal/privacy" },
    { name: "Terms of Service", href: "/legal/term" },
    { name: "Cookie Policy", href: "/legal/cookie" },
    { name: "Refund Policy", href: "/legal/refund" }
  ];
};

export const getLegalDoc = async (doc: string) => {
  const legalDocs: Partial<Record<string, { title: string; content: string }>> = {
    privacy: {
        title: "Privacy Policy",
        content: "<p>This is the privacy policy content.</p>"
    },
    term: {
        title: "Terms of Service",
        content: "<p>This is the terms of service content.</p>"
    },
    cookie: {
        title: "Cookie Policy",
        content: "<p>This is the cookie policy content.</p>"
    },
    refund: {
        title: "Refund Policy",
        content: "<p>This is the refund policy content.</p>"
    }
  };
  return legalDocs[doc] || null;
};