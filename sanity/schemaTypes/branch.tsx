import { defineField, useFormValue } from "sanity";
import { BRANCHES, BRANCH_LABEL, resolveBranch } from "../../src/lib/content/branch";

type Reference = { _ref?: string };

function AutomaticBranch() {
  const principal = useFormValue(["principalAuthor"]) as Reference | undefined;
  const bylines = useFormValue(["bylines"]) as { person?: Reference }[] | undefined;
  return <output>{BRANCH_LABEL[resolveBranch(undefined, principal?._ref ?? bylines?.[0]?.person?._ref)]}</output>;
}

export function branchFields(group: string) {
  return [
    defineField({ name: "branchMigrated", type: "boolean", group, hidden: true, readOnly: true }),
    defineField({ name: "principalAuthor", title: "Principal author", type: "reference", to: [{ type: "person" }], group, description: "When empty, classification follows the first byline. Public credit and consent stay in Credits." }),
    defineField({ name: "automaticBranch", title: "Automatic branch", type: "string", group, readOnly: true, components: { input: AutomaticBranch } }),
    defineField({
      name: "branchOverride", title: "Branch override", type: "string", group,
      description: "Leave empty to follow the principal author. Set an explicit branch for collaborative works or to publish founder-authored work through Publications.",
      options: { list: BRANCHES.map((value) => ({ value, title: BRANCH_LABEL[value] })) },
      readOnly: ({ currentUser }) => !currentUser?.roles.some(({ name }) => name === "administrator" || name === "admin"),
    }),
  ];
}
