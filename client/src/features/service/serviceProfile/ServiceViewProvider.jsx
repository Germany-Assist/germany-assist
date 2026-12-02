import React from "react";
import { Navigate, useParams } from "react-router-dom";

/**
 * Legacy provider service URL. The management view now lives inside the
 * provider console at /dashboard/services/:serviceId so providers keep their
 * navigation, messages and actions in one shell. Keep this route as a
 * permanent redirect: notification links and bookmarks point here.
 */
const ServiceViewProvider = () => {
  const { id } = useParams();
  return <Navigate to={`/dashboard/services/${id}`} replace />;
};

export default ServiceViewProvider;
