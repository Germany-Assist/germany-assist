import {
  signUpClient,
  signUpFreelancer,
  signUpCompany,
} from "../../api/authService";

export const SIGNUP_ROLE_IDS = ["client", "freelancer", "company"];

export const SIGNUP_ROLES = {
  client: {
    id: "client",
    legacyPath: "/signup/individual",
    path: "/signup/client",
    labelKey: "auth.roles.client",
    chooserDescKey: "auth.chooser.clientDesc",
    headingKey: "auth.basic.headingClient",
    subtitleKey: "auth.roles.clientSubtitle",
    finishSubKey: "auth.sidebar.steps.finishSubClient",
    trustKeys: [
      "auth.trust.paymentProtected",
      "auth.trust.reviewedCredentials",
      "auth.trust.freeToJoin",
    ],
    apiRole: "individual",
    postVerifyPath: "/onboarding",
    signup: (formData) => signUpClient(formData),
  },
  freelancer: {
    id: "freelancer",
    legacyPath: "/signup/provider?subRole=freelancer",
    path: "/signup/freelancer",
    labelKey: "auth.roles.freelancer",
    chooserDescKey: "auth.chooser.freelancerDesc",
    headingKey: "auth.basic.headingFreelancer",
    subtitleKey: "auth.roles.freelancerSubtitle",
    finishSubKey: "auth.sidebar.steps.finishSubFreelancer",
    trustKeys: [
      "auth.trust.manualReview",
      "auth.trust.platformFee",
      "auth.trust.manageServices",
    ],
    apiRole: "provider",
    subRole: "freelancer",
    postVerifyPath: "/dashboard",
    signup: (formData) => signUpFreelancer(formData),
  },
  company: {
    id: "company",
    legacyPath: "/signup/provider?subRole=company",
    path: "/signup/company",
    labelKey: "auth.roles.company",
    chooserDescKey: "auth.chooser.companyDesc",
    headingKey: "auth.basic.headingCompany",
    subtitleKey: "auth.roles.companySubtitle",
    finishSubKey: "auth.sidebar.steps.finishSubCompany",
    trustKeys: [
      "auth.trust.teamInvites",
      "auth.trust.manualReview",
      "auth.trust.businessRegistration",
    ],
    apiRole: "provider",
    subRole: "company",
    postVerifyPath: "/dashboard",
    signup: (formData) => signUpCompany(formData),
  },
};

export const resolveSignupRole = (pathname, subRole) => {
  if (pathname === "/signup/client" || pathname === "/signup/individual") {
    return "client";
  }
  if (pathname === "/signup/freelancer") return "freelancer";
  if (pathname === "/signup/company") return "company";
  if (pathname === "/signup/provider") {
    return subRole === "company" ? "company" : "freelancer";
  }
  return null;
};

/**
 * Builds the current role URL with an optional `step=verify` query while
 * preserving the legacy `/signup/provider?subRole=…` shape.
 */
export const buildSignupStepUrl = (location, searchParams, step) => {
  const params = new URLSearchParams();
  if (location.pathname === "/signup/provider") {
    const subRole = searchParams.get("subRole") || "freelancer";
    params.set("subRole", subRole);
  }
  if (step === "verify") params.set("step", "verify");
  const query = params.toString();
  return query ? `${location.pathname}?${query}` : location.pathname;
};
