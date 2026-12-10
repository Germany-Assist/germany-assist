import React from "react";
import ActionDocs from "../../../documentation/ActionDocs";
import { adminDocsConfig } from "../../../documentation/adminDocs";

export default function AdminDocumentation() {
  return <ActionDocs config={adminDocsConfig} />;
}
