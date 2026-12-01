import React from "react";
import { Navigate } from "react-router-dom";

/**
 * The legacy provider dashboard landing page is intentionally retired.
 * Providers use the newer /dashboard shell.
 */
export default function ServiceProviderGeneral() {
  return <Navigate to="/dashboard" replace />;
}
