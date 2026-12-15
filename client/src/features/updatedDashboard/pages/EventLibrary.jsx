import React from "react";
import { Navigate } from "react-router-dom";

/**
 * Legacy Event Library URL. Events and past sessions now share one Events hub;
 * keep this route as a redirect so old links and bookmarks keep working.
 */
export default function EventLibrary() {
  return <Navigate to="/dashboard/events?view=library" replace />;
}
