import React from "react";
import { InfoSections } from "@/types/InitialStatus";
import InfoSectionDrawer from "./InfoSectionDrawer";

export default function InfoSectionsList({
  sections,
}: {
  sections: InfoSections[];
}) {
  if (!sections || sections.length === 0) return null;
  return (
    <div className="space-y-2 overflow-hidden bg-card">
      {sections.map((section, idx) => (
        <InfoSectionDrawer key={section.id ?? idx} sections={[section]} />
      ))}
    </div>
  );
}
