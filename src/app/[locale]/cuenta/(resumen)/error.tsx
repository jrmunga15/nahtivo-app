"use client";

import { useEffect } from "react";
import ErrorScreen from "@/components/ErrorScreen";

export default function AccountError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorScreen account retry={retry} />;
}
