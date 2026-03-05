export const metadata = {
  title: "Devis",
};

export default function DevisLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-[var(--content-bg)]">
      {children}
    </div>
  );
}
