"use client";

import type {
  GuideReturnPortfolioProject,
  PortfolioProject,
} from "types/portfolioTypes";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import styles from "./ProjectsStep.module.css";

type Props = {
  submissions: StudentGuideReturn[];
  projects: PortfolioProject[];
  isLoading: boolean;
  error: string | null;
  onAdd: (returnId: string) => void;
  onRemove: (projectId: string) => void;
};

const isGuideReturnProject = (
  project: PortfolioProject
): project is GuideReturnPortfolioProject => project.source === "guideReturn";

function SubmissionRow({
  submission,
  selected,
  selectionNumber,
  projectId,
  canSelect,
  onAdd,
  onRemove,
}: {
  submission: StudentGuideReturn;
  selected: boolean;
  selectionNumber?: number;
  projectId?: string;
  canSelect: boolean;
  onAdd: (returnId: string) => void;
  onRemove: (projectId: string) => void;
}) {
  const metadata = [
    submission.guideTitle,
    submission.moduleNumber ? `Module ${submission.moduleNumber}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li
      className={`${styles.submissionRow} ${selected ? styles.submissionSelected : ""}`}
    >
      <div className={styles.submissionImage}>
        {submission.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- guide submissions may use externally hosted images
          <img src={submission.imageUrl} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true" />
        )}
      </div>

      <div className={styles.submissionInfo}>
        <span className={styles.submissionTitle}>{submission.projectName}</span>
        {metadata && <span className={styles.submissionMetadata}>{metadata}</span>}
      </div>

      <button
        type="button"
        className={`${styles.submissionToggle} ${selected ? styles.submissionToggleSelected : ""}`}
        aria-label={
          selected
            ? `Remove ${submission.projectName} from portfolio`
            : `Add ${submission.projectName} to portfolio`
        }
        aria-pressed={selected}
        disabled={!selected && !canSelect}
        onClick={() => {
          if (selected && projectId) onRemove(projectId);
          else onAdd(submission.id);
        }}
      >
        {selected ? selectionNumber : "+"}
      </button>
    </li>
  );
}

export default function SubmissionPicker({
  submissions,
  projects,
  isLoading,
  error,
  onAdd,
  onRemove,
}: Props) {
  const selectedProjects = projects.filter(isGuideReturnProject);
  const selectedReturnIds = new Set(
    selectedProjects.map((project) => project.returnId)
  );
  const submissionsById = new Map(
    submissions.map((submission) => [submission.id, submission])
  );
  const canSelect = projects.length < 6;

  return (
    <section className={styles.submissionPicker} aria-labelledby="submission-picker-title">
      <div className={styles.submissionHeading}>
        <h2 id="submission-picker-title" className={styles.visuallyHidden}>
          Course submissions
        </h2>
        <span aria-live="polite">{projects.length}/6 selected</span>
      </div>

      {isLoading && <p role="status">Loading your submissions…</p>}
      {error && <p role="alert">{error}</p>}
      {!isLoading && !error && submissions.length === 0 && (
        <p>You have no submitted guide projects yet.</p>
      )}

      <ul className={styles.submissionList} aria-label="Your guide submissions">
        {selectedProjects.map((project) => {
          const submission = submissionsById.get(project.returnId);
          const projectIndex = projects.findIndex(
            (item) => item.id === project.id
          );
          if (!submission) {
            return (
              <li key={project.id} className={styles.submissionMissing}>
                <span>
                  {error
                    ? "Could not verify this submitted project."
                    : isLoading
                      ? "Loading submitted project…"
                      : "Submitted project is no longer available."}
                </span>
                <button
                  type="button"
                  aria-label="Remove unavailable submitted project"
                  onClick={() => onRemove(project.id)}
                >
                  Remove
                </button>
              </li>
            );
          }

          return (
            <SubmissionRow
              key={project.id}
              submission={submission}
              selected
              selectionNumber={projectIndex + 1}
              projectId={project.id}
              canSelect={canSelect}
              onAdd={onAdd}
              onRemove={onRemove}
            />
          );
        })}
        {submissions
          .filter((submission) => !selectedReturnIds.has(submission.id))
          .map((submission) => (
            <SubmissionRow
              key={submission.id}
              submission={submission}
              selected={false}
              canSelect={canSelect}
              onAdd={onAdd}
              onRemove={onRemove}
            />
          ))}
      </ul>

      <p className={styles.submissionNote}>
        New submissions appear here automatically. Only the ones you select are
        shown.
      </p>
    </section>
  );
}
