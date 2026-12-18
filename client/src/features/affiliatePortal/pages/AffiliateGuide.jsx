import React from "react";
import { useT } from "../../../i18n";
import { Card, CardHeader, C, PageHeader, TYPE_SCALE } from "../../updatedDashboard/ui";

/**
 * Static affiliate help page (ADR 0014 D4). Content mirrors what the code
 * enforces: 30-day first-touch cookie, 1% lifetime per-order commission,
 * 14-day review window, €50 threshold with rollover, SEPA-only payouts.
 */
export default function AffiliateGuide() {
  const t = useT();
  const rate = "1%";
  const minimum = "50,00 €";
  const sections = [1, 2, 3, 4, 5, 6].map((n) => ({
    title: t(`affiliate.guide.section${n}Title`),
    body: t(`affiliate.guide.section${n}Body`, { rate, minimum }),
  }));

  return (
    <div style={{ maxWidth: 720 }}>
      <PageHeader
        title={t("affiliate.guide.title")}
        subtitle={t("affiliate.guide.subtitle")}
      />
      <div style={{ display: "grid", gap: 12 }}>
        {sections.map((section) => (
          <Card key={section.title}>
            <CardHeader title={section.title} />
            <p
              style={{
                margin: 0,
                padding: 16,
                fontSize: TYPE_SCALE.body,
                color: C.text,
                lineHeight: 1.6,
              }}
            >
              {section.body}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
