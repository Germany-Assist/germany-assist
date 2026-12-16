import {
  BadgeCheck,
  Briefcase,
  FileText,
  GraduationCap,
  Home,
  Languages,
  Plane,
  Sparkles,
  Users,
} from "lucide-react";

export const CATEGORY_ICONS = {
  "career-coaching": Briefcase,
  "certificate-recognition": BadgeCheck,
  "german-language": Languages,
  "translation-services": FileText,
  "visa-immigration": Plane,
  "recruitment-services": Users,
  "relocation-services": Home,
  "university-student-services": GraduationCap,
};

export const getCategoryIcon = (categoryTitle) =>
  CATEGORY_ICONS[categoryTitle] || Sparkles;

export const localizeCategoryLabel = (t, category) => {
  const title = category?.title || "";
  const fallback = category?.label || title;
  if (!title) return fallback;
  return t(`service.category.${title}`, fallback);
};
