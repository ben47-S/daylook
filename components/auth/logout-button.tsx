"use client";

import { useRouter } from "next/navigation";

// Bouton de déconnexion → POST /api/auth/logout puis retour à /connexion.

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/connexion");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 sm:px-4 sm:py-2 sm:text-sm"
    >
      Se déconnecter
    </button>
  );
}
