"use client";

import { useEffect, useRef } from "react";

/**
 * Records a profile view when a recruiter lands on a candidate profile page.
 * Calls POST /api/recruiters/candidates/[candidateId]/view once per mount.
 */
export function RecordProfileView({ candidateId }: { candidateId: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (!candidateId || sent.current) return;
    sent.current = true;
    fetch(`/api/recruiters/candidates/${candidateId}/view`, { method: "POST" }).catch(() => {});
  }, [candidateId]);

  return null;
}
