"use client";

import Link from "next/link";
import { Button } from "../../components/Button";
import { DirectoryPage } from "../../components/Branch/Directory";

export default function SiteError({ reset }: { reset: () => void }) {
  return <DirectoryPage title="This page is temporarily unavailable">
    <div role="alert"><p>Try again or return to Erga Omnes.</p><Button onClick={reset}>Try again</Button></div>
    <p><Link href="/">Return home</Link></p>
  </DirectoryPage>;
}
