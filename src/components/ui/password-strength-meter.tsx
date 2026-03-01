"use client";

import { getPasswordStrength, STRENGTH_LABELS, type PasswordStrengthLevel } from "@/lib/password-strength";

export function PasswordStrengthMeter({
  password,
  showLabel = true,
  className = "",
}: {
  password: string;
  showLabel?: boolean;
  className?: string;
}) {
  const { level, meetsMinimum } = getPasswordStrength(password);
  if (!password) return null;

  const colors: Record<PasswordStrengthLevel, string> = {
    0: "bg-red-500",
    1: "bg-orange-500",
    2: "bg-yellow-500",
    3: "bg-lime-500",
    4: "bg-green-600",
  };

  return (
    <div className={className}>
      <div className="flex gap-0.5">
        {([0, 1, 2, 3, 4] as const).map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-sm transition-colors ${
              i <= level ? colors[i] : "bg-muted"
            }`}
          />
        ))}
      </div>
      {showLabel && (
        <p
          className={`mt-1 text-xs ${
            meetsMinimum ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400"
          }`}
        >
          {STRENGTH_LABELS[level]}
          {!meetsMinimum && password.length >= 8 && " — ajoutez majuscule, chiffre ou caractère spécial"}
        </p>
      )}
    </div>
  );
}

export { getPasswordStrength } from "@/lib/password-strength";
