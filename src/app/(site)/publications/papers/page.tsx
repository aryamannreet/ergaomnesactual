import { PublicationsIndex } from "../../../../components/WritingIndex/PublicationsIndex";

export const metadata = { title: "Papers", alternates: { canonical: "/publications/papers" } };

export default function Papers() {
  return <PublicationsIndex tab="papers" />;
}
