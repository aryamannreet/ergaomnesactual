import { permanentRedirect } from "next/navigation";

/** The archive is now the Originals index. Old links keep working. */
export default function Archive() {
  permanentRedirect("/originals");
}
