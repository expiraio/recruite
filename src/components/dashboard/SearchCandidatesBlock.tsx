"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Download, Heart, User, SlidersHorizontal, RotateCcw, X, MapPin, ExternalLink, Clock, ChevronDown, Users, Link2, UserPlus, MessageSquare, Mail, Send } from "lucide-react";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { BackToTop } from "@/components/dashboard/BackToTop";
import { Drawer } from "@/components/ui/drawer";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip } from "@/components/ui/tooltip";

const RECENT_SEARCHES_KEY = "recruiter-recent-searches";
const MAX_RECENT = 5;

type SearchResult = {
  id: string;
  firstName: string;
  lastName: string;
  location: string | null;
  currentTitle: string | null;
  yearsOfExperience: number | null;
  seniority?: string | null;
  professionalSummary: string | null;
  profileCompleteness: number;
  profilePhotoUrl?: string | null;
  skills: { skill: { name: string } }[];
  similarityScore?: number | null;
  matchScore?: number | null;
  matchExplanation?: string | null;
  availability?: string | null;
  workMode?: string | null;
  dailyRateMin?: number | null;
  dailyRateMax?: number | null;
  openToMissions?: boolean;
  preferredCurrency?: string | null;
  updatedAt?: string | null;
  distanceKm?: number;
};

type SavedSearchItem = { id: string; name: string; filters: Record<string, unknown>; alertEnabled?: boolean; alertFrequency?: string | null };

type FacetItem = { value: string; count: number };
type Facets = { skills: FacetItem[]; locations: FacetItem[]; experience: FacetItem[] };

