import { ScrollReveal } from "../../components/Motion/ScrollReveal";

/** A template (unlike a layout) remounts on every navigation, so each page plays its entrance and scroll reveals afresh. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="enter">
      {children}
      <ScrollReveal />
    </div>
  );
}
