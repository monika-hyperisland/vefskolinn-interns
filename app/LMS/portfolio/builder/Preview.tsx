"use client";

import { useEffect, useState } from "react";
import { PortfolioView } from "app/components/portfolio/view/PortfolioView";
import { mockPublicPortfolio } from "utils/portfolio/mockPortfolio";
import type {
  LocalDraft,
  PublicPortfolio,
  ResolvedGuideReturn,
} from "types/portfolioTypes";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import styles from "./Preview.module.css";

type PreviewProps = {
  draft: LocalDraft;
};

export default function Preview({ draft }: PreviewProps) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [showExample, setShowExample] = useState(false);
  const [resolvedReturns, setResolvedReturns] = useState<{
    key: string;
    values: Record<string, ResolvedGuideReturn>;
  }>({ key: "", values: {} });
  const [returnsError, setReturnsError] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const references = draft.content.projects.flatMap((project) =>
    project.source === "guideReturn"
      ? [{ projectId: project.id, returnId: project.returnId }]
      : []
  );
  const returnIdsKey = [
    ...new Set(references.map((reference) => reference.returnId)),
  ]
    .sort()
    .join(",");

  useEffect(() => {
    if (!returnIdsKey) return;

    let active = true;
    getMyGuideReturns()
      .then((result) => {
        if (!active) return;
        if (!result.success) {
          console.error(
            "Could not load submitted projects for preview:",
            result.message
          );
          setReturnsError({
            key: returnIdsKey,
            message:
              "Could not load submitted project details for the preview. Your portfolio references are unchanged.",
          });
          return;
        }
        setReturnsError(null);
        const referencedIds = new Set(returnIdsKey.split(","));
        setResolvedReturns({
          key: returnIdsKey,
          values: Object.fromEntries(
            result.data
              .filter((item) => referencedIds.has(item.id))
              .map((item) => [
                item.id,
                {
                  title: item.projectName,
                  description: item.description,
                  imageUrl: item.imageUrl,
                  projectUrl: item.projectUrl,
                  liveVersion: item.liveVersion,
                },
              ])
          ),
        });
      })
      .catch((error: unknown) => {
        console.error("Could not load submitted projects for preview:", error);
        if (active) {
          setReturnsError({
            key: returnIdsKey,
            message:
              "Could not load submitted project details for the preview. Your portfolio references are unchanged.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [returnIdsKey]);

  const previewReturns: Record<string, ResolvedGuideReturn> =
    resolvedReturns.key === returnIdsKey
      ? Object.fromEntries(
          references.flatMap(({ projectId, returnId }) => {
            const resolved = resolvedReturns.values[returnId];
            return resolved ? [[projectId, resolved]] : [];
          })
        )
      : {};
  const previewContent: PublicPortfolio["content"] = {
    ...draft.content,
    projects: draft.content.projects.map((project) =>
      project.source === "guideReturn"
        ? { id: project.id, source: "guideReturn" }
        : project
    ),
  };

  // The example keeps the student's theme and accent, so a theme can be judged on a full page.
  const previewPortfolio: PublicPortfolio = showExample
    ? {
        content: {
          ...mockPublicPortfolio.content,
          theme: draft.content.theme,
          accentColor: draft.content.accentColor,
        },
      }
    : { content: previewContent, resolvedReturns: previewReturns };
  return (
    <section className={styles.preview} aria-label="Portfolio preview">
      <div className={styles.toolbar}>
        <div className={styles.previewLabel}>
          <span className={styles.dot} aria-hidden="true" />
          Portfolio preview
          {/* Not in the Figma toolbar: a quiet link, so the design stays the same. */}
          <button
            type="button"
            className={styles.exampleToggle}
            onClick={() => setShowExample((shown) => !shown)}
          >
            {showExample ? "Back to my draft" : "Show example"}
          </button>
        </div>
        <div className={styles.devices} role="group" aria-label="Preview device options">
          <button
            type="button"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            Desktop
          </button>
          <button
            type="button"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
          >
            Mobile
          </button>
        </div>
      </div>

      {returnsError?.key === returnIdsKey && (
        <p className={styles.resolutionError} role="alert">
          {returnsError.message}
        </p>
      )}

      <div className={styles.previewBody}>
        <div className={device === "mobile" ? styles.mobile : styles.desktop} data-device={device}>
          <PortfolioView portfolio={previewPortfolio} />
        </div>
      </div>

      <div className={styles.themeBar} aria-label="Preview theme options">
        <span>Theme</span>
        <div className={styles.themeButtons}>
          {(["minimal","editorial", "studio"] as const).map((theme) => (
            <button
              type="button"
              key={theme}
              disabled
              className={draft.content.theme === theme ? styles.selectedTheme : undefined}
              aria-label={`${draft.content.theme === theme ? "Selected " : ""}${theme.charAt(0).toUpperCase() + theme.slice(1)}`}
            >
              {theme.charAt(0).toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
