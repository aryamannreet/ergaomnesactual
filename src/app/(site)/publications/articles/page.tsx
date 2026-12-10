import { PublicationsIndex } from "../../../../components/WritingIndex/PublicationsIndex";

export const metadata = { title: "Articles", alternates: { canonical: "/publications/articles" } };

export default function Articles() {
  return <PublicationsIndex tab="articles" />;
}
