"use client";

import { useEffect } from "react";
import { GLASS } from "@/components/glass-scene";
import type { Form } from "@/components/forms";

// While this page is open, the floating droplets take this shape (blob.ts, forms.ts); leaving, they turn back
// into droplets. Only where the droplets exist: wide screens with a mouse.
export default function BlobForm({ form }: { form: Form }) {
  useEffect(() => {
    if (!matchMedia(GLASS).matches) return;
    const send = (f: Form | null) => {
      window.dispatchEvent(new CustomEvent("blob:form", { detail: f }));
    };
    send(form);
    return () => send(null);
  }, [form]);
  return null;
}
