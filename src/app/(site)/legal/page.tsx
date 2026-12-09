import { permanentRedirect } from "next/navigation";

/** Short address for the legal group of instruments. */
export default function Legal() {
  permanentRedirect("/institution/legal");
}
