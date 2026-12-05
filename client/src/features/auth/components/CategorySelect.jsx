import React, { useState, useRef, useEffect } from "react";
import { fetchCategoriesForRegister } from "../../../api/meta.api";
import { useT } from "../../../i18n";

const MAX_FILES_PER_CATEGORY = 10;
const MAX_CATEGORIES = 1;
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

const CategorySelect = ({
  selectedCategories,
  onChange,
  onValidationChange,
}) => {
  const t = useT();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [categoryFiles, setCategoryFiles] = useState({});
  const [categories, setCategories] = useState([]);
  const dropdownRef = useRef(null);
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetchCategoriesForRegister();
        setCategories(response.categories);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };
    fetchCategories();
  }, []);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (onValidationChange) {
      const hasFiles = Object.values(categoryFiles).some(
        (files) => files && files.length > 0,
      );
      onValidationChange(hasFiles || selectedCategories.length === 0);
    }
  }, [categoryFiles, selectedCategories, onValidationChange]);

  const toggleCategory = (categoryId) => {
    if (selectedCategories.includes(categoryId)) {
      const newCategories = selectedCategories.filter((c) => c !== categoryId);
      onChange(newCategories);
      setCategoryFiles((prev) => {
        const newFiles = { ...prev };
        delete newFiles[categoryId];
        return newFiles;
      });
    } else {
      const oldCategoryId = selectedCategories[0] || null;
      const newCategories = [categoryId];
      onChange(newCategories);
      setCategoryFiles((prev) => {
        const newFiles = { ...prev };
        if (oldCategoryId) delete newFiles[oldCategoryId];
        newFiles[categoryId] = prev[categoryId] || [];
        return newFiles;
      });
    }
  };

  const getCategoryById = (id) => categories.find((c) => c.id === id);

  const getSelectedCategoryData = () =>
    selectedCategories.map((id) => getCategoryById(id)).filter(Boolean);

  const handleFileUpload = (categoryId, event) => {
    const files = Array.from(event.target.files);
    const currentFiles = categoryFiles[categoryId] || [];

    if (currentFiles.length + files.length > MAX_FILES_PER_CATEGORY) {
      alert(
        t(
          "auth.category.maxFilesPerCategory",
          "Maximum {count} files allowed per category",
          { count: MAX_FILES_PER_CATEGORY },
        ),
      );
      return;
    }

    const oversizedFiles = files.filter((file) => file.size > MAX_FILE_SIZE);
    if (oversizedFiles.length > 0) {
      alert(t("auth.file.tooLarge"));
      return;
    }

    const newFiles = [...currentFiles, ...files].slice(
      0,
      MAX_FILES_PER_CATEGORY,
    );
    setCategoryFiles((prev) => ({ ...prev, [categoryId]: newFiles }));

    onChange(selectedCategories, { categoryId, files: newFiles });
  };

  const removeFile = (categoryId, fileIndex) => {
    const currentFiles = categoryFiles[categoryId] || [];
    const newFiles = currentFiles.filter((_, index) => index !== fileIndex);
    setCategoryFiles((prev) => ({ ...prev, [categoryId]: newFiles }));
    onChange(selectedCategories, { categoryId, files: newFiles });
  };

  const formatFileSize = (bytes) => {
    const kb = Math.round(bytes / 1024);
    return `${kb} KB`;
  };

  const getFileExtension = (filename) => {
    return filename.split(".").pop().toUpperCase();
  };

  return (
    <div>
      <div className="relative" ref={dropdownRef}>
        <span
          id="category-trigger-label"
          className="block text-sm font-medium text-[rgb(var(--ink-900))] mb-2"
        >
          {t("auth.category.mainLabel")}{" "}
          <span className="text-[rgb(var(--ink-500))] font-normal text-xs">
            {t("auth.category.chooseOne")}
          </span>
        </span>

        <button
          type="button"
          aria-expanded={isDropdownOpen}
          aria-controls="category-listbox"
          aria-labelledby="category-trigger-label"
          className="flex w-full min-h-11 text-left items-center justify-between px-3 py-2.5 border-2 border-[rgb(var(--paper-line))] rounded-xl bg-white cursor-pointer transition-colors hover:border-[rgb(var(--ink-900))] focus:border-[rgb(var(--ink-900))] focus:shadow-[0_0_0_3px_rgb(var(--ink-900)_/_0.07)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ink-900))]"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          <div className="flex-1 flex flex-wrap gap-1.5">
            {selectedCategories.length === 0 ? (
              <span className="text-[rgb(var(--ink-300))] text-sm">
                {t("auth.category.placeholder")}
              </span>
            ) : (
              selectedCategories.map((id) => {
                const cat = getCategoryById(id);
                return (
                  <span
                    key={id}
                    className="text-xs px-2 py-0.5 rounded-full bg-[rgb(var(--paper-muted))] border border-paper-line text-[rgb(var(--ink-900))] font-medium"
                  >
                    {cat?.label || id}
                  </span>
                );
              })
            )}
          </div>
          <span
            aria-hidden="true"
            className={`text-[rgb(var(--ink-500))] text-xs transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
          >
            ▼
          </span>
        </button>

        {isDropdownOpen && (
          <div
            id="category-listbox"
            role="listbox"
            aria-labelledby="category-trigger-label"
            className="absolute top-full left-0 right-0 mt-1 bg-white border-2 border-[rgb(var(--ink-900))] rounded-xl z-50 max-h-[220px] overflow-y-auto shadow-lg"
          >
            {categories.map((category) => {
              const isSelected = selectedCategories.includes(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => toggleCategory(category.id)}
                  className={`flex w-full text-left items-center gap-3 px-3 py-2.5 min-h-11 cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[rgb(var(--ink-900))] ${
                    isSelected
                      ? "bg-[rgb(var(--paper-muted))] hover:bg-[rgb(var(--c-blue-100))]"
                      : "hover:bg-[rgb(var(--paper-muted))]"
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                      isSelected
                        ? "border-[rgb(var(--ink-900))] bg-[rgb(var(--ink-900))]"
                        : "border-[rgb(var(--paper-line))]"
                    }`}
                  >
                    {isSelected && (
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <span aria-hidden="true" className="text-lg">
                    {category.icon}
                  </span>
                  <span className="text-sm text-[rgb(var(--ink-900))]">
                    {category.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedCategories.length > 0 && (
        <div className="mt-5">
          <div className="text-xs font-semibold text-[rgb(var(--ink-500))] uppercase tracking-wider mb-3 pb-2 border-b border-[rgb(var(--paper-line))]">
            🏅 {t("auth.category.credentialsTitle")}{" "}
            <span className="font-normal text-[rgb(var(--ink-400))] text-[10px]">
              — {t("auth.category.credentialsMeta")}
            </span>
          </div>

          <div className="bg-[rgb(var(--paper-muted))] border border-paper-line rounded-lg p-3 mb-4">
            <p className="text-sm text-[rgb(var(--ink-500))] leading-relaxed">
              🏅 {t("auth.category.uploadInfo")}
            </p>
          </div>

          <div className="space-y-4">
            {getSelectedCategoryData().map((category) => {
              const files = categoryFiles[category.id] || [];
              const hasFiles = files.length > 0;

              return (
                <div
                  key={category.id}
                  className={`border-2 rounded-xl overflow-hidden ${hasFiles ? "border-green-500 bg-green-50" : "border-[rgb(var(--paper-line))]"}`}
                >
                  <div className="bg-[rgb(var(--paper-subtle))] px-4 py-3 border-b border-[rgb(var(--paper-line))] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{category.icon}</span>
                      <span className="text-sm font-bold text-[rgb(var(--ink-900))]">
                        {category.title}
                      </span>
                    </div>
                    {hasFiles && (
                      <span className="text-xs text-green-600 font-medium">
                        ✓{" "}
                        {t(
                          "auth.category.filesUploaded",
                          "Uploaded files: {count}",
                          { count: files.length },
                        )}
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="text-xs font-semibold text-[rgb(var(--ink-500))] uppercase tracking-wider mb-3">
                      {t("auth.category.accepted")}
                    </div>

                    <ul className="space-y-3 mb-4">
                      {category.requirements.map((req, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-300 mt-2 flex-shrink-0" />
                          <div className="flex-1">
                            <div className="text-sm font-semibold text-[rgb(var(--ink-900))]">
                              {req.icon} {req.title}
                              <span className="text-xs font-semibold ml-2 px-1.5 py-0.5 rounded-full bg-[rgb(var(--paper-muted))] text-[rgb(var(--ink-900))] border border-paper-line">
                                🏅 {req.badge}
                              </span>
                            </div>
                            <div className="text-xs text-[rgb(var(--ink-500))] mt-0.5 leading-relaxed">
                              {req.description}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>

                    <div>
                      <input
                        type="file"
                        id={`upload_${category.id}`}
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png"
                        multiple
                        onChange={(e) => handleFileUpload(category.id, e)}
                        disabled={files.length >= MAX_FILES_PER_CATEGORY}
                      />

                      {files.length === 0 ? (
                        <label
                          htmlFor={`upload_${category.id}`}
                          className="border-2 border-dashed border-[rgb(var(--paper-line))] rounded-lg p-4 text-center cursor-pointer hover:border-[rgb(var(--ink-900))] hover:bg-[rgb(var(--paper-muted))] transition-all block"
                        >
                          <div className="text-xl mb-1">📎</div>
                          <div className="text-sm font-medium text-[rgb(var(--ink-900))]">
                            {t("auth.category.clickUpload")}
                          </div>
                          <div className="text-xs text-[rgb(var(--ink-400))] mt-1">
                            {t("auth.category.fileSpecs")}
                          </div>
                        </label>
                      ) : (
                        <div className="space-y-2">
                          {files.map((file, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 p-2 border border-[rgb(var(--paper-line))] rounded-lg bg-white"
                            >
                              <div className="w-8 h-8 rounded-lg bg-[rgb(var(--paper-muted))] border border-paper-line flex items-center justify-center text-xs font-bold text-[rgb(var(--ink-900))]">
                                {getFileExtension(file.name)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-[rgb(var(--ink-900))] truncate">
                                  {file.name}
                                </div>
                                <div className="text-xs text-[rgb(var(--ink-400))]">
                                  {formatFileSize(file.size)}
                                </div>
                              </div>
                              <div className="text-green-500 text-sm">✓</div>
                              <button
                                type="button"
                                onClick={() => removeFile(category.id, index)}
                                className="text-[rgb(var(--ink-400))] hover:text-red-500 text-sm px-1"
                              >
                                ✕
                              </button>
                            </div>
                          ))}

                          {files.length < MAX_FILES_PER_CATEGORY && (
                            <label
                              htmlFor={`upload_${category.id}`}
                              className="border-2 border-dashed border-[rgb(var(--paper-line))] rounded-lg p-3 text-center cursor-pointer hover:border-[rgb(var(--ink-900))] hover:bg-[rgb(var(--paper-muted))] transition-all block"
                            >
                              <div className="text-sm font-medium text-[rgb(var(--ink-900))]">
                                + {t("auth.file.addMore")}
                              </div>
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedCategories.length === 0 && (
        <div className="text-center py-8 text-[rgb(var(--ink-500))] text-sm">
          {t("auth.category.emptyHint")}
        </div>
      )}
    </div>
  );
};

export default CategorySelect;
