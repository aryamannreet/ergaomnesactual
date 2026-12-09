import type { TextFn } from "../text/site-text";
import type { GroupKey, InstrumentStatus } from "./registry";

export function statusLabel(t: TextFn, s: InstrumentStatus): string {
  switch (s) {
    case "adopted": return t("institution.status.adopted");
    case "pending": return t("institution.status.pending");
    case "pending-legal": return t("institution.status.pendingLegal");
    case "draft-legal": return t("institution.status.draftLegal");
    case "in-preparation": return t("institution.status.inPreparation");
  }
}

export function statusNotice(t: TextFn, s: InstrumentStatus, revision: string): string {
  switch (s) {
    case "adopted": return t("institution.notice.adopted");
    case "pending": return t("institution.notice.pending", { revision });
    case "pending-legal": return t("institution.notice.pendingLegal", { revision });
    case "draft-legal": return t("institution.notice.draftLegal", { revision });
    case "in-preparation": return "";
  }
}

export const groupTitle = (t: TextFn, g: GroupKey) => t(`institution.group.${g}.title` as "institution.group.legal.title");
export const groupText = (t: TextFn, g: GroupKey) => t(`institution.group.${g}.text` as "institution.group.legal.text");
export const groupKind = (t: TextFn, g: GroupKey) => t(`institution.kind.${g}` as "institution.kind.legal");
