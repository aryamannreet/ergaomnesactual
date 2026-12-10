import type { ReactNode } from "react";
import "../../../styles/originals-theme.css";

/** Wraps every route under /originals in the scoped Originals colour theme. */
export default function OriginalsLayout({ children }: { children: ReactNode }) {
  return <div data-section="originals">{children}</div>;
}
