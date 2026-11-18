import { Button, ToastProvider, useToast } from "@hako/ui";
import { useEffect } from "react";

function ShowOnMount() {
  const toast = useToast();
  useEffect(() => {
    toast.show({ message: "Imported 1,204 bookmarks · 37 duplicates skipped", tone: "success" });
  }, [toast]);
  return (
    <div style={{ minHeight: 140 }}>
      <Button icon="upload">Import</Button>
    </div>
  );
}

export const WithQueuedToast = () => (
  <ToastProvider>
    <ShowOnMount />
  </ToastProvider>
);
