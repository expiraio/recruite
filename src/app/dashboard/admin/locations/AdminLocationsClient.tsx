"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { MapPin, Globe, Plus } from "lucide-react";

type CountryRow = {
  id: string;
  name: string;
  code: string;
  _count: { cities: number };
};

type CityRow = {
  id: string;
  name: string;
  adminRegion: string | null;
  countryId: string;
  country: { id: string; name: string; code: string };
};

export function AdminLocationsClient() {
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [cities, setCities] = useState<CityRow[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingCities, setLoadingCities] = useState(true);
  const [countryFilter, setCountryFilter] = useState<string>("");
  const [newCountryName, setNewCountryName] = useState("");
  const [newCountryCode, setNewCountryCode] = useState("");
  const [newCityName, setNewCityName] = useState("");
  const [newCityCountryId, setNewCityCountryId] = useState("");
  const [newCityAdminRegion, setNewCityAdminRegion] = useState("");
  const [submittingCountry, setSubmittingCountry] = useState(false);
  const [submittingCity, setSubmittingCity] = useState(false);

  const fetchCountries = useCallback(() => {
    setLoadingCountries(true);
    fetch("/api/admin/countries")
      .then((r) => (r.ok ? r.json() : []))
      .then(setCountries)
      .catch(() => setCountries([]))
      .finally(() => setLoadingCountries(false));
  }, []);

  const fetchCities = useCallback(() => {
    setLoadingCities(true);
    const params = countryFilter ? `?countryId=${countryFilter}` : "";
    fetch(`/api/admin/cities${params}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setCities)
      .catch(() => setCities([]))
      .finally(() => setLoadingCities(false));
  }, [countryFilter]);

  useEffect(() => {
    fetchCountries();
  }, [fetchCountries]);

  useEffect(() => {
    fetchCities();
  }, [fetchCities]);

  async function handleCreateCountry(e: React.FormEvent) {
    e.preventDefault();
    if (!newCountryName.trim() || !newCountryCode.trim()) {
      toast.error("Nom et code (2 lettres) requis.");
      return;
    }
    setSubmittingCountry(true);
    try {
      const res = await fetch("/api/admin/countries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCountryName.trim(),
          code: newCountryCode.trim().toUpperCase().slice(0, 2),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNewCountryName("");
        setNewCountryCode("");
        fetchCountries();
        toast.success("Pays créé.");
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setSubmittingCountry(false);
    }
  }

  async function handleCreateCity(e: React.FormEvent) {
    e.preventDefault();
    if (!newCityName.trim() || !newCityCountryId) {
      toast.error("Nom de la ville et pays requis.");
      return;
    }
    setSubmittingCity(true);
    try {
      const res = await fetch("/api/admin/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCityName.trim(),
          countryId: newCityCountryId,
          adminRegion: newCityAdminRegion.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNewCityName("");
        setNewCityAdminRegion("");
        fetchCities();
        toast.success("Ville créée.");
      } else {
        toast.error(data.error ?? "Une erreur s'est produite. Réessayez.");
      }
    } finally {
      setSubmittingCity(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Countries */}
      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
          <Globe className="h-5 w-5 text-[var(--primary)]" />
          Pays
        </h2>
        <form onSubmit={handleCreateCountry} className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]">Nom</label>
            <input
              type="text"
              value={newCountryName}
              onChange={(e) => setNewCountryName(e.target.value)}
              placeholder="Ex. France"
              className="h-9 w-40 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]">Code (ISO 2)</label>
            <input
              type="text"
              value={newCountryCode}
              onChange={(e) => setNewCountryCode(e.target.value.toUpperCase().slice(0, 2))}
              placeholder="FR"
              maxLength={2}
              className="h-9 w-16 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={submittingCountry || !newCountryName.trim() || newCountryCode.trim().length !== 2}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </button>
        </form>
        {loadingCountries ? (
          <div className="flex justify-center py-8">
            <div className="size-8 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Nom</th>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Villes</th>
                </tr>
              </thead>
              <tbody>
                {countries.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)]/50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)]">{c.code}</td>
                    <td className="px-4 py-3">{c._count.cities}</td>
                  </tr>
                ))}
                {countries.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                      Aucun pays. Exécutez le seed ou ajoutez-en un.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cities */}
      <section>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
          <MapPin className="h-5 w-5 text-[var(--primary)]" />
          Villes
        </h2>
        <form onSubmit={handleCreateCity} className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]">Pays (pour la nouvelle ville)</label>
            <select
              value={newCityCountryId}
              onChange={(e) => setNewCityCountryId(e.target.value)}
              className="h-9 w-48 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
            >
              <option value="">Choisir un pays</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]">Nom ville</label>
            <input
              type="text"
              value={newCityName}
              onChange={(e) => setNewCityName(e.target.value)}
              placeholder="Ex. Paris"
              className="h-9 w-40 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]">Région (optionnel)</label>
            <input
              type="text"
              value={newCityAdminRegion}
              onChange={(e) => setNewCityAdminRegion(e.target.value)}
              placeholder="Ex. Île-de-France"
              className="h-9 w-44 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submittingCity || !newCityName.trim() || !newCityCountryId}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Ajouter ville
          </button>
        </form>
        <div className="mb-2 flex items-center gap-2">
          <label className="text-xs font-medium text-[var(--muted-foreground)]">Filtrer par pays :</label>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-8 w-48 rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-1 text-sm"
          >
            <option value="">Tous les pays</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
        {loadingCities ? (
          <div className="flex justify-center py-8">
            <div className="size-8 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--muted)]/50">
                <tr>
                  <th className="px-4 py-3 font-medium">Ville</th>
                  <th className="px-4 py-3 font-medium">Région</th>
                  <th className="px-4 py-3 font-medium">Pays</th>
                </tr>
              </thead>
              <tbody>
                {cities.map((city) => (
                  <tr key={city.id} className="border-b border-[var(--border)]/50">
                    <td className="px-4 py-3 font-medium">{city.name}</td>
                    <td className="px-4 py-3 text-[var(--muted-foreground)]">{city.adminRegion ?? "—"}</td>
                    <td className="px-4 py-3">
                      {city.country.name} ({city.country.code})
                    </td>
                  </tr>
                ))}
                {cities.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted-foreground)]">
                      Aucune ville. Filtrez par pays ou ajoutez une ville.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
