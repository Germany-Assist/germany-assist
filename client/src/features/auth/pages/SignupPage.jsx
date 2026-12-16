import React from "react";
import SignupLayout from "../components/SignupLayout";
import SignupRoleChooser from "../components/SignupRoleChooser";
import { useSignup } from "../hooks/useSignup";

const SignupPage = () => {
  const { sidebarOpen, setSidebarOpen } = useSignup();

  return (
    <SignupLayout
      currentSidebarStep={0}
      roleConfig={null}
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
    >
      <SignupRoleChooser />
    </SignupLayout>
  );
};

export default SignupPage;
