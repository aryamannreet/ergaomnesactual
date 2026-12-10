"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { type DocumentActionComponent, useClient } from "sanity";
import { sanityEnv } from "../../src/lib/sanity/env";

export const PreviewAction: DocumentActionComponent = ({ id, type }) => {
  const client = useClient({ apiVersion: sanityEnv.apiVersion });
  const router = useRouter();
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  return {
    label: state === "error" ? "Preview unavailable · retry" : "Preview saved draft",
    disabled: state === "loading",
    onHandle: async () => {
      const token = client.config().token;
      if (!token) return setState("error");
      setState("loading");
      try {
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ id, type }),
        });
        if (!res.ok) return setState("error");
        router.push("/preview");
      } catch {
        setState("error");
      }
    },
  };
};
