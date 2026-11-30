import React from "react";
import { Menu, X } from "lucide-react";
import SignupHeader from "./SignupHeader";
import SignupSidebar from "./SignupSidebar";
import { useT } from "../../../i18n";

const SignupLayout = ({
  currentSidebarStep,
  children,
  sidebarOpen,
  setSidebarOpen,
}) => {
  const t = useT();
  return (
    <div className="flex h-screen flex-col bg-white font-sans text-ink-950">
      <SignupHeader />

      <div className="flex h-[calc(100vh-64px)] flex-1 overflow-hidden">
        <aside
          id="signup-progress"
          aria-label={t("auth.progress.label")}
          className={`
 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
 fixed z-40 flex h-full w-[280px] flex-shrink-0 flex-col
 overflow-y-auto border-r border-paper-line bg-paper-subtle px-6 py-8
 transition-transform duration-300 ease-in-out
 lg:static lg:translate-x-0
 `}
        >
          <SignupSidebar currentStep={currentSidebarStep} />
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            aria-label={t("auth.progress.close")}
            className="fixed inset-0 z-30 cursor-default bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 overflow-y-auto bg-white">
          <div className="flex min-h-full flex-col items-center px-4 py-10 sm:px-10 sm:py-14">
            <div className="w-full max-w-xl">{children}</div>
          </div>
        </main>

        <button
          type="button"
          aria-label={
            sidebarOpen ? t("auth.progress.close") : t("auth.progress.open")
          }
          aria-expanded={sidebarOpen}
          aria-controls="signup-progress"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-ink-900 text-white shadow-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900 lg:hidden"
        >
          {sidebarOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
};

export default SignupLayout;
