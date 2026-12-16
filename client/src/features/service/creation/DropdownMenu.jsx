import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, ArrowDown } from "lucide-react";
import { useT } from "../../../i18n/index.jsx";

const DropdownMenu = ({
  categories = [],
  selectedValue,
  onSelect,
  placeholder,
  disabled = false,
}) => {
  const t = useT();
  const [isOpen, setIsOpen] = useState(false);
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const dropdownRef = useRef(null);
  const scrollRef = useRef(null);

  // Find the label of the currently selected item from the list
  const selectedItem = categories.find((c) => c.id === selectedValue);

  const handleScrollDetection = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      // Show arrow if there is more than 5px left to scroll
      setShowScrollIndicator(scrollTop + clientHeight < scrollHeight - 5);
    }
  };

  useEffect(() => {
    if (isOpen) {
      // Check scroll status immediately on open
      const timer = setTimeout(handleScrollDetection, 50);

      const handleClickOutside = (event) => {
        if (
          dropdownRef.current &&
          !dropdownRef.current.contains(event.target)
        ) {
          setIsOpen(false);
        }
      };

      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        clearTimeout(timer);
      };
    }
  }, [isOpen]);

  return (
    <div
      className={`relative w-full transition-opacity duration-300 ${
        isOpen ? "z-50" : "z-30"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      ref={dropdownRef}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex min-h-11 w-full items-center justify-between rounded-lg border bg-white px-3.5 text-[14px] font-medium transition-colors
 ${isOpen ? "border-ink-900 ring-1 ring-ink-900" : "border-ink-300"}
 text-ink-950 
 ${!disabled && "hover:border-brand-600"}
 `}
      >
        <span className="truncate pr-2">
          {selectedItem
            ? selectedItem.label
            : placeholder || t("service.create.selectOption")}
        </span>
        <ChevronDown
          size={18}
          className={`flex-shrink-0 transition-transform duration-300 ${
            isOpen ? "rotate-180 text-ink-900" : "text-ink-500"
          }`}
        />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border border-paper-line bg-white shadow-lift">
          <div
            ref={scrollRef}
            onScroll={handleScrollDetection}
            className="p-1 max-h-60 overflow-y-auto no-scrollbar scroll-smooth"
          >
            {categories.length > 0 ? (
              categories.map((cat) => {
                const isSelected = selectedValue === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelect(cat);
                      setIsOpen(false);
                    }}
                    className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13.5px] transition-colors
 ${
   isSelected
     ? "bg-ink-100 text-ink-950"
     : "text-ink-600 hover:bg-paper-subtle hover:text-ink-950 "
 }`}
                  >
                    <span className="truncate">{cat.label}</span>
                    {isSelected && (
                      <Check size={16} className="text-ink-900 flex-shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-3 text-center text-[12.5px] text-ink-500">
                {t("service.create.noOptions")}
              </div>
            )}
          </div>

          {showScrollIndicator && (
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex h-10 items-end justify-center pb-1">
              <ArrowDown
                size={14}
                className="rounded-full bg-white text-ink-900"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DropdownMenu;
