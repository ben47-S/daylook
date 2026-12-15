// Loader de page centré, réutilisé par les fallbacks <Suspense> des onglets.
// Pas de texte : juste un indicateur visuel neutre.
export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Chargement"
      className="flex flex-1 items-center justify-center py-16"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-zinc-200 border-t-zinc-700" />
      <span className="sr-only">Chargement</span>
    </div>
  );
}
