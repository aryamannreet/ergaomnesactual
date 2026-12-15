import type { TextFn } from "../../lib/text/site-text";
import type { UseItLabels } from "./UseIt";

export const shareLabels = (t: TextFn): UseItLabels => ({
  cite: t("article.cite"), citePlain: t("article.citePlain"), citeBibtex: t("article.citeBibtex"), citeRis: t("article.citeRis"),
  share: t("article.share"), print: t("article.print"), copied: t("article.copied"), linkCopied: t("article.linkCopied"),
});
