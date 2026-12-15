import { createPortal } from "react-dom";

/**
 * Render dialogs at the document root so `position: fixed` always anchors to
 * the viewport. Any transformed, animated or clipped ancestor would otherwise
 * become the containing block and make a tall modal impossible to scroll.
 */
export default function ModalPortal({ children }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
