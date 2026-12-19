#!/usr/bin/env node
import {
  SentryApiClient,
  SentryApiError,
  checkSentryConnection,
} from "../../server/src/utils/sentryApi.util.js";

async function main() {
  try {
    const client = new SentryApiClient();
    const result = await checkSentryConnection(client);
    const verification = result.organizationVerified
      ? ", organization access verified"
      : "";
    console.log(
      `Sentry API connection OK: ${result.organizationCount} organization(s) visible${verification}.`,
    );
    if (!result.organizationVerified) {
      console.log(
        "Set SENTRY_ORG_SLUG in server/dev.env to enable organization-scoped API calls.",
      );
    }
  } catch (error) {
    if (error instanceof SentryApiError) {
      console.error(error.message);
    } else {
      console.error("Sentry API connection check failed unexpectedly");
    }
    process.exitCode = 1;
  }
}

await main();
