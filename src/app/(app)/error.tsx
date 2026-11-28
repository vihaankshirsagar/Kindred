"use client";

import { useEffect } from "react";
import { Alert, Button } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-lg py-16">
      <Alert tone="error" title="This page didn't load.">
        The database may be down for a moment. Try again, and if it keeps happening, let an admin know.
      </Alert>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
