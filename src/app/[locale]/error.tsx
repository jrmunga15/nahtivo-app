"use client";

import { useEffect } from "react";
import ErrorScreen from "@/components/ErrorScreen";

export default function LocaleError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorScreen retry={retry} />;
}
