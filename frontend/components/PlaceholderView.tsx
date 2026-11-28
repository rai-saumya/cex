import React from "react";
import { Construction } from "lucide-react";

export function PlaceholderView({ title }: { title: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
      <Construction className="h-10 w-10 text-neutral-600" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-medium text-neutral-300">{title} isn't built yet</p>
        <p className="text-xs text-neutral-500 max-w-sm">
          This section is part of the visual layout but doesn't have working backend logic behind it in this demo.
        </p>
      </div>
    </div>
  );
}