export function SearchCandidatesBlock({ className = "" }: { className?: string }) {
  const searchParams = useSearchParams();
  const [keywords, setKeywords] = useState("");
  const [location, setLocation] = useState("");
  const [locations, setLocations] = useState<string[]>([]);
  const [locationRadiusKm, setLocationRadiusKm] = useState("");
  const [seniority, setSeniority] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillsOptional, setSkillsOptional] = useState<string[]>([]);
  const [skillsExcluded, setSkillsExcluded] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [languageIds, setLanguageIds] = useState<string[]>([]);
  const [languagesList, setLanguagesList] = useState<{ id: string; name: string }[]>([]);
  const [companyNames, setCompanyNames] = useState<string[]>([]);
  const [companyInput, setCompanyInput] = useState("");
  const [industries, setIndustries] = useState<string[]>([]);
  const [industriesList, setIndustriesList] = useState<string[]>([]);
  const [offerSectors, setOfferSectors] = useState<{ industry: string; count: number }[]>([]);
  const [placeSuggestions, setPlaceSuggestions] = useState<string[]>([]);
  const [placeSuggestionsOpen, setPlaceSuggestionsOpen] = useState(false);
  const locationInputRef = useRef<HTMLDivElement>(null);
  const [educationLevels, setEducationLevels] = useState<string[]>([]);
  const [certificationNames, setCertificationNames] = useState<string[]>([]);
  const [certificationInput, setCertificationInput] = useState("");
  const [experienceMin, setExperienceMin] = useState("");
  const [experienceMax, setExperienceMax] = useState("");
  const [experienceYearsAtCurrentMin, setExperienceYearsAtCurrentMin] = useState("");
  const [experienceYearsAtCurrentMax, setExperienceYearsAtCurrentMax] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [dailyRateMin, setDailyRateMin] = useState("");
  const [dailyRateMax, setDailyRateMax] = useState("");
  const [openToMissions, setOpenToMissions] = useState(false);
  const [preferredCurrency, setPreferredCurrency] = useState("");
  const [updatedInLastDays, setUpdatedInLastDays] = useState("");
  const [sortBy, setSortBy] = useState<"relevance" | "experience" | "lastUpdated" | "matchScore" | "semantic">("lastUpdated");
  const [limit, setLimit] = useState(20);
  const [availability, setAvailability] = useState<string[]>([]);
  const [workMode, setWorkMode] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [searchCenterDisplay, setSearchCenterDisplay] = useState<{ place: string; radiusKm?: number } | null>(null);
  const [locationGeocodeFailed, setLocationGeocodeFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [recentSearches, setRecentSearches] = useState<Record<string, unknown>[]>([]);
  const [saveSearchName, setSaveSearchName] = useState("");
  const [savingSearch, setSavingSearch] = useState(false);
  const [currentSavedSearchId, setCurrentSavedSearchId] = useState<string | null>(null);
  const [updatingSearch, setUpdatingSearch] = useState(false);
  const [advancedSearch, setAdvancedSearch] = useState(false);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [favoriteNotes, setFavoriteNotes] = useState<Record<string, string>>({});
  const [favoriteStages, setFavoriteStages] = useState<Record<string, string>>({});
  const [noteOpenForId, setNoteOpenForId] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(true);
  const [profileDrawerCandidate, setProfileDrawerCandidate] = useState<SearchResult | null>(null);
  const [recentSearchesDrawerOpen, setRecentSearchesDrawerOpen] = useState(false);
  const [suggestionsDropdownOpen, setSuggestionsDropdownOpen] = useState(false);
  const [raccourcisDropdownOpen, setRaccourcisDropdownOpen] = useState(false);
  const [selectedRaccourcis, setSelectedRaccourcis] = useState<string[]>([]);
  const suggestionsDropdownRef = useRef<HTMLDivElement>(null);
  const raccourcisDropdownRef = useRef<HTMLDivElement>(null);
  const addToPoolDropdownRef = useRef<HTMLDivElement>(null);
  const addToSequenceDropdownRef = useRef<HTMLDivElement>(null);
  const [searchWithinResults, setSearchWithinResults] = useState("");
  const [similarCandidates, setSimilarCandidates] = useState<Array<{ id: string; firstName: string; lastName: string; currentTitle: string | null; location: string | null; yearsOfExperience: number | null; seniority: string | null; similarity: number }>>([]);
  const [similarCandidatesLoading, setSimilarCandidatesLoading] = useState(false);

  type TalentPoolSummary = { id: string; name: string; memberCount?: number };
  const [talentPoolsList, setTalentPoolsList] = useState<TalentPoolSummary[]>([]);
  const [talentPoolsLoading, setTalentPoolsLoading] = useState(false);
  const [addToPoolOpenForId, setAddToPoolOpenForId] = useState<string | null>(null);
  const [addingToPoolId, setAddingToPoolId] = useState<string | null>(null);
  const [matchExplanationOpenForId, setMatchExplanationOpenForId] = useState<string | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const [connectionStatusForDrawer, setConnectionStatusForDrawer] = useState<"none" | "pending" | "accepted" | "declined">("none");
  const [candidateUserIdForDrawer, setCandidateUserIdForDrawer] = useState<string | null>(null);
  const [usageForDrawer, setUsageForDrawer] = useState<{ contactsUsedThisMonth: number; monthlyContactLimit: number | null } | null>(null);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [sendingConnectionRequest, setSendingConnectionRequest] = useState(false);
  const [showConnectionFormInDrawer, setShowConnectionFormInDrawer] = useState(false);
  const [revealedContactForDrawer, setRevealedContactForDrawer] = useState<{ email: string; phone: string | null } | null>(null);
  const [loadingRevealContact, setLoadingRevealContact] = useState(false);

  type OutreachSequenceSummary = { id: string; name: string; stepCount: number; recipientCount: number };
  const [outreachSequencesList, setOutreachSequencesList] = useState<OutreachSequenceSummary[]>([]);
  const [outreachSequencesLoading, setOutreachSequencesLoading] = useState(false);
  const [addToSequenceOpenForId, setAddToSequenceOpenForId] = useState<string | null>(null);
  const [addingToSequenceId, setAddingToSequenceId] = useState<string | null>(null);

  const totalPages = Math.ceil(total / limit) || 1;

  const activeFilterCount = [
    keywords.trim(),
    location.trim(),
    locations.length,
    skills.length,
    seniority.length,
    skillsOptional.length,
    skillsExcluded.length,
    experienceMin.trim(),
    experienceMax.trim(),
    salaryMin.trim(),
    salaryMax.trim(),
    dailyRateMin.trim(),
    dailyRateMax.trim(),
    openToMissions,
    preferredCurrency.trim(),
    updatedInLastDays.trim(),
    availability.length,
    workMode.length,
    languageIds.length,
    companyNames.length,
    educationLevels.length,
    certificationNames.length,
  ].filter((v) => (Array.isArray(v) ? v.length > 0 : Boolean(v))).length;

  function resetFilters() {
    setKeywords("");
    setLocation("");
    setLocationRadiusKm("");
    setSearchCenterDisplay(null);
    setLocationGeocodeFailed(false);
    setLocations([]);
    setSeniority([]);
    setSkills([]);
    setSkillsOptional([]);
    setSkillsExcluded([]);
    setLanguageIds([]);
    setCompanyNames([]);
    setCompanyInput("");
    setIndustries([]);
    setEducationLevels([]);
    setCertificationNames([]);
    setCertificationInput("");
    setExperienceMin("");
    setExperienceMax("");
    setExperienceYearsAtCurrentMin("");
    setExperienceYearsAtCurrentMax("");
    setSalaryMin("");
    setSalaryMax("");
    setDailyRateMin("");
    setDailyRateMax("");
    setOpenToMissions(false);
    setPreferredCurrency("");
    setUpdatedInLastDays("");
    setAvailability([]);
    setWorkMode([]);
    setCurrentSavedSearchId(null);
    doSearch(1, {
      keywords: "",
      location: "",
      locations: undefined,
      seniority: undefined,
      skills: undefined,
      skillsOptional: undefined,
      skillsExcluded: undefined,
      languageIds: undefined,
      companyNames: undefined,
      industries: undefined,
      educationLevels: undefined,
      certificationNames: undefined,
      experienceMin: undefined,
      experienceMax: undefined,
      experienceYearsAtCurrentMin: undefined,
      experienceYearsAtCurrentMax: undefined,
      salaryMin: undefined,
      salaryMax: undefined,
      dailyRateMin: undefined,
      dailyRateMax: undefined,
      openToMissions: undefined,
      preferredCurrency: undefined,
      updatedInLastDays: undefined,
      availability: undefined,
      workMode: undefined,
    });
  }

  const resultsPanelRef = useRef<HTMLDivElement>(null);

  const handleWheelForward = useCallback((e: React.WheelEvent) => {
    const el = resultsPanelRef.current;
    if (!el || el.contains(e.target as Node)) return;
    const { scrollHeight, clientHeight, scrollTop } = el;
    if (scrollHeight <= clientHeight) return;
    const atTop = scrollTop <= 0;
    const atBottom = scrollTop + clientHeight >= scrollHeight;
    if ((e.deltaY > 0 && atBottom) || (e.deltaY < 0 && atTop)) return;
    el.scrollTop += e.deltaY;
    e.preventDefault();
    e.stopPropagation();
  }, []);

  useEffect(() => {
    const kw = searchParams.get("keywords") ?? "";
    const loc = searchParams.get("location") ?? "";
    const locs = searchParams.get("locations")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
    const radius = searchParams.get("locationRadiusKm") ?? "";
    const sen = searchParams.get("seniority")?.split(",").filter(Boolean) ?? [];
    const sk = searchParams.get("skills");
    const skOpt = searchParams.get("skillsOptional");
    const skExc = searchParams.get("skillsExcluded");
    const lid = searchParams.get("languageIds");
    const emin = searchParams.get("experienceMin") ?? "";
    const emax = searchParams.get("experienceMax") ?? "";
    const expCurMin = searchParams.get("experienceYearsAtCurrentMin") ?? "";
    const expCurMax = searchParams.get("experienceYearsAtCurrentMax") ?? "";
    const smin = searchParams.get("salaryMin") ?? "";
    const smax = searchParams.get("salaryMax") ?? "";
    const drMin = searchParams.get("dailyRateMin") ?? "";
    const drMax = searchParams.get("dailyRateMax") ?? "";
    const openMissions = searchParams.get("openToMissions") === "1" || searchParams.get("openToMissions") === "true";
    const prefCur = searchParams.get("preferredCurrency") ?? "";
    const updDays = searchParams.get("updatedInLastDays") ?? "";
    const sort = (searchParams.get("sortBy") as typeof sortBy) ?? "lastUpdated";
    const lim = Math.min(50, Math.max(10, parseInt(searchParams.get("limit") ?? "20", 10) || 20));
    const av = searchParams.get("availability")?.split(",").filter(Boolean) ?? [];
    const wm = searchParams.get("workMode")?.split(",").filter(Boolean) ?? [];
    const companies = searchParams.get("companyNames");
    const ind = searchParams.get("industries");
    const eduLevels = searchParams.get("educationLevels");
    const certs = searchParams.get("certificationNames");
    setKeywords(kw);
    setLocation(loc);
    setLocations(locs);
    setLocationRadiusKm(radius);
    setSeniority(sen);
    setSkills(sk ? sk.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setSkillsOptional(skOpt ? skOpt.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setSkillsExcluded(skExc ? skExc.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setLanguageIds(lid ? lid.split(",").filter(Boolean) : []);
    setCompanyNames(companies ? companies.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setIndustries(ind ? ind.split(",").map((s: string) => s.trim()).filter(Boolean) : []);
    setEducationLevels(eduLevels ? eduLevels.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setCertificationNames(certs ? certs.split(",").map((s) => s.trim()).filter(Boolean) : []);
    setExperienceMin(emin);
    setExperienceMax(emax);
    setExperienceYearsAtCurrentMin(expCurMin);
    setExperienceYearsAtCurrentMax(expCurMax);
    setSalaryMin(smin);
    setSalaryMax(smax);
    setDailyRateMin(drMin);
    setDailyRateMax(drMax);
    setOpenToMissions(openMissions);
    setPreferredCurrency(prefCur);
    setUpdatedInLastDays(updDays);
    setSortBy(sort);
    setLimit(lim);
    setAvailability(av);
    setWorkMode(wm);
    const hasAdvanced =
      sk || skOpt || skExc || lid || companies || ind || eduLevels || certs || av.length > 0 || wm.length > 0 ||
      smin || smax || drMin || drMax || openMissions || prefCur || locs.length > 0 || sen.length > 0 || radius || expCurMin || expCurMax || updDays;
    if (hasAdvanced) setAdvancedSearch(true);
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/recruiters/favorites?ids=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.candidateIds) setFavoriteIds(new Set(data.candidateIds));
      });
    fetch("/api/recruiters/saved-searches")
      .then((r) => (r.ok ? r.json() : []))
      .then(setSavedSearches);
    fetch("/api/languages")
      .then((r) => (r.ok ? r.json() : []))
      .then(setLanguagesList);
    fetch("/api/companies?limit=1")
      .then((r) => (r.ok ? r.json() : { industries: [] }))
      .then((d) => setIndustriesList(Array.isArray(d?.industries) ? d.industries : []));
    fetch("/api/recruiters/offer-sectors")
      .then((r) => (r.ok ? r.json() : { sectors: [] }))
      .then((d) => setOfferSectors(Array.isArray(d?.sectors) ? d.sectors : []));
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) setRecentSearches(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const pushRecent = useCallback((filters: Record<string, unknown>) => {
    setRecentSearches((prev) => {
      const next = [filters, ...prev.filter((r) => JSON.stringify(r) !== JSON.stringify(filters))].slice(0, MAX_RECENT);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!skillInput || skillInput.length < 2) {
      setSkillSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/skills/suggest?q=${encodeURIComponent(skillInput)}`)
        .then((r) => (r.ok ? r.json() : { names: [] }))
        .then((d) => setSkillSuggestions((d.names ?? []).filter((n: string) => !skills.includes(n))));
    }, 200);
    return () => clearTimeout(t);
  }, [skillInput, skills]);

  useEffect(() => {
    if (!location.trim() || location.length < 2) {
      setPlaceSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      fetch(`/api/geo/places?q=${encodeURIComponent(location)}&limit=10`)
        .then((r) => (r.ok ? r.json() : { places: [] }))
        .then((d) => setPlaceSuggestions(Array.isArray(d.places) ? d.places : []));
    }, 300);
    return () => clearTimeout(t);
  }, [location]);

  useEffect(() => {
    if (!profileDrawerCandidate?.id) {
      setSimilarCandidates([]);
      return;
    }
    setSimilarCandidatesLoading(true);
    setSimilarCandidates([]);
    setRevealedContactForDrawer(null);
    setShowConnectionFormInDrawer(false);
    setConnectionMessage("");
    setConnectionStatusForDrawer("none");
    setCandidateUserIdForDrawer(null);
    Promise.all([
      fetch(`/api/recruiters/candidates/${profileDrawerCandidate.id}/similar`).then((r) => (r.ok ? r.json() : { results: [] })),
      fetch(`/api/recruiters/candidates/${profileDrawerCandidate.id}/connection-status`).then((r) => (r.ok ? r.json() : { status: "none" })),
      fetch("/api/recruiters/usage").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([simData, connData, usageData]) => {
        setSimilarCandidates(simData.results ?? []);
        setConnectionStatusForDrawer(connData.status ?? "none");
        setCandidateUserIdForDrawer(connData.candidateUserId ?? null);
        setUsageForDrawer(usageData);
      })
      .catch(() => {})
      .finally(() => setSimilarCandidatesLoading(false));
  }, [profileDrawerCandidate?.id]);

  useEffect(() => {
    if (!raccourcisDropdownOpen) return;
    const sel: string[] = [];
    if (availability.includes("immediate")) sel.push("Disponible");
    if (updatedInLastDays === "7") sel.push("MAJ 7 j");
    if (updatedInLastDays === "30") sel.push("MAJ 30 j");
    if (workMode.includes("remote")) sel.push("Télétravail");
    if (experienceMin === "5") sel.push("Senior 5+");
    if (sortBy === "matchScore") sel.push("Profil complet");
    setSelectedRaccourcis(sel);
  }, [raccourcisDropdownOpen, availability, updatedInLastDays, workMode, experienceMin, sortBy]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (suggestionsDropdownRef.current && !suggestionsDropdownRef.current.contains(e.target as Node)) setSuggestionsDropdownOpen(false);
      if (raccourcisDropdownRef.current && !raccourcisDropdownRef.current.contains(e.target as Node)) setRaccourcisDropdownOpen(false);
      if (locationInputRef.current && !locationInputRef.current.contains(e.target as Node)) setPlaceSuggestionsOpen(false);
      if (addToPoolDropdownRef.current && !addToPoolDropdownRef.current.contains(e.target as Node)) setAddToPoolOpenForId(null);
      if (addToSequenceDropdownRef.current && !addToSequenceDropdownRef.current.contains(e.target as Node)) setAddToSequenceOpenForId(null);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!addToPoolOpenForId) return;
    setTalentPoolsLoading(true);
    fetch("/api/recruiters/talent-pools")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setTalentPoolsList(Array.isArray(data) ? data : []))
      .catch(() => setTalentPoolsList([]))
      .finally(() => setTalentPoolsLoading(false));
  }, [addToPoolOpenForId]);

  useEffect(() => {
    if (!addToSequenceOpenForId) return;
    setOutreachSequencesLoading(true);
    fetch("/api/recruiters/outreach-sequences")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setOutreachSequencesList(Array.isArray(data) ? data : []))
      .catch(() => setOutreachSequencesList([]))
      .finally(() => setOutreachSequencesLoading(false));
  }, [addToSequenceOpenForId]);

  const searchWithinLower = searchWithinResults.trim().toLowerCase();
  const filteredResults = searchWithinLower
    ? results.filter(
        (c) =>
          (c.firstName?.toLowerCase().includes(searchWithinLower) ||
            c.lastName?.toLowerCase().includes(searchWithinLower) ||
            c.currentTitle?.toLowerCase().includes(searchWithinLower) ||
            c.location?.toLowerCase().includes(searchWithinLower) ||
            c.professionalSummary?.toLowerCase().includes(searchWithinLower) ||
            c.skills?.some((s) => s.skill.name.toLowerCase().includes(searchWithinLower)))
      )
    : results;

  const AVAILABILITY_OPTIONS = [
    { value: "immediate", label: "Immédiate" },
    { value: "one_month", label: "1 mois" },
    { value: "two_months", label: "2 mois" },
    { value: "three_months", label: "3 mois" },
  ];
  const WORK_MODE_OPTIONS = [
    { value: "remote", label: "Télétravail" },
    { value: "hybrid", label: "Hybride" },
    { value: "onsite", label: "Sur site" },
    { value: "flexible", label: "Flexible" },
  ];
  const SENIORITY_OPTIONS = [
    { value: "internship", label: "Stage" },
    { value: "entry", label: "Débutant" },
    { value: "associate", label: "Associé" },
    { value: "mid_senior", label: "Confirmé / Senior" },
    { value: "director", label: "Directeur" },
    { value: "executive", label: "Direction" },
  ];

  /** Build a short, readable label for a saved recent search (for display in "Recherches récentes"). */
  function getRecentSearchLabel(f: Record<string, unknown>): string {
    const parts: string[] = [];
    const kw = typeof f.keywords === "string" && f.keywords.trim();
    if (kw) parts.push(kw.trim().length > 40 ? kw.trim().slice(0, 37) + "…" : kw.trim());
    const sk = Array.isArray(f.skills) && f.skills.length > 0 ? f.skills.map(String) : [];
    if (sk.length) parts.push(sk.length === 1 ? sk[0] : `${sk.length} compétences`);
    const loc = typeof f.location === "string" && f.location.trim();
    const locs = Array.isArray(f.locations) && (f.locations as string[]).length > 0 ? (f.locations as string[]) : [];
    if (loc) parts.push(loc.trim());
    else if (locs.length) parts.push(locs.length === 1 ? locs[0] : `${locs.length} lieux`);
    if (f.experienceMin != null || f.experienceMax != null) {
      const min = f.experienceMin != null ? String(f.experienceMin) : "";
      const max = f.experienceMax != null ? String(f.experienceMax) : "";
      parts.push(min && max ? `${min}–${max} ans` : min ? `≥ ${min} ans` : max ? `≤ ${max} ans` : "");
    }
    if (Array.isArray(f.seniority) && (f.seniority as string[]).length > 0) {
      const vals = f.seniority as string[];
      const labels = vals.map((v) => SENIORITY_OPTIONS.find((o) => o.value === v)?.label ?? v);
      parts.push(labels.join(", "));
    }
    if (Array.isArray(f.industries) && (f.industries as string[]).length > 0) {
      parts.push((f.industries as string[]).join(", "));
    }
    if (f.updatedInLastDays != null) parts.push(`Mis à jour ≤ ${f.updatedInLastDays} j`);
    if (parts.length === 0) return "Recherche sans critères";
    return parts.filter(Boolean).join(" · ");
  }

  function removeRecentSearch(index: number) {
    setRecentSearches((prev) => {
      const next = prev.filter((_, i) => i !== index);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  function applyRecentSearch(r: Record<string, unknown>) {
    const f = r;
    if (typeof f.keywords === "string") setKeywords(f.keywords);
    if (typeof f.location === "string") setLocation(f.location);
    if (Array.isArray(f.locations)) setLocations(f.locations.map(String));
    if (f.locationRadiusKm != null) setLocationRadiusKm(String(f.locationRadiusKm));
    if (Array.isArray(f.seniority)) setSeniority(f.seniority.map(String));
    if (Array.isArray(f.skills)) setSkills(f.skills.map(String));
    if (Array.isArray(f.skillsOptional)) setSkillsOptional(f.skillsOptional.map(String));
    if (Array.isArray(f.skillsExcluded)) setSkillsExcluded(f.skillsExcluded.map(String));
    if (Array.isArray(f.languageIds)) setLanguageIds(f.languageIds.map(String));
    if (Array.isArray(f.companyNames)) setCompanyNames(f.companyNames.map(String));
    if (Array.isArray(f.industries)) setIndustries(f.industries.map(String));
    if (Array.isArray(f.educationLevels)) setEducationLevels(f.educationLevels.map(String));
    if (Array.isArray(f.certificationNames)) setCertificationNames(f.certificationNames.map(String));
    if (f.experienceMin != null) setExperienceMin(String(f.experienceMin));
    if (f.experienceMax != null) setExperienceMax(String(f.experienceMax));
    if (f.experienceYearsAtCurrentMin != null) setExperienceYearsAtCurrentMin(String(f.experienceYearsAtCurrentMin));
    if (f.experienceYearsAtCurrentMax != null) setExperienceYearsAtCurrentMax(String(f.experienceYearsAtCurrentMax));
    if (f.salaryMin != null) setSalaryMin(String(f.salaryMin));
    if (f.salaryMax != null) setSalaryMax(String(f.salaryMax));
    if (f.dailyRateMin != null) setDailyRateMin(String(f.dailyRateMin));
    if (f.dailyRateMax != null) setDailyRateMax(String(f.dailyRateMax));
    if (f.openToMissions === true) setOpenToMissions(true);
    if (f.preferredCurrency) setPreferredCurrency(String(f.preferredCurrency));
    if (f.updatedInLastDays != null) setUpdatedInLastDays(String(f.updatedInLastDays));
    if (f.availability != null) setAvailability(Array.isArray(f.availability) ? f.availability.map(String) : []);
    if (f.workMode != null) setWorkMode(Array.isArray(f.workMode) ? f.workMode.map(String) : []);
    if (f.sortBy) setSortBy(f.sortBy as typeof sortBy);
    if (f.limit) setLimit(Number(f.limit) || 20);
    setAdvancedSearch(true);
  }

  function applyRaccourcis() {
    const updates: Record<string, unknown> = {};
    if (selectedRaccourcis.includes("Disponible")) updates.availability = ["immediate"];
    if (selectedRaccourcis.includes("MAJ 7 j")) updates.updatedInLastDays = 7;
    else if (selectedRaccourcis.includes("MAJ 30 j")) updates.updatedInLastDays = 30;
    if (selectedRaccourcis.includes("Télétravail")) updates.workMode = ["remote"];
    if (selectedRaccourcis.includes("Senior 5+")) updates.experienceMin = 5;
    if (selectedRaccourcis.includes("Profil complet")) updates.sortBy = "matchScore";
    setAvailability(selectedRaccourcis.includes("Disponible") ? ["immediate"] : []);
    setUpdatedInLastDays(selectedRaccourcis.includes("MAJ 7 j") ? "7" : selectedRaccourcis.includes("MAJ 30 j") ? "30" : "");
    setWorkMode(selectedRaccourcis.includes("Télétravail") ? ["remote"] : []);
    setExperienceMin(selectedRaccourcis.includes("Senior 5+") ? "5" : "");
    if (selectedRaccourcis.includes("Profil complet")) setSortBy("matchScore");
    doSearch(1, updates);
    setFiltersPanelOpen(true);
    setRaccourcisDropdownOpen(false);
  }

  function toggleFilter(current: string[], set: (v: string[]) => void, value: string) {
    set(current.includes(value) ? current.filter((x) => x !== value) : [...current, value]);
  }

  function getFilters() {
    const locList = locations.map((l) => l.trim()).filter(Boolean);
    return {
      keywords: keywords.trim() || undefined,
      location: locList.length ? undefined : (location.trim() || undefined),
      locations: locList.length ? locList : undefined,
      locationRadiusKm: locationRadiusKm.trim() ? (parseInt(locationRadiusKm, 10) || undefined) : undefined,
      seniority: seniority.length ? seniority : undefined,
      skills: skills.length ? skills : undefined,
      skillsOptional: skillsOptional.length ? skillsOptional : undefined,
      skillsExcluded: skillsExcluded.length ? skillsExcluded : undefined,
      languageIds: languageIds.length ? languageIds : undefined,
      companyNames: companyNames.length ? companyNames : undefined,
      industries: industries.length ? industries : undefined,
      educationLevels: educationLevels.length ? educationLevels : undefined,
      certificationNames: certificationNames.length ? certificationNames : undefined,
      experienceMin: experienceMin ? parseInt(experienceMin, 10) : undefined,
      experienceMax: experienceMax ? parseInt(experienceMax, 10) : undefined,
      experienceYearsAtCurrentMin: experienceYearsAtCurrentMin ? parseInt(experienceYearsAtCurrentMin, 10) : undefined,
      experienceYearsAtCurrentMax: experienceYearsAtCurrentMax ? parseInt(experienceYearsAtCurrentMax, 10) : undefined,
      salaryMin: salaryMin ? parseInt(salaryMin, 10) : undefined,
      salaryMax: salaryMax ? parseInt(salaryMax, 10) : undefined,
      dailyRateMin: dailyRateMin ? parseInt(dailyRateMin, 10) : undefined,
      dailyRateMax: dailyRateMax ? parseInt(dailyRateMax, 10) : undefined,
      openToMissions: openToMissions || undefined,
      preferredCurrency: preferredCurrency.trim() || undefined,
      updatedInLastDays: updatedInLastDays ? (() => { const n = parseInt(updatedInLastDays, 10); return n >= 1 && n <= 365 ? n : undefined; })() : undefined,
      availability: availability.length ? availability : undefined,
      workMode: workMode.length ? workMode : undefined,
      sortBy,
      sortOrder: "desc" as const,
      limit,
    };
  }

  function updateUrl(filters: ReturnType<typeof getFilters>, pageNum: number) {
    const params = new URLSearchParams();
    if (filters.keywords) params.set("keywords", filters.keywords);
    if (filters.location) params.set("location", filters.location);
    if (filters.locations?.length) params.set("locations", filters.locations.join(","));
    if (filters.locationRadiusKm != null) params.set("locationRadiusKm", String(filters.locationRadiusKm));
    if (filters.seniority?.length) params.set("seniority", filters.seniority.join(","));
    if (filters.skills?.length) params.set("skills", filters.skills.join(","));
    if (filters.skillsOptional?.length) params.set("skillsOptional", filters.skillsOptional.join(","));
    if (filters.skillsExcluded?.length) params.set("skillsExcluded", filters.skillsExcluded.join(","));
    if (filters.languageIds?.length) params.set("languageIds", filters.languageIds.join(","));
    if (filters.companyNames?.length) params.set("companyNames", filters.companyNames.join(","));
    if (filters.industries?.length) params.set("industries", filters.industries.join(","));
    if (filters.educationLevels?.length) params.set("educationLevels", filters.educationLevels.join(","));
    if (filters.certificationNames?.length) params.set("certificationNames", filters.certificationNames.join(","));
    if (filters.experienceMin != null) params.set("experienceMin", String(filters.experienceMin));
    if (filters.experienceMax != null) params.set("experienceMax", String(filters.experienceMax));
    if (filters.experienceYearsAtCurrentMin != null) params.set("experienceYearsAtCurrentMin", String(filters.experienceYearsAtCurrentMin));
    if (filters.experienceYearsAtCurrentMax != null) params.set("experienceYearsAtCurrentMax", String(filters.experienceYearsAtCurrentMax));
    if (filters.salaryMin != null) params.set("salaryMin", String(filters.salaryMin));
    if (filters.salaryMax != null) params.set("salaryMax", String(filters.salaryMax));
    if (filters.dailyRateMin != null) params.set("dailyRateMin", String(filters.dailyRateMin));
    if (filters.dailyRateMax != null) params.set("dailyRateMax", String(filters.dailyRateMax));
    if (filters.openToMissions === true) params.set("openToMissions", "1");
    if (filters.preferredCurrency) params.set("preferredCurrency", filters.preferredCurrency);
    if (filters.updatedInLastDays != null) params.set("updatedInLastDays", String(filters.updatedInLastDays));
    if (filters.availability?.length) params.set("availability", filters.availability.join(","));
    if (filters.workMode?.length) params.set("workMode", filters.workMode.join(","));
    params.set("sortBy", filters.sortBy ?? "lastUpdated");
    params.set("limit", String(filters.limit ?? 20));
    if (pageNum > 1) params.set("page", String(pageNum));
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }

  type FiltersSnapshot = ReturnType<typeof getFilters>;
  async function doSearch(pageNum: number, overrides?: Partial<FiltersSnapshot>) {
    const base = getFilters();
    const filters: FiltersSnapshot = overrides ? { ...base, ...overrides } : base;
    if (overrides) {
      if (overrides.skills !== undefined) setSkills(overrides.skills);
      if (overrides.location !== undefined) setLocation(overrides.location);
      if (overrides.experienceMin !== undefined) setExperienceMin(String(overrides.experienceMin));
      if (overrides.experienceMax !== undefined) setExperienceMax(String(overrides.experienceMax));
      if (overrides.availability !== undefined) setAvailability(Array.isArray(overrides.availability) ? overrides.availability : []);
      if (overrides.workMode !== undefined) setWorkMode(Array.isArray(overrides.workMode) ? overrides.workMode : []);
      if (overrides.dailyRateMin !== undefined) setDailyRateMin(String(overrides.dailyRateMin));
      if (overrides.dailyRateMax !== undefined) setDailyRateMax(String(overrides.dailyRateMax));
      if (overrides.openToMissions !== undefined) setOpenToMissions(!!overrides.openToMissions);
      if (overrides.preferredCurrency !== undefined) setPreferredCurrency(overrides.preferredCurrency ?? "");
      if (overrides.updatedInLastDays !== undefined) setUpdatedInLastDays(String(overrides.updatedInLastDays));
      if (overrides.sortBy !== undefined) setSortBy(overrides.sortBy);
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recruiters/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...filters,
          page: pageNum,
          useSemantic: filters.sortBy === "semantic",
          includeMatch: !!(
            filters.skills?.length ||
            filters.skillsOptional?.length ||
            filters.experienceMin != null ||
            filters.experienceMax != null ||
            (filters.experienceYearsAtCurrentMin != null || filters.experienceYearsAtCurrentMax != null) ||
            filters.location ||
            (filters.locations?.length ?? 0) > 0 ||
            filters.seniority?.length ||
            filters.salaryMin != null ||
            filters.salaryMax != null ||
            filters.dailyRateMin != null ||
            filters.dailyRateMax != null ||
            filters.openToMissions ||
            filters.updatedInLastDays != null ||
            filters.availability?.length ||
            filters.workMode?.length ||
            filters.industries?.length
          ),
        }),
      });
      if (!res.ok) {
        setResults([]);
        setTotal(0);
        return;
      }
      const data = await res.json();
      setResults(data.results ?? []);
      setTotal(data.total ?? 0);
      setFacets(data.facets ?? null);
      setSearchCenterDisplay(data.searchCenterDisplay ?? null);
      setLocationGeocodeFailed(!!data.locationGeocodeFailed);
      setPage(pageNum);
      updateUrl(filters, pageNum);
      pushRecent({ ...filters, page: pageNum });
      if (data.locationGeocodeFailed) toast.info("Lieu non reconnu pour le rayon; recherche par texte.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    doSearch(1);
  }

  function loadSavedSearch(id: string) {
    fetch(`/api/recruiters/saved-searches/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((saved) => {
        if (!saved?.filters) return;
        const f = saved.filters as Record<string, unknown>;
        if (typeof f.keywords === "string") setKeywords(f.keywords);
        if (typeof f.location === "string") setLocation(f.location);
        if (Array.isArray(f.locations)) setLocations(f.locations.map(String));
        if (f.locationRadiusKm != null) setLocationRadiusKm(String(f.locationRadiusKm));
        if (Array.isArray(f.seniority)) setSeniority(f.seniority.map(String));
        if (Array.isArray(f.skills)) setSkills(f.skills.map(String));
        if (Array.isArray(f.skillsOptional)) setSkillsOptional(f.skillsOptional.map(String));
        if (Array.isArray(f.skillsExcluded)) setSkillsExcluded(f.skillsExcluded.map(String));
        if (Array.isArray(f.languageIds)) setLanguageIds(f.languageIds.map(String));
        if (Array.isArray(f.companyNames)) setCompanyNames(f.companyNames.map(String));
        if (Array.isArray(f.industries)) setIndustries(f.industries.map(String));
        if (Array.isArray(f.educationLevels)) setEducationLevels(f.educationLevels.map(String));
        if (Array.isArray(f.certificationNames)) setCertificationNames(f.certificationNames.map(String));
        if (f.experienceMin != null) setExperienceMin(String(f.experienceMin));
        if (f.experienceMax != null) setExperienceMax(String(f.experienceMax));
        if (f.experienceYearsAtCurrentMin != null) setExperienceYearsAtCurrentMin(String(f.experienceYearsAtCurrentMin));
        if (f.experienceYearsAtCurrentMax != null) setExperienceYearsAtCurrentMax(String(f.experienceYearsAtCurrentMax));
        if (f.salaryMin != null) setSalaryMin(String(f.salaryMin));
        if (f.salaryMax != null) setSalaryMax(String(f.salaryMax));
        if (f.dailyRateMin != null) setDailyRateMin(String(f.dailyRateMin));
        if (f.dailyRateMax != null) setDailyRateMax(String(f.dailyRateMax));
        if (f.openToMissions === true) setOpenToMissions(true);
        if (f.updatedInLastDays != null) setUpdatedInLastDays(String(f.updatedInLastDays));
        if (Array.isArray(f.availability)) setAvailability(f.availability.map(String));
        if (Array.isArray(f.workMode)) setWorkMode(f.workMode.map(String));
        if (f.sortBy) setSortBy(f.sortBy as typeof sortBy);
        if (f.limit) setLimit(Number(f.limit) || 20);
        setAdvancedSearch(true);
        setCurrentSavedSearchId(id);
      });
  }

  function handleUpdateSavedSearch() {
    if (!currentSavedSearchId) return;
    setUpdatingSearch(true);
    fetch(`/api/recruiters/saved-searches/${currentSavedSearchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filters: getFilters() }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((updated) => {
        if (updated) {
          setSavedSearches((prev) => prev.map((s) => (s.id === currentSavedSearchId ? { ...s, filters: getFilters() } : s)));
        }
      })
      .finally(() => setUpdatingSearch(false));
  }

  function handleSaveSearch() {
    const name = saveSearchName.trim();
    if (!name) return;
    setSavingSearch(true);
    fetch("/api/recruiters/saved-searches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, filters: getFilters() }),
    })
      .then(async (r) => {
        if (r.ok) {
          const saved = await r.json();
          setSavedSearches((prev) => [saved, ...prev]);
          setSaveSearchName("");
          toast.success("Recherche enregistrée");
          return saved;
        }
        const err = await r.json().catch(() => ({}));
        toast.error(err.error ?? "Erreur lors de l'enregistrement. Réessayez.");
        return null;
      })
      .finally(() => setSavingSearch(false));
  }

  async function toggleFavorite(candidateId: string) {
    const isFav = favoriteIds.has(candidateId);
    if (isFav && !confirm("Retirer ce candidat des favoris ?")) return;
    const res = isFav
      ? await fetch(`/api/recruiters/favorites/${candidateId}`, { method: "DELETE" })
      : await fetch(`/api/recruiters/favorites/${candidateId}`, { method: "POST" });
    if (res.ok) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFav) next.delete(candidateId);
        else next.add(candidateId);
        return next;
      });
      if (isFav) setNoteOpenForId((id) => (id === candidateId ? null : id));
      toast.success(isFav ? "Retiré des favoris" : "Ajouté aux favoris");
    } else {
      const data = await res.json().catch(() => ({}));
      toast.error((data as { error?: string })?.error ?? "Une erreur s'est produite. Réessayez.");
    }
  }

  function exportResultsToCsv() {
    const escape = (s: string | null | undefined): string => {
      if (s == null) return "";
      const t = String(s);
      if (/[",\n\r]/.test(t)) return `"${t.replace(/"/g, '""')}"`;
      return t;
    };
    const hasDistance = filteredResults.some((c) => c.distanceKm != null);
    const header = ["Prénom", "Nom", "Titre", "Localisation", "Années exp.", "Séniorité", "Compétences", ...(hasDistance ? ["Distance (km)"] : []), "Lien"];
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const rows = filteredResults.map((c) => [
      escape(c.firstName),
      escape(c.lastName),
      escape(c.currentTitle),
      escape(c.location),
      c.yearsOfExperience != null ? String(c.yearsOfExperience) : "",
      escape(c.seniority ? (SENIORITY_OPTIONS.find((o) => o.value === c.seniority)?.label ?? c.seniority) : null),
      escape(c.skills?.map((s) => s.skill.name).join("; ") ?? null),
      ...(hasDistance ? [c.distanceKm != null ? String(c.distanceKm) : ""] : []),
      `${baseUrl}/dashboard/candidates/${c.id}`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cvtheque-resultats-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Export téléchargé");
  }

  async function openNoteEditor(candidateId: string) {
    if (noteOpenForId === candidateId) {
      setNoteOpenForId(null);
      return;
    }
    setNoteOpenForId(candidateId);
    if (favoriteNotes[candidateId] === undefined) {
      const res = await fetch(`/api/recruiters/favorites/${candidateId}`);
      if (res.ok) {
        const data = await res.json();
        setFavoriteNotes((prev) => ({ ...prev, [candidateId]: data.notes ?? "" }));
        setFavoriteStages((prev) => ({ ...prev, [candidateId]: data.pipelineStage ?? "" }));
      }
    }
  }

  async function updateFavoriteStage(candidateId: string, stage: string) {
    setFavoriteStages((prev) => ({ ...prev, [candidateId]: stage }));
    try {
      await fetch(`/api/recruiters/favorites/${candidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pipelineStage: stage || null }),
      });
    } catch {
      // revert on error
    }
  }

  async function saveNote(candidateId: string) {
    const notes = favoriteNotes[candidateId] ?? "";
    setSavingNote(true);
    try {
      const res = await fetch(`/api/recruiters/favorites/${candidateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes || null }),
      });
      if (res.ok) {
        setNoteOpenForId(null);
        toast.success("Note enregistrée");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error((data as { error?: string }).error ?? "Erreur lors de l'enregistrement. Réessayez.");
      }
    } finally {
      setSavingNote(false);
    }
  }

  async function addCandidateToPool(candidateId: string, poolId: string) {
    setAddingToPoolId(poolId);
    try {
      const res = await fetch(`/api/recruiters/talent-pools/${poolId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      if (res.ok) {
        setAddToPoolOpenForId(null);
        toast.success("Candidat ajouté au vivier");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error((data as { error?: string }).error ?? "Erreur. Réessayez.");
      }
    } finally {
      setAddingToPoolId(null);
    }
  }

  function copyProfileLink(candidateId: string) {
    const url = typeof window !== "undefined" ? `${window.location.origin}/dashboard/candidates/${candidateId}` : "";
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLinkId(candidateId);
      toast.success("Lien copié");
      setTimeout(() => setCopiedLinkId(null), 2000);
    });
  }

  async function sendConnectionRequestFromDrawer(candidateId: string, messageOverride?: string) {
    const message = messageOverride !== undefined ? messageOverride : connectionMessage.trim() || undefined;
    setSendingConnectionRequest(true);
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/connection-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setConnectionStatusForDrawer("pending");
        setShowConnectionFormInDrawer(false);
        setConnectionMessage("");
        toast.success("Demande de connexion envoyée");
      } else {
        toast.error((data as { error?: string }).error ?? "Impossible d’envoyer la demande.");
      }
    } finally {
      setSendingConnectionRequest(false);
    }
  }

  async function revealContactFromDrawer(candidateId: string) {
    if (revealedContactForDrawer) return;
    setLoadingRevealContact(true);
    try {
      const res = await fetch(`/api/recruiters/candidates/${candidateId}/reveal-contact`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRevealedContactForDrawer({ email: data.email ?? "", phone: data.phone ?? null });
        toast.success("Contact révélé");
      } else {
        toast.error((data as { error?: string }).error ?? "Impossible de révéler le contact.");
      }
    } finally {
      setLoadingRevealContact(false);
    }
  }

  async function addCandidateToSequence(candidateId: string, sequenceId: string) {
    setAddingToSequenceId(sequenceId);
    try {
      const res = await fetch(`/api/recruiters/outreach-sequences/${sequenceId}/recipients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId }),
      });
      if (res.ok) {
        setAddToSequenceOpenForId(null);
        toast.success("Candidat ajouté à la séquence");
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error((data as { error?: string }).error === "Candidate already in this sequence" ? "Déjà dans cette séquence" : (data as { error?: string }).error ?? "Erreur. Réessayez.");
      }
    } finally {
      setAddingToSequenceId(null);
    }
  }

  const PIPELINE_OPTIONS = [
    { value: "", label: "— Étape —" },
    { value: "new", label: "Nouveau" },
    { value: "contacted", label: "Contacté" },
    { value: "interview", label: "Entretien" },
    { value: "offer", label: "Offre" },
    { value: "hired", label: "Embauché" },
    { value: "rejected", label: "Refusé" },
  ];

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <a
        href="#candidates-results"
        className="sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:m-0 focus:min-h-[44px] focus:w-auto focus:overflow-visible focus:whitespace-normal focus:rounded-md focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-white focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--primary)]"
      >
        Aller à la liste des candidats
      </a>
      {/* Top bar: search + filters + recent searches inline */}
      <div className="mb-4 flex shrink-0 flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-xl text-xs"
            onClick={() => setRecentSearchesDrawerOpen(true)}
            aria-label="Ouvrir les recherches récentes"
          >
            <Clock className="h-4 w-4" />
            Récentes
            {recentSearches.length > 0 && (
              <span className="rounded-full bg-[var(--primary)]/20 px-1.5 py-0.5 text-[10px] font-medium text-[var(--primary)]">
                {recentSearches.length}
              </span>
            )}
          </Button>
          {total > 0 && (
            <span className="text-xs text-[var(--muted-foreground)]">
              <strong className="text-[var(--foreground)]">{total}</strong> résultat{total !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="relative flex min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              type="text"
              placeholder="Mots-clés (titre, technologies…)"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-[var(--input)] bg-[var(--background)] py-2 pl-10 pr-3 text-sm placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Mots-clés"
            />
          </div>
          <div className="relative flex min-w-0 flex-1 sm:max-w-[220px]">
            <Input
              type="text"
              placeholder="Ville, pays"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-2 px-3 text-sm placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
              aria-label="Localisation"
            />
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={loading}
            aria-busy={loading}
            className="h-11 shrink-0 gap-1.5 rounded-xl bg-[var(--primary)] px-5 text-white hover:bg-[var(--primary-hover)]"
          >
            {loading ? "…" : (
              <>
                <Search className="h-4 w-4" />
                Rechercher
              </>
            )}
          </Button>
          <div className="flex items-center gap-3 border-t border-[var(--border)] pt-3 sm:border-t-0 sm:pt-0">
            <button
              type="button"
              onClick={() => setFiltersPanelOpen((o) => !o)}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 ${
                filtersPanelOpen
                  ? "border-[var(--primary)] bg-[var(--secondary)] text-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
              }`}
              aria-expanded={filtersPanelOpen}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Filtres</span>
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-bold text-[var(--primary-foreground)]">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {activeFilterCount > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="h-9 gap-1.5 rounded-lg text-xs font-medium">
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser
              </Button>
            )}
          </div>
        </form>
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <div className="relative" ref={suggestionsDropdownRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-full text-xs font-medium"
              onClick={() => setSuggestionsDropdownOpen((o) => !o)}
              aria-expanded={suggestionsDropdownOpen}
              aria-haspopup="listbox"
            >
              Suggestions
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${suggestionsDropdownOpen ? "rotate-180" : ""}`} />
            </Button>
            {suggestionsDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                {[
                  { id: "Développeur", label: "Développeur", checked: keywords.includes("Développeur"), toggle: () => setKeywords((k) => (k.includes("Développeur") ? k.replace(/\bDéveloppeur\b/g, "").trim() : k ? `${k} Développeur` : "Développeur")) },
                  { id: "Paris", label: "Paris", checked: location === "Paris", toggle: () => setLocation((l) => (l === "Paris" ? "" : "Paris")) },
                  { id: "Confirmé", label: "Confirmé", checked: seniority.includes("mid_senior"), toggle: () => setSeniority((s) => (s.includes("mid_senior") ? s.filter((x) => x !== "mid_senior") : [...s, "mid_senior"])) },
                  { id: "Télétravail", label: "Télétravail", checked: workMode.includes("remote"), toggle: () => setWorkMode((w) => (w.includes("remote") ? w.filter((x) => x !== "remote") : [...w, "remote"])) },
                  { id: "React", label: "React", checked: keywords.includes("React"), toggle: () => setKeywords((k) => (k.includes("React") ? k.replace(/\bReact\b/g, "").trim() : k ? `${k} React` : "React")) },
                  { id: "5 ans", label: "5 ans d'exp.", checked: experienceMin === "5", toggle: () => setExperienceMin((e) => (e === "5" ? "" : "5")) },
                ].map((opt) => (
                  <label key={opt.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--muted)]/50">
                    <Checkbox checked={opt.checked} onCheckedChange={() => opt.toggle()} aria-label={opt.label} />
                    <span>{opt.label}</span>
                  </label>
                ))}
                <div className="border-t border-[var(--border)] px-3 py-2">
                  <Link href="/aide/recherche-ia" className="text-xs text-[var(--primary)] hover:underline">
                    Conseils recherche IA
                  </Link>
                </div>
              </div>
            )}
          </div>
          <div className="relative" ref={raccourcisDropdownRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-full text-xs font-medium"
              onClick={() => setRaccourcisDropdownOpen((o) => !o)}
              aria-expanded={raccourcisDropdownOpen}
              aria-haspopup="listbox"
            >
              Raccourcis
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${raccourcisDropdownOpen ? "rotate-180" : ""}`} />
            </Button>
            {raccourcisDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                {[
                  { id: "Disponible", label: "Disponible" },
                  { id: "MAJ 7 j", label: "MAJ 7 j" },
                  { id: "MAJ 30 j", label: "MAJ 30 j" },
                  { id: "Télétravail", label: "Télétravail" },
                  { id: "Senior 5+", label: "Senior 5+" },
                  { id: "Profil complet", label: "Profil complet" },
                ].map((opt) => (
                  <label key={opt.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-[var(--muted)]/50">
                    <Checkbox
                      checked={selectedRaccourcis.includes(opt.id)}
                      onCheckedChange={(checked) => {
                        setSelectedRaccourcis((prev) =>
                          checked ? [...prev, opt.id] : prev.filter((x) => x !== opt.id)
                        );
                      }}
                      aria-label={opt.label}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
                <div className="border-t border-[var(--border)] px-3 py-2">
                  <Button type="button" size="sm" className="w-full rounded-lg" onClick={applyRaccourcis}>
                    Appliquer
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        {offerSectors.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-2 mt-2">
            <span className="text-[11px] text-[var(--muted-foreground)] shrink-0">Secteur</span>
            {offerSectors.map(({ industry, count }) => (
              <button
                key={industry}
                type="button"
                onClick={() => {
                  const next = industries.includes(industry) ? industries.filter((i) => i !== industry) : [...industries, industry];
                  setIndustries(next);
                  doSearch(1, { industries: next.length ? next : undefined });
                  setFiltersPanelOpen(true);
                }}
                className={`rounded-full border px-2 py-1 text-[11px] font-medium transition-colors ${
                  industries.includes(industry)
                    ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--background)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/30 hover:text-[var(--primary)]"
                }`}
              >
                {industry} ({count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active filters pills */}
      {activeFilterCount > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {keywords.trim() && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Mots-clés : {keywords.slice(0, 20)}{keywords.length > 20 ? "…" : ""}
              <button type="button" onClick={() => { setKeywords(""); doSearch(1, { keywords: "" }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {location.trim() && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Lieu : {location}{locationRadiusKm.trim() ? ` (${locationRadiusKm} km)` : ""}
              <button type="button" onClick={() => { setLocation(""); setLocationRadiusKm(""); doSearch(1, { location: "", locationRadiusKm: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {skills.length > 0 && skills.slice(0, 3).map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
              {s}
              <button type="button" onClick={() => { const next = skills.filter((x) => x !== s); setSkills(next); doSearch(1, { skills: next.length ? next : undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--primary)]/20" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          ))}
          {skills.length > 3 && (
            <span className="rounded-full bg-[var(--muted)] px-2.5 py-1 text-xs text-[var(--muted-foreground)]">+{skills.length - 3}</span>
          )}
          {seniority.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Séniorité
              <button type="button" onClick={() => { setSeniority([]); doSearch(1, { seniority: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {(experienceMin.trim() || experienceMax.trim()) && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Exp. {[experienceMin, experienceMax].filter(Boolean).join("-")} ans
              <button type="button" onClick={() => { setExperienceMin(""); setExperienceMax(""); doSearch(1, { experienceMin: undefined, experienceMax: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {workMode.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Mode : {workMode.slice(0, 2).map((w) => WORK_MODE_OPTIONS.find((o) => o.value === w)?.label ?? w).join(", ")}{workMode.length > 2 ? "…" : ""}
              <button type="button" onClick={() => { setWorkMode([]); doSearch(1, { workMode: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {availability.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Disponibilité
              <button type="button" onClick={() => { setAvailability([]); doSearch(1, { availability: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {(salaryMin.trim() || salaryMax.trim()) && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Salaire {[salaryMin, salaryMax].filter(Boolean).join("-")} k€
              <button type="button" onClick={() => { setSalaryMin(""); setSalaryMax(""); doSearch(1, { salaryMin: undefined, salaryMax: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {(dailyRateMin.trim() || dailyRateMax.trim()) && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              TJM {[dailyRateMin, dailyRateMax].filter(Boolean).join("-")} €/j
              <button type="button" onClick={() => { setDailyRateMin(""); setDailyRateMax(""); doSearch(1, { dailyRateMin: undefined, dailyRateMax: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {openToMissions && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Ouvert aux missions
              <button type="button" onClick={() => { setOpenToMissions(false); doSearch(1, { openToMissions: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {preferredCurrency.trim() && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Devise : {preferredCurrency}
              <button type="button" onClick={() => { setPreferredCurrency(""); doSearch(1, { preferredCurrency: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {updatedInLastDays.trim() && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              MAJ {"<"} {updatedInLastDays} j
              <button type="button" onClick={() => { setUpdatedInLastDays(""); doSearch(1, { updatedInLastDays: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
          {industries.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)]">
              Secteur : {industries.slice(0, 2).join(", ")}{industries.length > 2 ? "…" : ""}
              <button type="button" onClick={() => { setIndustries([]); doSearch(1, { industries: undefined }); }} className="rounded-full p-0.5 hover:bg-[var(--muted)]" aria-label="Retirer"><X className="h-3 w-3" /></button>
            </span>
          )}
        </div>
      )}

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 gap-6 lg:gap-y-8 lg:grid-cols-[minmax(0,300px)_1fr] ${!filtersPanelOpen ? "lg:gap-x-0 lg:!grid-cols-[0fr_1fr]" : "lg:gap-x-8"}`}
        onWheel={handleWheelForward}
      >
        {/* Left: filters — collapsible on desktop like Offres d'emploi */}
        <aside
          className={`dashboard-left-column scroll-panel flex shrink-0 flex-col transition-[width,opacity] duration-200 lg:overflow-hidden ${
            filtersPanelOpen ? "w-full max-w-[300px] opacity-100" : "lg:w-0 lg:max-w-0 lg:opacity-0 lg:pointer-events-none"
          }`}
        >
      <Card className="overflow-hidden rounded-lg border border-[var(--border)] shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow)]">
        <CardContent className="p-4">
          <form onSubmit={handleSearch} className="focus-ring-brand space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--foreground)]">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                Filtres
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--primary)] px-1.5 text-xs font-medium text-[var(--primary-foreground)]">
                    {activeFilterCount}
                  </span>
                )}
              </h2>
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-8 gap-1 rounded-lg text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)]" disabled={activeFilterCount === 0}>
                <RotateCcw className="h-3.5 w-3.5" />
                Réinitialiser
              </Button>
            </div>
              <div className="flex flex-wrap items-center gap-2">
                {savedSearches.length > 0 && (
                  <select
                    className="h-9 rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none transition-all"
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id) loadSavedSearch(id);
                      e.target.value = "";
                    }}
                  >
                    <option value="">Charger une recherche</option>
                    {savedSearches.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {currentSavedSearchId && (
                    <Button type="button" variant="outline" size="sm" onClick={handleUpdateSavedSearch} disabled={updatingSearch} className="h-8 rounded-lg text-xs">
                      {updatingSearch ? "…" : "Mettre à jour"}
                    </Button>
                  )}
                  <Input
                    placeholder="Nom de la recherche"
                    value={saveSearchName}
                    onChange={(e) => setSaveSearchName(e.target.value)}
                    className="h-9 w-32 rounded-lg text-sm"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={handleSaveSearch} disabled={savingSearch || !saveSearchName.trim()} className="h-8 rounded-lg text-xs">
                    {savingSearch ? "…" : "Enregistrer"}
                  </Button>
                </div>
              </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 p-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Recherche</p>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-[var(--foreground)]">Mots-clés</Label>
                <Input type="text" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Titre, technologies…" className="h-9 w-full rounded-lg text-sm" title="Ex. : React Node (AND) ; React OR Vue" aria-label="Mots-clés" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-[var(--foreground)]">Localisation</Label>
                <div className="relative" ref={locationInputRef}>
                  <Input
                    type="text"
                    value={location}
                    onChange={(e) => { setLocation(e.target.value); setPlaceSuggestionsOpen(true); }}
                    onFocus={() => placeSuggestions.length > 0 && setPlaceSuggestionsOpen(true)}
                    placeholder="Ville, pays"
                    className="h-9 w-full rounded-lg text-sm"
                  />
                  {placeSuggestionsOpen && placeSuggestions.length > 0 && (
                    <ul className="absolute z-10 mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-lg max-h-48 overflow-y-auto">
                      {placeSuggestions.map((place) => (
                        <li key={place}>
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-left text-sm hover:bg-[var(--muted)]"
                            onClick={() => { setLocation(place); setPlaceSuggestionsOpen(false); setPlaceSuggestions([]); }}
                          >
                            {place}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAdvancedSearch((v) => !v)}
                  className="h-9 flex-1 rounded-lg text-xs"
                >
                  {advancedSearch ? "▲ Masquer avancé" : "▼ Filtres avancés"}
                </Button>
                <Button type="submit" disabled={loading} size="sm" className="h-9 shrink-0 rounded-lg px-4 bg-[var(--primary)] hover:bg-[var(--primary-hover)] font-medium" aria-busy={loading}>
                  {loading ? "…" : "Rechercher"}
                </Button>
              </div>
            </div>

            {advancedSearch && (
              <>
            <div className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-3 sm:grid-cols-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] col-span-2">Expérience & rémunération</p>
              <div className="space-y-1">
                <Label className="text-xs">Expérience (ans)</Label>
                <div className="flex gap-1.5">
                  <Input type="number" min={0} placeholder="Min" value={experienceMin} onChange={(e) => setExperienceMin(e.target.value)} className="h-9 text-sm rounded-lg" />
                  <Input type="number" min={0} placeholder="Max" value={experienceMax} onChange={(e) => setExperienceMax(e.target.value)} className="h-9 text-sm rounded-lg" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Ans dans l’entreprise actuelle</Label>
                <div className="flex gap-1.5">
                  <Input type="number" min={0} placeholder="Min" value={experienceYearsAtCurrentMin} onChange={(e) => setExperienceYearsAtCurrentMin(e.target.value)} className="h-9 text-sm rounded-lg" />
                  <Input type="number" min={0} placeholder="Max" value={experienceYearsAtCurrentMax} onChange={(e) => setExperienceYearsAtCurrentMax(e.target.value)} className="h-9 text-sm rounded-lg" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Salaire (k€)</Label>
                <div className="flex gap-1.5">
                  <Input type="number" min={0} placeholder="Min" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="h-9 text-sm rounded-lg" />
                  <Input type="number" min={0} placeholder="Max" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="h-9 text-sm rounded-lg" />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">TJM (€/jour)</Label>
                <div className="flex gap-1.5">
                  <Input type="number" min={0} placeholder="Min" value={dailyRateMin} onChange={(e) => setDailyRateMin(e.target.value)} className="h-9 text-sm rounded-lg" />
                  <Input type="number" min={0} placeholder="Max" value={dailyRateMax} onChange={(e) => setDailyRateMax(e.target.value)} className="h-9 text-sm rounded-lg" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="openToMissionsFilter" checked={openToMissions} onChange={(e) => setOpenToMissions(e.target.checked)} className="h-4 w-4 rounded border-[var(--input)]" />
                <Label htmlFor="openToMissionsFilter" className="text-xs cursor-pointer">Ouvert aux missions (freelance)</Label>
              </div>
              <div className="space-y-1">
                <Label htmlFor="preferredCurrencyFilter" className="text-xs">Devise préférée</Label>
                <select id="preferredCurrencyFilter" value={preferredCurrency} onChange={(e) => setPreferredCurrency(e.target.value)} className="h-9 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none">
                  <option value="">Toutes</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CHF">CHF</option>
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Profil mis à jour (jours)</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input type="number" min={1} max={365} placeholder="Ex. 7" value={updatedInLastDays} onChange={(e) => setUpdatedInLastDays(e.target.value)} className="h-9 w-24 text-sm rounded-lg" />
                  {[7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => { setUpdatedInLastDays(String(d)); doSearch(1, { updatedInLastDays: d }); }}
                      className={`h-9 rounded-lg px-2.5 text-xs font-medium transition-colors ${updatedInLastDays === String(d) ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]/80"}`}
                    >
                      {d} j
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-4 border-t border-[var(--border)] pt-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Lieux & compétences</p>
            <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/10 p-3 space-y-3">
              <Label className="text-xs">Lieux multiples (OR)</Label>
              <p className="text-[11px] text-[var(--muted-foreground)]">Si vide, le champ Localisation ci-dessus est utilisé.</p>
              <div className="flex flex-wrap gap-1.5">
                {locations.map((loc) => (
                  <span key={loc} className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-sm">
                    {loc}
                    <button type="button" onClick={() => setLocations((prev) => prev.filter((x) => x !== loc))} className="hover:text-[var(--destructive)]">×</button>
                  </span>
                ))}
                <Input
                  type="text"
                  placeholder="Ville ou pays, Entrée pour ajouter"
                  className="h-9 w-44 rounded-lg text-sm"
                  onKeyDown={(e) => {
                    const t = (e.target as HTMLInputElement).value.trim();
                    if (e.key === "Enter" && t && !locations.includes(t)) {
                      e.preventDefault();
                      setLocations((prev) => [...prev, t]);
                      (e.target as HTMLInputElement).value = "";
                    }
                  }}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Rayon (km)</Label>
              <Input type="number" min={0} placeholder="Optionnel" value={locationRadiusKm} onChange={(e) => setLocationRadiusKm(e.target.value)} className="h-9 w-24 rounded-lg text-sm" />
            </div>

            <div className="mt-4 space-y-2">
              <Label className="text-xs">Compétences (toutes requises)</Label>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-0.5 text-sm">
                    {s}
                    <button type="button" onClick={() => setSkills((prev) => prev.filter((x) => x !== s))} className="hover:text-[var(--destructive)]">×</button>
                  </span>
                ))}
                <div className="relative">
                  <Input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const first = skillSuggestions[0];
                        if (first && !skills.includes(first)) setSkills((prev) => [...prev, first]);
                      }
                    }}
                    placeholder="Ajouter..."
                    className="h-9 w-48 rounded-lg text-sm"
                  />
                  {skillSuggestions.length > 0 && (
                    <ul className="absolute top-full left-0 z-10 mt-1 max-h-40 w-56 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] py-1 shadow-md">
                      {skillSuggestions.map((name) => (
                        <li key={name}>
                          <button
                            type="button"
                            className="w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--muted)]"
                            onClick={() => {
                              if (!skills.includes(name)) setSkills((prev) => [...prev, name]);
                              setSkillInput("");
                              setSkillSuggestions([]);
                            }}
                          >
                            {name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-6">
              <div className="space-y-1.5">
                <Label className="text-xs text-[var(--muted-foreground)]">Au moins une (OR)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {skillsOptional.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs dark:bg-amber-900/30">
                      {s}
                      <button type="button" onClick={() => setSkillsOptional((prev) => prev.filter((x) => x !== s))} className="hover:text-destructive">×</button>
                    </span>
                  ))}
                  <Input
                    type="text"
                    placeholder="+ compétence"
                    className="w-28 text-xs"
                    onKeyDown={(e) => {
                      const t = (e.target as HTMLInputElement).value.trim();
                      if (e.key === "Enter" && t && !skillsOptional.includes(t)) {
                        e.preventDefault();
                        setSkillsOptional((prev) => [...prev, t]);
                        (e.target as HTMLInputElement).value = "";
                      }
                    }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[var(--muted-foreground)]">Exclure (NOT)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {skillsExcluded.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs dark:bg-red-900/30">
                      {s}
                      <button type="button" onClick={() => setSkillsExcluded((prev) => prev.filter((x) => x !== s))} className="hover:text-destructive">×</button>
                    </span>
                  ))}
                  <Input
                    type="text"
                    placeholder="+ exclure"
                    className="w-28 text-xs"
                    onKeyDown={(e) => {
                      const t = (e.target as HTMLInputElement).value.trim();
                      if (e.key === "Enter" && t && !skillsExcluded.includes(t)) {
                        e.preventDefault();
                        setSkillsExcluded((prev) => [...prev, t]);
                        (e.target as HTMLInputElement).value = "";
                      }
                    }}
                  />
                </div>
              </div>
            </div>
            {languagesList.length > 0 && (
              <div className="mt-4 space-y-2">
                <Label>Langues</Label>
                <div className="flex flex-wrap gap-2">
                  {languagesList.map((lang) => (
                    <label key={lang.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--muted)]/50">
                      <input
                        type="checkbox"
                        checked={languageIds.includes(lang.id)}
                        onChange={(e) => {
                          if (e.target.checked) setLanguageIds((prev) => [...prev, lang.id]);
                          else setLanguageIds((prev) => prev.filter((id) => id !== lang.id));
                        }}
                        className="h-4 w-4 rounded border-input"
                      />
                      {lang.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <Label className="text-sm">Ex-employeur (entreprise)</Label>
              <div className="flex flex-wrap gap-1.5">
                {companyNames.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs dark:bg-slate-800">
                    {c}
                    <button type="button" onClick={() => setCompanyNames((prev) => prev.filter((x) => x !== c))} className="hover:text-destructive">×</button>
                  </span>
                ))}
                <Input
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  placeholder="Nom entreprise, Entrée pour ajouter"
                  className="w-56 text-sm"
                  onKeyDown={(e) => {
                    const t = (e.target as HTMLInputElement).value.trim();
                    if (e.key === "Enter" && t && !companyNames.includes(t)) {
                      e.preventDefault();
                      setCompanyNames((prev) => [...prev, t]);
                      setCompanyInput("");
                    }
                  }}
                />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Label className="text-sm">Secteur (centres d&apos;intérêt candidat)</Label>
              <p className="text-xs text-[var(--muted-foreground)]">Candidats ayant indiqué au moins un de ces secteurs.</p>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...industriesList, ...offerSectors.map((s) => s.industry)])].sort().map((sector) => (
                  <label key={sector} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--muted)]/50">
                    <input
                      type="checkbox"
                      checked={industries.includes(sector)}
                      onChange={(e) => {
                        const next = e.target.checked ? [...industries, sector] : industries.filter((i) => i !== sector);
                        setIndustries(next);
                        doSearch(1, { industries: next.length ? next : undefined });
                      }}
                      className="h-4 w-4 rounded border-input"
                    />
                    {sector}
                  </label>
                ))}
                {industriesList.length === 0 && offerSectors.length === 0 && (
                  <span className="text-xs text-[var(--muted-foreground)]">Aucun secteur disponible. Créez des offres liées à une entreprise avec un secteur.</span>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Label className="text-sm">Niveau d&apos;études (diplôme)</Label>
              <div className="flex flex-wrap gap-2">
                {["Licence", "Master", "Doctorat", "PhD", "Bachelor", "BTS", "DUT", "Ingénieur", "MBA"].map((level) => (
                  <label key={level} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--muted)]/50">
                    <input
                      type="checkbox"
                      checked={educationLevels.includes(level)}
                      onChange={(e) => {
                        if (e.target.checked) setEducationLevels((prev) => [...prev, level]);
                        else setEducationLevels((prev) => prev.filter((l) => l !== level));
                      }}
                      className="h-4 w-4 rounded border-input"
                    />
                    {level}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Label className="text-sm">Certification</Label>
              <div className="flex flex-wrap gap-1.5">
                {certificationNames.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs dark:bg-emerald-900/30">
                    {c}
                    <button type="button" onClick={() => setCertificationNames((prev) => prev.filter((x) => x !== c))} className="hover:text-destructive">×</button>
                  </span>
                ))}
                <Input
                  type="text"
                  value={certificationInput}
                  onChange={(e) => setCertificationInput(e.target.value)}
                  placeholder="Nom certification, Entrée pour ajouter"
                  className="w-56 text-sm"
                  onKeyDown={(e) => {
                    const t = (e.target as HTMLInputElement).value.trim();
                    if (e.key === "Enter" && t && !certificationNames.includes(t)) {
                      e.preventDefault();
                      setCertificationNames((prev) => [...prev, t]);
                      setCertificationInput("");
                    }
                  }}
                />
              </div>
            </div>

            {savedSearches.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                <span className="text-sm font-medium text-[var(--muted-foreground)]">Recherches enregistrées :</span>
                {savedSearches.map((s) => (
                  <span key={s.id} className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-muted/30 px-3 py-1.5 text-sm">
                    {s.name}
                    <button type="button" onClick={() => loadSavedSearch(s.id)} className="font-medium text-primary hover:underline">Charger</button>
                    <label className="flex cursor-pointer items-center gap-1">
                      <input
                        type="checkbox"
                        checked={s.alertEnabled ?? false}
                        onChange={(e) => {
                          const v = e.target.checked;
                          fetch(`/api/recruiters/saved-searches/${s.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ alertEnabled: v, alertFrequency: v ? (s.alertFrequency || "daily") : null }),
                          }).then((r) => {
                            if (r.ok) setSavedSearches((prev) => prev.map((x) => (x.id === s.id ? { ...x, alertEnabled: v, alertFrequency: v ? (s.alertFrequency || "daily") : null } : x)));
                          });
                        }}
                        className="rounded"
                      />
                      <span className="text-[var(--muted-foreground)]">Alertes</span>
                    </label>
                    {s.alertEnabled && (
                      <select
                        value={s.alertFrequency ?? "daily"}
                        onChange={(e) => {
                          const v = e.target.value as "daily" | "weekly";
                          fetch(`/api/recruiters/saved-searches/${s.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ alertFrequency: v }),
                          }).then((r) => {
                            if (r.ok) setSavedSearches((prev) => prev.map((x) => (x.id === s.id ? { ...x, alertFrequency: v } : x)));
                          });
                        }}
                        className="max-w-[90px] rounded-lg border border-[var(--border)] bg-[var(--background)] px-1 py-0.5 text-xs"
                      >
                        <option value="daily">Quotidien</option>
                        <option value="weekly">Hebdo</option>
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const newName = window.prompt("Nouveau nom", s.name);
                        if (newName != null && newName.trim()) {
                          fetch(`/api/recruiters/saved-searches/${s.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ name: newName.trim() }),
                          }).then((r) => {
                            if (r.ok) setSavedSearches((prev) => prev.map((x) => (x.id === s.id ? { ...x, name: newName.trim() } : x)));
                          });
                        }
                      }}
                      className="text-[var(--muted-foreground)] hover:underline"
                    >
                      Renommer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("Supprimer cette recherche ?")) {
                          fetch(`/api/recruiters/saved-searches/${s.id}`, { method: "DELETE" }).then((r) => {
                            if (r.ok) setSavedSearches((prev) => prev.filter((x) => x.id !== s.id));
                          });
                        }
                      }}
                      className="text-[var(--destructive)] hover:underline"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-6">
              <div>
                <span className="block text-sm font-medium">Disponibilité</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {AVAILABILITY_OPTIONS.map((o) => (
                    <Button
                      key={o.value}
                      type="button"
                      variant={availability.includes(o.value) ? "default" : "secondary"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => toggleFilter(availability, setAvailability, o.value)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-sm font-medium">Mode de travail</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {WORK_MODE_OPTIONS.map((o) => (
                    <Button
                      key={o.value}
                      type="button"
                      variant={workMode.includes(o.value) ? "default" : "secondary"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => toggleFilter(workMode, setWorkMode, o.value)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <span className="block text-sm font-medium">Niveau d&apos;expérience</span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {SENIORITY_OPTIONS.map((o) => (
                    <Button
                      key={o.value}
                      type="button"
                      variant={seniority.includes(o.value) ? "default" : "secondary"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => toggleFilter(seniority, setSeniority, o.value)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs shrink-0">Trier</Label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="h-9 w-full rounded-lg border border-[var(--input)] bg-transparent px-2.5 text-xs"
                >
                  <option value="lastUpdated">Dernière MAJ</option>
                  <option value="experience">Expérience</option>
                  <option value="relevance">Pertinence</option>
                  <option value="semantic">Similarité (IA)</option>
                  <option value="matchScore">Complétion</option>
                  {location.trim() && locationRadiusKm.trim() && <option value="distance">Distance</option>}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs shrink-0">Par page</Label>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-[var(--input)] bg-transparent px-2.5 text-xs"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-4">
              <Button type="submit" disabled={loading} className="w-full h-10 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] font-medium" aria-busy={loading}>
                {loading ? "Recherche…" : "Rechercher"}
              </Button>
            </div>
            </>
            )}
          </form>
        </CardContent>
      </Card>
        </aside>

        {/* Right: results — only this area scrolls; pagination fixed at bottom */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div
            id="candidates-results"
            ref={resultsPanelRef}
            className="scroll-panel scroll-panel-results relative flex-1 min-h-0 overflow-y-auto"
            tabIndex={-1}
          >
            <BackToTop scrollRef={resultsPanelRef} />
      {loading && results.length === 0 ? (
        <div className="flex flex-col gap-4" aria-live="polite" aria-busy="true">
          <p className="text-sm text-[var(--muted-foreground)]">Recherche en cours…</p>
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="overflow-hidden rounded-2xl border-[var(--border)] animate-pulse">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="h-14 w-14 shrink-0 rounded-xl bg-[var(--muted)]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <div className="h-5 w-32 rounded bg-[var(--muted)]" />
                      <div className="h-5 w-24 rounded-full bg-[var(--muted)]" />
                      <div className="h-5 w-20 rounded-full bg-[var(--muted)]" />
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <div className="h-3.5 w-28 rounded bg-[var(--muted)]" />
                      <div className="h-3.5 w-16 rounded bg-[var(--muted)]" />
                      <div className="h-3.5 w-20 rounded bg-[var(--muted)]" />
                    </div>
                    <div className="h-4 w-full max-w-md rounded bg-[var(--muted)]" />
                    <div className="h-4 w-4/5 max-w-sm rounded bg-[var(--muted)]" />
                    <div className="flex gap-1.5 pt-1">
                      {[1, 2, 3, 4, 5, 6].map((j) => (
                        <div key={j} className="h-6 w-16 rounded-full bg-[var(--muted)]" />
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    <div className="h-9 w-9 rounded-full bg-[var(--muted)]" />
                    <div className="h-9 w-[100px] rounded-full bg-[var(--muted)]" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : results.length > 0 ? (
        <>
          {loading && (
            <div className="mb-3 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" role="status" aria-live="polite">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" aria-hidden />
              Mise à jour des résultats…
            </div>
          )}
          {results.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="relative flex flex-1 items-center gap-2 min-w-0 max-w-md">
                <Search className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <Input
                  type="text"
                  placeholder="Filtrer dans cette page (nom, titre, lieu, compétences…)"
                  value={searchWithinResults}
                  onChange={(e) => setSearchWithinResults(e.target.value)}
                  className="flex-1 rounded-xl border-[var(--input)] bg-[var(--background)] text-sm pr-9"
                  aria-label="Filtrer dans les résultats de la page"
                />
                {searchWithinResults.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchWithinResults("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                    aria-label="Effacer le filtre"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {searchWithinResults.trim() && (
                <span className="text-xs font-medium text-[var(--muted-foreground)] whitespace-nowrap">
                  {filteredResults.length} / {results.length}
                </span>
              )}
            </div>
          )}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2" aria-live="polite" aria-atomic="true" role="status">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--secondary-foreground)]">
                <span>{searchWithinLower ? `${filteredResults.length} sur ${total}` : total}</span> résultat{(searchWithinLower ? filteredResults.length : total) !== 1 ? "s" : ""}
                {total > 0 && !searchWithinLower && (
                  <span className="text-[var(--muted-foreground)] font-normal">
                    ({(page - 1) * limit + 1}-{Math.min(page * limit, total)})
                  </span>
                )}
              </p>
              {searchCenterDisplay && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/10 px-2.5 py-1 text-xs font-medium text-[var(--primary)]">
                  <MapPin className="h-3.5 w-3.5" />
                  Autour de {searchCenterDisplay.place}{searchCenterDisplay.radiusKm != null ? ` (${searchCenterDisplay.radiusKm} km)` : ""}
                </span>
              )}
              {locationGeocodeFailed && location.trim() && locationRadiusKm.trim() && (
                <span className="text-xs text-amber-600 dark:text-amber-400">Lieu non reconnu pour le rayon; recherche par texte.</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                <span className="shrink-0">Trier</span>
                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value as typeof sortBy); doSearch(1); }}
                  className="h-8 rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none"
                  aria-label="Trier les résultats"
                >
                  <option value="lastUpdated">Dernière MAJ</option>
                  <option value="experience">Expérience</option>
                  <option value="relevance">Pertinence</option>
                  <option value="semantic">Similarité (IA)</option>
                  <option value="matchScore">Complétion</option>
                  {location.trim() && locationRadiusKm.trim() && <option value="distance">Distance</option>}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                <span className="shrink-0">Page</span>
                <select
                  value={limit}
                  onChange={(e) => { const v = Number(e.target.value); setLimit(v); doSearch(1, { limit: v }); }}
                  className="h-8 rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 text-sm focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 outline-none"
                  aria-label="Résultats par page"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </label>
              <Button type="button" variant="outline" size="sm" onClick={exportResultsToCsv} disabled={filteredResults.length === 0} className="h-8 gap-1 rounded-lg text-xs" aria-label="Exporter les résultats en CSV">
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            </div>
          </div>
          {filteredResults.length > 0 && (
            <div className="mb-3">
              <p className="text-[11px] text-[var(--muted-foreground)] mb-1.5">Cliquer sur un nom pour l&apos;aperçu</p>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 scrollbar-thin" role="list">
                {filteredResults.slice(0, 12).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setProfileDrawerCandidate(c)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-left hover:bg-[var(--muted)]/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                    aria-label={`Aperçu de ${c.firstName} ${c.lastName}`}
                  >
                    <div className="h-6 w-6 shrink-0 rounded-full bg-[var(--primary)]/10 flex items-center justify-center text-[var(--primary)] font-medium text-xs overflow-hidden">
                      {c.profilePhotoUrl ? (
                        <Image src={c.profilePhotoUrl} alt="" width={24} height={24} className="h-full w-full object-cover" unoptimized={c.profilePhotoUrl.startsWith("/uploads/")} />
                      ) : (
                        <span>{(c.firstName?.[0] ?? "").toUpperCase()}{(c.lastName?.[0] ?? "").toUpperCase() || "?"}</span>
                      )}
                    </div>
                    <span className="text-xs font-medium truncate max-w-[100px]">{c.firstName} {c.lastName}</span>
                    {c.matchScore != null && (
                      <span className="shrink-0 rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">{c.matchScore}%</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
          {facets && (facets.skills.length > 0 || facets.locations.length > 0 || facets.experience.length > 0) && (
            <div className="mb-3 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 px-3 py-2">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-[11px]">
                {facets.skills.length > 0 && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[var(--muted-foreground)]">Compétences</span>
                    {facets.skills.map(({ value, count }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setAdvancedSearch(true);
                          const next = skills.includes(value) ? skills : [...skills, value];
                          doSearch(1, { skills: next });
                        }}
                        className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--primary)] hover:bg-[var(--primary)]/20"
                      >
                        {value} ({count})
                      </button>
                    ))}
                  </span>
                )}
                {facets.locations.length > 0 && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[var(--muted-foreground)]">Lieu</span>
                    {facets.locations.map(({ value, count }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setAdvancedSearch(true);
                          setFiltersPanelOpen(true);
                          doSearch(1, { location: value });
                        }}
                        className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium hover:bg-[var(--muted)]/80"
                      >
                        {value} ({count})
                      </button>
                    ))}
                  </span>
                )}
                {facets.experience.length > 0 && (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[var(--muted-foreground)]">Exp.</span>
                    {facets.experience.map(({ value, count }) => {
                      const [min, max] = value === "10+" ? [11, 99] : value === "0-2" ? [0, 2] : value === "3-5" ? [3, 5] : [6, 10];
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => {
                            setAdvancedSearch(true);
                            setFiltersPanelOpen(true);
                            doSearch(1, { experienceMin: min, experienceMax: max });
                          }}
                          className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium hover:bg-[var(--muted)]/80"
                        >
                          {value} ans ({count})
                        </button>
                      );
                    })}
                  </span>
                )}
              </div>
            </div>
          )}
          <ul className={`space-y-3 transition-opacity duration-200 ${loading ? "opacity-70" : "opacity-100"}`} role="list" aria-label="Liste des candidats">
            {filteredResults.length === 0 && results.length > 0 ? (
              <li>
                <Card className="overflow-hidden rounded-2xl border-[var(--border)]">
                  <CardContent className="py-10 text-center">
                    <p className="text-sm font-medium text-[var(--foreground)]">Aucun candidat ne correspond à ce filtre sur cette page.</p>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">Modifiez les mots-clés ci-dessus ou affichez plus de résultats en changeant la pagination.</p>
                    <Button type="button" variant="outline" size="sm" className="mt-4 rounded-lg" onClick={() => setSearchWithinResults("")}>
                      Effacer le filtre
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ) : (
            filteredResults.map((c) => (
              <li key={c.id}>
                <Card className="overflow-hidden rounded-2xl border border-[var(--border)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:shadow-[var(--shadow)] hover:border-[var(--border)] focus-within:ring-2 focus-within:ring-[var(--primary)] focus-within:ring-offset-2">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => setProfileDrawerCandidate(c)}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 rounded-xl text-left outline-none transition-colors hover:bg-[var(--muted)]/50 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2"
                        aria-label={`Voir le profil de ${c.firstName} ${c.lastName}`}
                      >
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] font-semibold text-lg">
                        {c.profilePhotoUrl ? (
                          <Image
                            src={c.profilePhotoUrl}
                            alt=""
                          width={56}
                          height={56}
                            className="h-full w-full object-cover"
                            unoptimized={c.profilePhotoUrl.startsWith("/uploads/")}
                          />
                        ) : (
                          <span>{(c.firstName?.[0] ?? "").toUpperCase()}{(c.lastName?.[0] ?? "").toUpperCase() || "?"}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[var(--foreground)]">{c.firstName} {c.lastName}</h3>
                          {c.currentTitle && <span className="text-sm text-[var(--muted-foreground)]">· {c.currentTitle}</span>}
                          {typeof c.profileCompleteness === "number" && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--muted)]/80 px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]" title="Complétion du profil">
                              <span className="h-1 w-8 overflow-hidden rounded-full bg-[var(--muted)]">
                                <span className="block h-full rounded-full bg-[var(--primary)]" style={{ width: `${c.profileCompleteness}%` }} />
                              </span>
                              {c.profileCompleteness}%
                            </span>
                          )}
                          {c.availability && c.availability !== "not_available" && (
                            <span className="rounded-full bg-[var(--status-success-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-success)]" title="Open to work">
                              Disponible
                            </span>
                          )}
                          {c.workMode && (
                            <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                              {WORK_MODE_OPTIONS.find((o) => o.value === c.workMode)?.label ?? c.workMode}
                            </span>
                          )}
                          {(c.dailyRateMin != null || c.dailyRateMax != null) && (
                            <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                              TJM {[c.dailyRateMin, c.dailyRateMax].filter((n): n is number => n != null).join("–")} €/j
                            </span>
                          )}
                          {c.openToMissions && (
                            <span className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">Ouvert aux missions</span>
                          )}
                          {c.preferredCurrency && (
                            <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">Devise {c.preferredCurrency}</span>
                          )}
                          {c.similarityScore != null && (
                            <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
                              {(c.similarityScore * 100).toFixed(0)}% similarité
                            </span>
                          )}
                          {c.matchScore != null && (
                            (c.matchExplanation ? (
                              <Tooltip content={c.matchExplanation} side="bottom" className="max-w-[280px]">
                                <span className="cursor-help rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                                  Match {c.matchScore}%
                                </span>
                              </Tooltip>
                            ) : (
                              <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                                Match {c.matchScore}%
                              </span>
                            ))
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted-foreground)]">
                          {c.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {c.location}
                              {c.distanceKm != null && (
                                <span className="text-[var(--primary)] font-medium">À {c.distanceKm < 1 ? `${Math.round(c.distanceKm * 1000)} m` : `${c.distanceKm.toFixed(1)} km`}</span>
                              )}
                            </span>
                          )}
                          {c.yearsOfExperience != null && <span>{c.yearsOfExperience} an{c.yearsOfExperience > 1 ? "s" : ""} exp.</span>}
                          {c.seniority && (
                            <span>{SENIORITY_OPTIONS.find((o) => o.value === c.seniority)?.label ?? c.seniority}</span>
                          )}
                          {c.updatedAt && (() => {
                            const days = Math.floor((Date.now() - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
                            if (days <= 0) return <span>Mis à jour aujourd&apos;hui</span>;
                            if (days === 1) return <span>Mis à jour hier</span>;
                            if (days < 30) return <span>Mis à jour il y a {days} jours</span>;
                            return <span>Mis à jour il y a {Math.floor(days / 30)} mois</span>;
                          })()}
                        </div>
                        {c.professionalSummary && <p className="mt-2 line-clamp-2 text-sm text-[var(--muted-foreground)]">{c.professionalSummary}</p>}
                        {c.skills?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {c.skills.slice(0, 6).map((s) => (
                              <span key={s.skill.name} className="rounded-full bg-[var(--secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--secondary-foreground)]">
                                {s.skill.name}
                              </span>
                            ))}
                            {c.skills.length > 6 && <span className="text-xs text-[var(--muted-foreground)]">+{c.skills.length - 6}</span>}
                          </div>
                        )}
                        {c.matchExplanation && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setMatchExplanationOpenForId((prev) => (prev === c.id ? null : c.id)); }}
                              className="text-xs font-medium text-[var(--primary)] hover:underline"
                            >
                              {matchExplanationOpenForId === c.id ? "▲ Masquer" : "▼ Pourquoi ce match ?"}
                            </button>
                            {matchExplanationOpenForId === c.id && (
                              <p className="mt-1 rounded-lg bg-[var(--muted)]/30 p-2 text-xs text-[var(--muted-foreground)]">{c.matchExplanation}</p>
                            )}
                          </div>
                        )}
                      </div>
                      </button>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(c.id)}
                            className="rounded-full p-2 transition-colors hover:bg-[var(--muted)]"
                            title={favoriteIds.has(c.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                          >
                            <Heart className={`h-5 w-5 ${favoriteIds.has(c.id) ? "fill-red-500 text-red-500" : "text-[var(--muted-foreground)]"}`} />
                          </button>
                          <Tooltip content="Copier le lien du profil" side="left">
                            <button
                              type="button"
                              onClick={() => copyProfileLink(c.id)}
                              className="rounded-full p-2 transition-colors hover:bg-[var(--muted)]"
                              title="Copier le lien"
                            >
                              {copiedLinkId === c.id ? (
                                <span className="text-[10px] font-medium text-[var(--primary)]">OK</span>
                              ) : (
                                <Link2 className="h-5 w-5 text-[var(--muted-foreground)]" />
                              )}
                            </button>
                          </Tooltip>
                          <Tooltip content="Inviter au réseau" side="left">
                            <button
                              type="button"
                              onClick={() => setProfileDrawerCandidate(c)}
                              className="rounded-full p-2 transition-colors hover:bg-[var(--muted)]"
                              title="Inviter au réseau"
                            >
                              <UserPlus className="h-5 w-5 text-[var(--muted-foreground)]" />
                            </button>
                          </Tooltip>
                          <div className="relative" ref={addToPoolOpenForId === c.id ? addToPoolDropdownRef : null}>
                            <button
                              type="button"
                              onClick={() => setAddToPoolOpenForId((prev) => (prev === c.id ? null : c.id))}
                              className="rounded-full p-2 transition-colors hover:bg-[var(--muted)]"
                              title="Ajouter au vivier"
                            >
                              <Users className="h-5 w-5 text-[var(--muted-foreground)]" />
                            </button>
                            {addToPoolOpenForId === c.id && (
                              <div className="absolute right-0 top-full z-20 mt-1 min-w-[180px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                                <p className="px-3 py-2 text-xs font-medium text-[var(--muted-foreground)]">Ajouter au vivier</p>
                                {talentPoolsLoading ? (
                                  <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                                ) : talentPoolsList.length === 0 ? (
                                  <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">
                                    Aucun vivier. <Link href="/dashboard/talent-pools" className="text-[var(--primary)] underline">Créer un vivier</Link>
                                  </p>
                                ) : (
                                  <ul className="max-h-48 overflow-y-auto">
                                    {talentPoolsList.map((pool) => (
                                      <li key={pool.id}>
                                        <button
                                          type="button"
                                          disabled={addingToPoolId !== null}
                                          onClick={() => addCandidateToPool(c.id, pool.id)}
                                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--muted)]/50 disabled:opacity-50"
                                        >
                                          <span className="truncate">{pool.name}</span>
                                          {addingToPoolId === pool.id ? <span className="text-xs">…</span> : <span className="text-[var(--primary)] text-xs font-medium">+</span>}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="relative" ref={addToSequenceOpenForId === c.id ? addToSequenceDropdownRef : null}>
                            <Tooltip content="Ajouter à une séquence" side="left">
                              <button
                                type="button"
                                onClick={() => setAddToSequenceOpenForId((prev) => (prev === c.id ? null : c.id))}
                                className="rounded-full p-2 transition-colors hover:bg-[var(--muted)]"
                                title="Ajouter à une séquence"
                              >
                                <Send className="h-5 w-5 text-[var(--muted-foreground)]" />
                              </button>
                            </Tooltip>
                            {addToSequenceOpenForId === c.id && (
                              <div className="absolute right-0 top-full z-20 mt-1 min-w-[180px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                                <p className="px-3 py-2 text-xs font-medium text-[var(--muted-foreground)]">Séquence</p>
                                {outreachSequencesLoading ? (
                                  <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                                ) : outreachSequencesList.length === 0 ? (
                                  <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">
                                    <Link href="/dashboard/outreach-sequences" className="text-[var(--primary)] underline">Créer une séquence</Link>
                                  </p>
                                ) : (
                                  <ul className="max-h-48 overflow-y-auto">
                                    {outreachSequencesList.map((seq) => (
                                      <li key={seq.id}>
                                        <button
                                          type="button"
                                          disabled={addingToSequenceId !== null}
                                          onClick={() => addCandidateToSequence(c.id, seq.id)}
                                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--muted)]/50 disabled:opacity-50"
                                        >
                                          <span className="truncate">{seq.name}</span>
                                          {addingToSequenceId === seq.id ? <span className="text-xs">…</span> : <span className="text-[var(--primary)] text-xs font-medium">+</span>}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}
                          </div>
                          {favoriteIds.has(c.id) && (
                            <button
                              type="button"
                              onClick={() => openNoteEditor(c.id)}
                              className="rounded-full p-2 text-sm font-medium transition-colors hover:bg-[var(--muted)]"
                              title="Note"
                            >
                              {favoriteNotes[c.id] ? "📝" : "Note"}
                            </button>
                          )}
                        </div>
                        <Button variant="default" size="sm" className="rounded-full gap-1.5" onClick={() => setProfileDrawerCandidate(c)}>
                          <User className="h-4 w-4" /> Voir le profil
                        </Button>
                      </div>
                    </div>
                    {noteOpenForId === c.id && (
                      <div className="mt-3 border-t border-[var(--border)] pt-3 space-y-3">
                        <div>
                          <Label className="text-xs">Étape</Label>
                          <select
                            value={favoriteStages[c.id] ?? ""}
                            onChange={(e) => updateFavoriteStage(c.id, e.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 text-sm"
                          >
                            {PIPELINE_OPTIONS.map((o) => (
                              <option key={o.value || "_"} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                        <Label className="text-xs">Votre note</Label>
                        <textarea
                          value={favoriteNotes[c.id] ?? ""}
                          onChange={(e) => setFavoriteNotes((prev) => ({ ...prev, [c.id]: e.target.value }))}
                          placeholder="Note privée sur ce candidat…"
                          className="mt-1 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-sm min-h-[60px]"
                          rows={2}
                        />
                        <div className="mt-1.5 flex gap-2">
                          <Button size="sm" disabled={savingNote} onClick={() => saveNote(c.id)}>
                            {savingNote ? "…" : "Enregistrer"}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setNoteOpenForId(null)}>
                            Annuler
                          </Button>
                        </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            )))}
          </ul>
        </>
      ) : !loading ? (
        <Card className="overflow-hidden rounded-2xl border-[var(--border)] shadow-[var(--shadow-sm)] animate-fade-in">
          <CardContent className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-foreground)]">
              <Search className="h-8 w-8" />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-[var(--foreground)]">Aucun résultat</h3>
            <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)] leading-relaxed">
              {location.trim() && locationRadiusKm.trim()
                ? "Avec un lieu et un rayon, seuls les candidats avec localisation géolocalisée sont pris en compte. Essayez d’élargir le rayon, de modifier le lieu ou de retirer le rayon pour rechercher par texte."
                : "Saisissez des mots-clés ou une localisation dans la barre de recherche, puis cliquez sur « Rechercher ». Ouvrez les filtres avancés pour affiner par compétences, expérience ou séniorité."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button
                variant="default"
                size="sm"
                className="rounded-lg gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary-hover)]"
                onClick={() => {
                  setFiltersPanelOpen(true);
                  requestAnimationFrame(() => {
                    const input = document.querySelector<HTMLInputElement>('input[aria-label="Mots-clés"]');
                    input?.focus?.();
                  });
                }}
              >
                <Search className="h-4 w-4" />
                Saisir une recherche
              </Button>
              <Button variant="outline" size="sm" className="rounded-lg" asChild>
                <Link href="/dashboard/offers">Voir mes offres</Link>
              </Button>
              <Button variant="link" size="sm" className="rounded-lg" asChild>
                <Link href="/aide/recherche-ia">Conseils recherche IA</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
        </div>
        {results.length > 0 && totalPages > 1 && (
          <div className="pagination-bar-holder">
            <PaginationBar
              page={page}
              totalPages={totalPages}
              onPageChange={(p) => doSearch(p)}
              total={total}
              pageSize={limit}
              label="résultats"
            />
          </div>
        )}
      </div>
      </div>
      <Drawer
        open={profileDrawerCandidate != null}
        onOpenChange={(open) => { if (!open) setProfileDrawerCandidate(null); }}
        title={profileDrawerCandidate ? `${profileDrawerCandidate.firstName} ${profileDrawerCandidate.lastName}` : undefined}
        side="right"
        className="max-w-[min(100vw,480px)]"
      >
        {profileDrawerCandidate && (
          <div className="flex flex-col gap-5 p-4 pb-8">
            {/* Header: avatar + meta */}
            <div className="flex items-start gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] font-semibold text-2xl">
                {profileDrawerCandidate.profilePhotoUrl ? (
                  <Image
                    src={profileDrawerCandidate.profilePhotoUrl}
                    alt=""
                    width={80}
                    height={80}
                    className="h-full w-full object-cover"
                    unoptimized={profileDrawerCandidate.profilePhotoUrl.startsWith("/uploads/")}
                  />
                ) : (
                  <span>
                    {(profileDrawerCandidate.firstName?.[0] ?? "").toUpperCase()}
                    {(profileDrawerCandidate.lastName?.[0] ?? "").toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                {profileDrawerCandidate.currentTitle && (
                  <p className="text-sm font-medium text-[var(--muted-foreground)]">{profileDrawerCandidate.currentTitle}</p>
                )}
                {typeof profileDrawerCandidate.profileCompleteness === "number" && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="h-1.5 flex-1 max-w-[100px] overflow-hidden rounded-full bg-[var(--muted)]">
                      <span
                        className="block h-full rounded-full bg-[var(--primary)]"
                        style={{ width: `${profileDrawerCandidate.profileCompleteness}%` }}
                      />
                    </span>
                    <span className="text-[11px] font-medium text-[var(--muted-foreground)]">Profil {profileDrawerCandidate.profileCompleteness}%</span>
                  </div>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {profileDrawerCandidate.availability && profileDrawerCandidate.availability !== "not_available" && (
                    <span className="rounded-full bg-[var(--status-success-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-success)]">Disponible</span>
                  )}
                  {profileDrawerCandidate.workMode && (
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                      {WORK_MODE_OPTIONS.find((o) => o.value === profileDrawerCandidate!.workMode)?.label ?? profileDrawerCandidate.workMode}
                    </span>
                  )}
                  {(profileDrawerCandidate.dailyRateMin != null || profileDrawerCandidate.dailyRateMax != null) && (
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                      TJM {[profileDrawerCandidate.dailyRateMin, profileDrawerCandidate.dailyRateMax].filter((n): n is number => n != null).join("–")} €/j
                    </span>
                  )}
                  {profileDrawerCandidate.openToMissions && (
                    <span className="rounded-full bg-[var(--primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">Ouvert aux missions</span>
                  )}
                  {profileDrawerCandidate.preferredCurrency && (
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">Devise {profileDrawerCandidate.preferredCurrency}</span>
                  )}
                  {profileDrawerCandidate.similarityScore != null && (
                    <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
                      {(profileDrawerCandidate.similarityScore * 100).toFixed(0)}% similarité
                    </span>
                  )}
                  {profileDrawerCandidate.matchScore != null && (
                    <span className="rounded-full bg-[var(--muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">Match {profileDrawerCandidate.matchScore}%</span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--muted-foreground)]">
                  {profileDrawerCandidate.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {profileDrawerCandidate.location}
                      {profileDrawerCandidate.distanceKm != null && (
                        <span className="text-[var(--primary)] font-medium">À {profileDrawerCandidate.distanceKm < 1 ? `${Math.round(profileDrawerCandidate.distanceKm * 1000)} m` : `${profileDrawerCandidate.distanceKm.toFixed(1)} km`}</span>
                      )}
                    </span>
                  )}
                  {profileDrawerCandidate.yearsOfExperience != null && (
                    <span>{profileDrawerCandidate.yearsOfExperience} an{profileDrawerCandidate.yearsOfExperience > 1 ? "s" : ""} d&apos;exp.</span>
                  )}
                  {profileDrawerCandidate.seniority && (
                    <span>{SENIORITY_OPTIONS.find((o) => o.value === profileDrawerCandidate!.seniority)?.label ?? profileDrawerCandidate.seniority}</span>
                  )}
                  {profileDrawerCandidate.updatedAt && (
                    <span>
                      {(() => {
                        const days = Math.floor((Date.now() - new Date(profileDrawerCandidate.updatedAt!).getTime()) / (1000 * 60 * 60 * 24));
                        if (days <= 0) return "Mis à jour aujourd'hui";
                        if (days === 1) return "Mis à jour hier";
                        if (days < 30) return `Mis à jour il y a ${days} jours`;
                        return `Mis à jour il y a ${Math.floor(days / 30)} mois`;
                      })()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick actions */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)]/5 p-3">
              <button
                type="button"
                onClick={() => copyProfileLink(profileDrawerCandidate.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                title="Copier le lien"
              >
                {copiedLinkId === profileDrawerCandidate.id ? (
                  <span className="text-[var(--primary)]">Lien copié</span>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    Copier le lien
                  </>
                )}
              </button>
              <div className="relative" ref={addToPoolOpenForId === profileDrawerCandidate.id ? addToPoolDropdownRef : null}>
                <button
                  type="button"
                  onClick={() => setAddToPoolOpenForId((prev) => (prev === profileDrawerCandidate.id ? null : profileDrawerCandidate.id))}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  title="Ajouter au vivier"
                >
                  <Users className="h-3.5 w-3.5" />
                  Ajouter au vivier
                </button>
                {addToPoolOpenForId === profileDrawerCandidate.id && (
                  <div className="absolute left-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                    <p className="px-3 py-2 text-xs font-medium text-[var(--muted-foreground)]">Choisir un vivier</p>
                    {talentPoolsLoading ? (
                      <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                    ) : talentPoolsList.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">
                        <Link href="/dashboard/talent-pools" className="text-[var(--primary)] underline">Créer un vivier</Link>
                      </p>
                    ) : (
                      <ul className="max-h-48 overflow-y-auto">
                        {talentPoolsList.map((pool) => (
                          <li key={pool.id}>
                            <button
                              type="button"
                              disabled={addingToPoolId !== null}
                              onClick={() => addCandidateToPool(profileDrawerCandidate.id, pool.id)}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--muted)]/50 disabled:opacity-50"
                            >
                              <span className="truncate">{pool.name}</span>
                              {addingToPoolId === pool.id ? <span className="text-xs">…</span> : <span className="text-[var(--primary)] text-xs font-medium">+</span>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <div className="relative" ref={addToSequenceOpenForId === profileDrawerCandidate.id ? addToSequenceDropdownRef : null}>
                <button
                  type="button"
                  onClick={() => setAddToSequenceOpenForId((prev) => (prev === profileDrawerCandidate.id ? null : profileDrawerCandidate.id))}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  title="Ajouter à une séquence d'outreach"
                >
                  <Send className="h-3.5 w-3.5" />
                  Séquences
                </button>
                {addToSequenceOpenForId === profileDrawerCandidate.id && (
                  <div className="absolute left-0 top-full z-20 mt-1 min-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--card)] py-1 shadow-lg">
                    <p className="px-3 py-2 text-xs font-medium text-[var(--muted-foreground)]">Ajouter à une séquence</p>
                    {outreachSequencesLoading ? (
                      <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">Chargement…</p>
                    ) : outreachSequencesList.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-[var(--muted-foreground)]">
                        <Link href="/dashboard/outreach-sequences" className="text-[var(--primary)] underline">Créer une séquence</Link>
                      </p>
                    ) : (
                      <ul className="max-h-48 overflow-y-auto">
                        {outreachSequencesList.map((seq) => (
                          <li key={seq.id}>
                            <button
                              type="button"
                              disabled={addingToSequenceId !== null}
                              onClick={() => addCandidateToSequence(profileDrawerCandidate.id, seq.id)}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--muted)]/50 disabled:opacity-50"
                            >
                              <span className="truncate">{seq.name}</span>
                              {addingToSequenceId === seq.id ? <span className="text-xs">…</span> : <span className="text-[var(--primary)] text-xs font-medium">+</span>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(profileDrawerCandidate.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--muted)]"
                title={favoriteIds.has(profileDrawerCandidate.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
              >
                <Heart className={`h-3.5 w-3.5 ${favoriteIds.has(profileDrawerCandidate.id) ? "fill-red-500 text-red-500" : "text-[var(--muted-foreground)]"}`} />
                {favoriteIds.has(profileDrawerCandidate.id) ? "Favori" : "Favoris"}
              </button>
              {favoriteIds.has(profileDrawerCandidate.id) && (
                <button
                  type="button"
                  onClick={() => { openNoteEditor(profileDrawerCandidate.id); setProfileDrawerCandidate(null); }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  {favoriteNotes[profileDrawerCandidate.id] ? "📝 Modifier la note" : "📝 Note"}
                </button>
              )}
            </div>

            {/* Réseau & contact */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/5 p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Réseau & contact</h4>
              <div className="mt-3 space-y-3">
                {connectionStatusForDrawer === "accepted" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden />
                      Connecté
                    </span>
                    {candidateUserIdForDrawer && (
                      <Button size="sm" className="rounded-lg gap-1.5" asChild>
                        <Link href={`/dashboard/messages?with=${encodeURIComponent(candidateUserIdForDrawer)}`} onClick={() => setProfileDrawerCandidate(null)}>
                          <MessageSquare className="h-4 w-4" />
                          Envoyer un message
                        </Link>
                      </Button>
                    )}
                  </div>
                )}
                {connectionStatusForDrawer === "pending" && (
                  <p className="text-sm text-[var(--muted-foreground)]">Demande de connexion envoyée · En attente de réponse du candidat.</p>
                )}
                {connectionStatusForDrawer === "none" && (
                  <div>
                    <p className="mb-2 text-xs text-[var(--muted-foreground)]">
                      La connexion permet la messagerie directe et une meilleure visibilité auprès du candidat.
                    </p>
                    {!showConnectionFormInDrawer ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg gap-1.5"
                        onClick={() => setShowConnectionFormInDrawer(true)}
                      >
                        <UserPlus className="h-4 w-4" />
                        Inviter au réseau
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <Label className="text-xs">Message optionnel (500 caractères max)</Label>
                        <textarea
                          value={connectionMessage}
                          onChange={(e) => setConnectionMessage(e.target.value.slice(0, 500))}
                          placeholder="Présentez-vous ou votre mission…"
                          className="w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm min-h-[80px]"
                          rows={3}
                        />
                        <p className="text-[11px] text-[var(--muted-foreground)]">{connectionMessage.length}/500</p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="rounded-lg"
                            disabled={sendingConnectionRequest}
                            onClick={() => sendConnectionRequestFromDrawer(profileDrawerCandidate.id)}
                          >
                            {sendingConnectionRequest ? "Envoi…" : "Envoyer la demande"}
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg" onClick={() => { setShowConnectionFormInDrawer(false); setConnectionMessage(""); }}>
                            Annuler
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {connectionStatusForDrawer === "declined" && (
                  <div className="space-y-2">
                    <p className="text-sm text-[var(--muted-foreground)]">Le candidat a décliné la demande. Vous pouvez renvoyer une invitation.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-lg gap-1.5"
                      disabled={sendingConnectionRequest}
                      onClick={() => sendConnectionRequestFromDrawer(profileDrawerCandidate.id, "")}
                    >
                      <UserPlus className="h-4 w-4" />
                      {sendingConnectionRequest ? "Envoi…" : "Renvoyer l’invitation"}
                    </Button>
                  </div>
                )}

                <div className="border-t border-[var(--border)] pt-3">
                  {revealedContactForDrawer ? (
                    <div className="space-y-1.5 text-sm">
                      <p className="font-medium text-[var(--foreground)]">Contact révélé</p>
                      <p className="flex items-center gap-2 text-[var(--muted-foreground)]">
                        <Mail className="h-4 w-4 shrink-0" />
                        <a href={`mailto:${revealedContactForDrawer.email}`} className="text-[var(--primary)] hover:underline">{revealedContactForDrawer.email}</a>
                      </p>
                      {revealedContactForDrawer.phone && (
                        <p className="text-[var(--muted-foreground)]">Tél. {revealedContactForDrawer.phone}</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-[var(--muted-foreground)] mb-2">Révéler l’email et le téléphone du candidat (compte dans votre quota mensuel).</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg gap-1.5"
                        disabled={
                          loadingRevealContact ||
                          (usageForDrawer?.monthlyContactLimit != null && (usageForDrawer?.contactsUsedThisMonth ?? 0) >= usageForDrawer.monthlyContactLimit)
                        }
                        onClick={() => revealContactFromDrawer(profileDrawerCandidate.id)}
                      >
                        {loadingRevealContact ? "…" : (
                          <>
                            <Mail className="h-4 w-4" />
                            Révéler le contact
                          </>
                        )}
                      </Button>
                      {usageForDrawer?.monthlyContactLimit != null && (
                        <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">
                          {usageForDrawer.contactsUsedThisMonth} / {usageForDrawer.monthlyContactLimit} contacts ce mois
                        </p>
                      )}
                      {usageForDrawer?.monthlyContactLimit != null && (usageForDrawer?.contactsUsedThisMonth ?? 0) >= usageForDrawer.monthlyContactLimit && (
                        <p className="mt-1.5 text-[11px]">
                          <Link href="/dashboard/plans" className="text-[var(--primary)] underline">Augmenter votre quota</Link>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Résumé */}
            {profileDrawerCandidate.professionalSummary ? (
              <section className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/5 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Résumé</h4>
                <p className="mt-2 text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{profileDrawerCandidate.professionalSummary}</p>
              </section>
            ) : null}

            {/* Compétences */}
            {profileDrawerCandidate.skills?.length ? (
              <section className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/5 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Compétences</h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profileDrawerCandidate.skills.map((s) => (
                    <span key={s.skill.name} className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs font-medium text-[var(--secondary-foreground)]">
                      {s.skill.name}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Explication du match */}
            {profileDrawerCandidate.matchExplanation ? (
              <section className="rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">Explication du match</h4>
                <p className="mt-2 text-sm text-[var(--foreground)] leading-relaxed">{profileDrawerCandidate.matchExplanation}</p>
              </section>
            ) : null}

            {/* Candidats similaires */}
            {(similarCandidatesLoading || similarCandidates.length >= 0) && (
              <section className="rounded-xl border border-[var(--border)] bg-[var(--muted)]/5 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">Candidats similaires</h4>
                {similarCandidatesLoading ? (
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">Chargement…</p>
                ) : similarCandidates.length === 0 ? (
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">Aucun candidat similaire trouvé.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {similarCandidates.map((sim) => (
                      <li key={sim.id}>
                        <Link
                          href={`/dashboard/candidates/${sim.id}`}
                          onClick={() => setProfileDrawerCandidate(null)}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-left text-sm transition-colors hover:border-[var(--primary)]/30 hover:bg-[var(--muted)]/30"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-[var(--foreground)]">
                              {sim.firstName} {sim.lastName}
                            </span>
                            {(sim.currentTitle || sim.location || sim.yearsOfExperience != null) && (
                              <p className="mt-0.5 truncate text-xs text-[var(--muted-foreground)]">
                                {[sim.currentTitle, sim.location, sim.yearsOfExperience != null ? `${sim.yearsOfExperience} an(s) exp.` : null].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">{sim.similarity}%</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* CTA principal + fermeture */}
            <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-4">
              <Button variant="default" size="sm" className="w-full rounded-lg gap-2" asChild>
                <Link href={`/dashboard/candidates/${profileDrawerCandidate.id}`} onClick={() => setProfileDrawerCandidate(null)}>
                  <ExternalLink className="h-4 w-4" />
                  Ouvrir le profil complet
                </Link>
              </Button>
              <p className="text-center text-[11px] text-[var(--muted-foreground)]">Échap pour fermer</p>
            </div>
          </div>
        )}
      </Drawer>

      <Drawer
        open={recentSearchesDrawerOpen}
        onOpenChange={setRecentSearchesDrawerOpen}
        title="Recherches récentes"
        side="right"
        className="max-w-[min(100vw,420px)]"
      >
        <div className="flex flex-col gap-4 p-4">
          {recentSearches.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)] py-4 text-center">
              Aucune recherche récente. Vos dernières recherches apparaîtront ici.
            </p>
          ) : (
            <>
              <ul className="space-y-2">
                {recentSearches.slice(0, MAX_RECENT).map((r, i) => {
                  const f = r as Record<string, unknown>;
                  const label = getRecentSearchLabel(f);
                  return (
                    <li key={i}>
                      <div className="group flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 transition-colors hover:border-[var(--primary)]/30 hover:bg-[var(--secondary)]/50">
                        <button
                          type="button"
                          onClick={() => {
                            applyRecentSearch(f);
                            setRecentSearchesDrawerOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left text-sm text-[var(--foreground)] hover:text-[var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 rounded"
                          title="Réutiliser cette recherche"
                        >
                          <span className="line-clamp-2">{label}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeRecentSearch(i);
                          }}
                          className="shrink-0 rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                          aria-label="Supprimer cette recherche récente"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs text-[var(--muted-foreground)]">
                Cliquez sur une ligne pour réutiliser les critères. La recherche se relancera après fermeture.
              </p>
            </>
          )}
          <p className="text-[11px] text-[var(--muted-foreground)] border-t border-[var(--border)] pt-3">Échap pour fermer</p>
        </div>
      </Drawer>
    </div>
  );
}
