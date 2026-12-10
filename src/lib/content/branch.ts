export const BRANCHES = ["originals", "publications"] as const;
export type Branch = (typeof BRANCHES)[number];

export const BRANCH_LABEL: Record<Branch, string> = {
  originals: "Originals",
  publications: "Publications",
};

export const FOUNDER_AUTHOR_ID = process.env.NEXT_PUBLIC_FOUNDER_AUTHOR_ID?.trim() ?? "";

export function resolveBranch(override?: unknown, author?: string | null, founder = FOUNDER_AUTHOR_ID): Branch {
  if (override === "originals" || override === "publications") return override;
  return founder && author?.replace(/^drafts\./, "") === founder ? "originals" : "publications";
}

// Compare the author reference in Sanity. The projection returns only the branch,
// so a private or anonymous author reference never reaches a public DTO.
export const PRINCIPAL_AUTHOR = "coalesce(principalAuthor._ref, bylines[0].person._ref)";
export const AUTOMATIC_BRANCH = `select($founder != "" && ${PRINCIPAL_AUTHOR} == $founder => "originals", "publications")`;
export const EFFECTIVE_BRANCH = `select(branchOverride in ["originals", "publications"] => branchOverride, ${AUTOMATIC_BRANCH})`;
