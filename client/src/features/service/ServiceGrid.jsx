import React from "react";
import ServiceCard from "./ServiceCard";
import { useProfile } from "../../contexts/ProfileContext";

const ServiceGrid = ({ services = [], isSearching = false }) => {
  const { isInFavorite, toggleFavorite } = useProfile();

  if (services.length === 0) return null;

  return (
    <div
      className={`grid grid-cols-1 gap-5 transition-opacity duration-300 md:grid-cols-2 lg:grid-cols-3 ${
        isSearching ? "opacity-60" : "opacity-100"
      }`}
    >
      {services.map((service) => (
        <ServiceCard
          key={service.id}
          data={service}
          favorite={isInFavorite(service.id)}
          onFavoriteClick={() =>
            toggleFavorite({
              id: service.id,
              title: service.title,
              description: service.description,
            })
          }
        />
      ))}
    </div>
  );
};

export default ServiceGrid;
