import React from "react";
import SigninHeader from "../components/SigninHeader";
import SigninLeftPanel from "../components/SigninLeftPanel";
import SigninRightPanel from "../components/SigninRightPanel";

const SigninPage = () => {
  return (
    <div className="min-h-screen bg-paper font-sans text-ink-950">
      <SigninHeader />
      <div className="flex min-h-[calc(100vh-64px)]">
        <div className="hidden w-[380px] flex-shrink-0 lg:flex xl:w-[440px]">
          <SigninLeftPanel />
        </div>
        <SigninRightPanel />
      </div>
    </div>
  );
};

export default SigninPage;
