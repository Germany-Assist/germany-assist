import { Loader, Loader2 } from "lucide-react";
import React from "react";

function LoadingIcon() {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-paper/80">
      <Loader className="animate-spin text-ink-700" />
    </div>
  );
}

export default LoadingIcon;
