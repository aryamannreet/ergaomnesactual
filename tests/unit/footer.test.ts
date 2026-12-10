import { describe, expect, it } from "vitest";
import { buildFooterGroups, footerDescription } from "../../src/lib/footer";

describe("footer", () => {
  it("drops a trailing tagline copy and ends with punctuation", () => {
    expect(footerDescription("Open to all perspectives. Towards all", "Towards all")).toBe("Open to all perspectives.");
    expect(footerDescription("A project", "Thought belongs to no one. Towards all.")).toBe("A project.");
  });
  it("dedupes links and gathers legal pages", () => {
    const groups = [
      { heading: "Explore", links: [{ label: "Originals", href: "/originals" }] },
      { heading: "Institution", links: [{ label: "Institutional register", href: "/institution" }, { label: "Contributor rights", href: "/institution/copyright" }] },
    ];
    const loose = [
      { label: "Institutional register", href: "https://ergaomnesactual.vercel.app/institution#register" },
      { label: "Privacy Policy", href: "https://ergaomnesactual.vercel.app/institution/privacy" },
    ];
    const out = buildFooterGroups(groups, loose, "Legal");
    expect(out.map((g) => g.heading)).toEqual(["Explore", "Institution", "Legal"]);
    expect(out[1].links).toHaveLength(1);
    expect(out[2].links.map((l) => l.href)).toEqual(["/institution/privacy", "/institution/copyright"]);
  });
});
