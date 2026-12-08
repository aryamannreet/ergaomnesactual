import { serializeJsonLd, type JsonLd as JsonLdData } from "../../lib/seo/jsonld";

/**
 * The ONE place in the app that uses dangerouslySetInnerHTML (a JSON-LD script cannot be rendered any other way,
 * because React HTML-escapes text children of <script>). The payload is built by our own pure functions from
 * validated data and serialised by serializeJsonLd, which escapes < > & so the value cannot close the element.
 * A test (tests/unit/jsonld.test.ts) fails if any other file uses dangerouslySetInnerHTML.
 */
export function JsonLd({ data }: { data: JsonLdData }) {
  // eslint-disable-next-line react/no-danger
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
