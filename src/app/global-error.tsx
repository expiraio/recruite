"use client";

/**
 * Root-level error boundary. Catches errors in the root layout and replaces the entire UI.
 * Must define its own <html> and <body> because it replaces the root layout.
 * See: https://nextjs.org/docs/app/building-your-application/routing/error-handling#handling-errors-in-root-layouts
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f5f5f5", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        <div style={{ textAlign: "center", maxWidth: "28rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }} aria-hidden>⚠️</div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>
            Une erreur est survenue
          </h1>
          <p style={{ color: "#666", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
            Désolé, une erreur inattendue s&apos;est produite. Réessayez ou retournez à l&apos;accueil.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              aria-label="Réessayer de charger la page"
              style={{
                padding: "0.75rem 1.5rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                backgroundColor: "#0a66c2",
                color: "white",
                border: "none",
                borderRadius: "9999px",
                cursor: "pointer",
              }}
            >
              Réessayer
            </button>
            <a
              href="/"
              aria-label="Retour à l'accueil"
              style={{
                padding: "0.75rem 1.5rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                backgroundColor: "white",
                color: "#111",
                border: "2px solid #ddd",
                borderRadius: "9999px",
                textDecoration: "none",
              }}
            >
              Accueil
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
