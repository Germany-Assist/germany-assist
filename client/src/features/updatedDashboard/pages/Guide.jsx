import React from "react";
import ActionDocs from "../../documentation/ActionDocs";
import { providerDocsConfig } from "../../documentation/providerDocs";

export default function Guide() {
  return <ActionDocs config={providerDocsConfig} />;
}
