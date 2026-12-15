import React, { useMemo } from "react";
import { Select } from "../updatedDashboard/ui";

const FALLBACK_TIMEZONES = [
  "UTC",
  "Europe/Berlin",
  "Europe/London",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Amsterdam",
  "Europe/Vienna",
  "Europe/Zurich",
  "Europe/Warsaw",
  "Europe/Istanbul",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Bangkok",
  "Australia/Sydney",
  "Pacific/Honolulu",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Africa/Lagos",
];

function supportedTimeZones() {
  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      const zones = Intl.supportedValuesOf("timeZone");
      if (Array.isArray(zones) && zones.length > 0) {
        return Array.from(new Set(["UTC", ...zones])).sort((a, b) =>
          a.localeCompare(b),
        );
      }
    }
  } catch {
    // Fall through to the curated fallback list.
  }
  return FALLBACK_TIMEZONES;
}

export default function TimezoneSelect({ value, onChange, ...props }) {
  const options = useMemo(() => {
    const zones = supportedTimeZones();
    if (value && !zones.includes(value)) return [value, ...zones];
    return zones;
  }, [value]);

  return (
    <Select
      value={value || "Europe/Berlin"}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    >
      {options.map((timezone) => (
        <option key={timezone} value={timezone}>
          {timezone}
        </option>
      ))}
    </Select>
  );
}
