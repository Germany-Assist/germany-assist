import React, { useState, useRef, useEffect } from "react";
import { MoreVertical } from "lucide-react";
import { useT } from "../../i18n";

const ActionMenu = ({ actions }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative text-right">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t("common.openActions", "Open actions menu")}
        aria-expanded={open}
        className="flex h-11 w-11 items-center justify-center rounded-md border border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-ink-950"
      >
        <MoreVertical size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-2 w-36 rounded-lg border border-paper-line bg-white shadow-lift">
          {actions
            .filter((i) => i.label)
            .map((action, idx) => (
              <button
                key={idx}
                onClick={() => {
                  action.onClick();
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-sm hover:bg-paper-subtle ${
                  action.danger
                    ? "text-red-700 hover:bg-red-50"
                    : "text-ink-700"
                }`}
              >
                {action.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
};

export default ActionMenu;
//
