/** Shared CV template theme and font helpers (docs/features/gen/color, gen/template). */
export function getTemplateTheme(slug: string | undefined): {
  accent: string;
  sidebarBg?: string;
  sidebarLight?: boolean;
  ink?: string;
  paper?: string;
  rule?: string;
} {
  switch (slug) {
    case "classique-elegant":
      return { accent: "#1a1a2e", ink: "#1a1a2e", paper: "#ffffff", rule: "#e0dbd0" };
    case "moderne-bicolonne":
      return { accent: "#4a90d9", sidebarBg: "#2d3748" };
    case "minimaliste-light":
      return { accent: "#444", ink: "#111", paper: "#fafafa", rule: "#e8e8e8" };
    case "tech-stack":
      return { accent: "#52b788", sidebarBg: "#2d6a4f" };
    case "creative-sidebar":
      return { accent: "#c9a84c", sidebarBg: "#f5f0e8", sidebarLight: true };
    default:
      return { accent: "var(--primary)" };
  }
}

export function getTemplateFont(slug: string | undefined): { fontFamily: string; href: string } | null {
  switch (slug) {
    case "classique-elegant":
      return { fontFamily: "'Playfair Display', 'Cormorant Garamond', serif", href: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Cormorant+Garamond:wght@400;600&display=swap" };
    case "moderne-bicolonne":
      return { fontFamily: "'DM Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap" };
    case "minimaliste-light":
      return { fontFamily: "'IBM Plex Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" };
    case "tech-stack":
      return { fontFamily: "'DM Sans', sans-serif", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&display=swap" };
    case "creative-sidebar":
      return { fontFamily: "'Cormorant Garamond', 'Playfair Display', serif", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600&family=Playfair+Display:wght@400;600&display=swap" };
    default:
      return null;
  }
}

export function formatCvDate(d: string | null | undefined): string {
  if (!d) return "";
  const date = new Date(d);
  return date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}
