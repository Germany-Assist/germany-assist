import hashIdUtil from "../../utils/hashId.util.js";
import {
  DISPUTE_RESPONSE_DAYS,
  ESCROW_HOLD_DAYS,
  PLATFORM_FEE_RATE,
} from "../../configs/serverConfig.js";
import categoryRepository from "../category/category.repository.js";
import metaRepository from "./meta.repository.js";
import { SUPPORT_CONTACT_EMAIL } from "../../configs/support.config.js";

export const initCall = async () => {
  const allCat = await categoryRepository.getAllCategories();
  const categories = allCat.map((i) => ({
    title: i.title,
    label: i.label,
    id: hashIdUtil.hashIdEncode(i.id),
    subcategories:
      i.Subcategories &&
      i.Subcategories.map((sc) => ({
        title: sc.title,
        label: sc.label,
        id: hashIdUtil.hashIdEncode(sc.id),
      })),
  }));
  return {
    categories,
    platformFeeRate: PLATFORM_FEE_RATE,
    platformFeePercent: Number((PLATFORM_FEE_RATE * 100).toFixed(2)),
    escrowHoldDays: ESCROW_HOLD_DAYS,
    disputeResponseDays: DISPUTE_RESPONSE_DAYS,
    supportEmail: SUPPORT_CONTACT_EMAIL,
  };
};
export const metaCategoriesForRegister = async () => {
  const allCat = await categoryRepository.getCategoriesForRegister();
  const categories = allCat.map((i) => ({
    title: i.title,
    label: i.label,
    id: hashIdUtil.hashIdEncode(i.id),
    icon: i.icon,
    requirements: i.requirements,
  }));
  return { categories };
};
const metaServices = { initCall, metaCategoriesForRegister };

export default metaServices;
