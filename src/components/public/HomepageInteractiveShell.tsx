// src/components/public/HomepageInteractiveShell.tsx
"use client";

import { useState } from "react";
import HomepageDashboardSection from "@/components/public/HomepageDashboardSection";

export default function HomepageInteractiveShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dashboardOpen, setDashboardOpen] = useState(true);

  return (
    <div
      onClickCapture={(e) => {
        const target = e.target as HTMLElement | null;
        const anchorOrBtn = target?.closest(
          'a[href="/client/dashboard"], a[href="#dashboard"], button[data-open-dashboard="true"]'
        );
        if (anchorOrBtn) {
          e.preventDefault();
          setDashboardOpen(true);
          requestAnimationFrame(() => {
            document
              .getElementById("dashboard")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
      }}
    >
      {children}

      <HomepageDashboardSection
        isOpen={dashboardOpen}
        onClose={() => setDashboardOpen(false)}
      />
    </div>
  );
}
