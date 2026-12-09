"use client";
import { useEffect, useState } from "react";
import { ImageUploadField } from "UIcomponents/imageUpload/ImageUploadField";
import styles from "./ProjectsStep.module.css";
import type {
  CustomPortfolioProject,
  PortfolioProject,
} from "types/portfolioTypes";
import { getMyGuideReturns } from "serverActions/portfolio/getMyGuideReturns";
import type { StudentGuideReturn } from "serverActions/portfolio/guideReturns";
import SubmissionPicker from "./SubmissionPicker";

type ProjectsStepProps = {
  projects: PortfolioProject[];
  addProject: (project?: PortfolioProject) => void;
  updateProject: (id: string, project: PortfolioProject) => void;
  removeProject: (id: string) => void;
};

export default function ProjectsStep({
  projects,
  addProject,
  updateProject: updateDraftProject,
  removeProject,
}: ProjectsStepProps) {
  const [guideReturns, setGuideReturns] = useState<StudentGuideReturn[]>([]);
  const [isLoadingReturns, setIsLoadingReturns] = useState(true);
  const [returnsError, setReturnsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getMyGuideReturns()
      .then((result) => {
        if (!active) return;
        if (!result.success) {
          setReturnsError(result.message);
          return;
        }
        setGuideReturns(result.data);
      })
      .catch((error: unknown) => {
        console.error("Could not load submitted projects:", error);
        if (active) {
          setReturnsError("Could not load your submitted projects.");
        }
      })
      .finally(() => {
        if (active) setIsLoadingReturns(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const customProjects = projects.filter(
    (project): project is CustomPortfolioProject =>
      project.source !== "guideReturn"
  );

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <SubmissionPicker
        submissions={guideReturns}
        projects={projects}
        isLoading={isLoadingReturns}
        error={returnsError}
        onAdd={(returnId) =>
          addProject({
            id: crypto.randomUUID(),
            source: "guideReturn",
            returnId,
          })
        }
        onRemove={removeProject}
      />

      <section className={styles.customProjects} aria-labelledby="custom-projects-title">
        <div className={styles.customProjectsHeading}>
          <h2 id="custom-projects-title">Your own projects</h2>
        </div>
        <div className={styles.projectsList}>
          {customProjects.map((project) => {
            return (
              <ProjectCard
                key={project.id}
                project={project}
                index={projects.findIndex((item) => item.id === project.id)}
                updateProject={updateDraftProject}
                removeProject={removeProject}
              />
            );
          })}
        </div>

        {projects.length < 6 && (
          <button
            type="button"
            onClick={() => addProject()}
            className={styles.addProjectButton}
          >
            + Add your own project
          </button>
        )}

        {projects.length === 6 && (
          <p className={styles.maxProjects}>Maximum 6 projects reached</p>
        )}
      </section>
    </form>
  );
}

type ProjectCardProps = {
  project: CustomPortfolioProject;
  index: number;
  updateProject: ProjectsStepProps["updateProject"];
  removeProject: ProjectsStepProps["removeProject"];
};

function ProjectCard({
  project,
  index,
  updateProject: updateDraftProject,
  removeProject,
}: ProjectCardProps) {
  const [newTechnology, setNewTechnology] = useState("");

  const updateProject = <K extends keyof CustomPortfolioProject>(
    field: K,
    value: CustomPortfolioProject[K]
  ) => {
    updateDraftProject(project.id, { ...project, [field]: value });
  };

  const addTechnology = () => {
    const tech = newTechnology.trim();
    if (
      tech &&
      !project.technologies.some((t) => t.toLowerCase() === tech.toLowerCase())
    ) {
      updateProject("technologies", [...project.technologies, tech]);
      setNewTechnology("");
    }
  };

  const removeTechnology = (tech: string) => {
    updateProject(
      "technologies",
      project.technologies.filter((t) => t !== tech)
    );
  };

  return (
    <div className={styles.projectCard}>
      <div className={styles.projectHeader}>
        <span className={styles.projectNumber}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => removeProject(project.id)}
          className={styles.deleteButton}
          aria-label={`Remove ${project.title || "project"}`}
        >
          Remove project
        </button>
      </div>
      <ImageUploadField
        id={`project-image-${project.id}`}
        prefix={`portfolio-project-${index}`}
        label="Project image"
        description="JPG or PNG · wide images work best"
        value={project.imageUrl || ""}
        onChange={(url) => updateProject("imageUrl", url || null)}
      />

      <label className={styles.field}>
        <span>Project title</span>
        <input
          value={project.title}
          onChange={(e) => updateProject("title", e.target.value)}
          placeholder="Name of your project"
        />
      </label>

      <label className={styles.field}>
        <span>Description</span>
        <textarea
          rows={3}
          value={project.description}
          onChange={(e) => updateProject("description", e.target.value)}
          placeholder="What did you build? What was your role?"
        />
      </label>

      <div className={styles.field}>
        <span>Technologies</span>
        <div className={styles.technologies}>
          {project.technologies.map((tech) => (
            <button
              type="button"
              key={tech}
              onClick={() => removeTechnology(tech)}
              className={styles.techTag}
              aria-label={`Remove ${tech}`}
            >
              {tech} ×
            </button>
          ))}
        </div>
        <div className={styles.techInput}>
          <input
            aria-label="New technology"
            value={newTechnology}
            onChange={(e) => setNewTechnology(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTechnology();
              }
            }}
            placeholder="React, TypeScript, etc."
          />
          <button
            type="button"
            onClick={addTechnology}
            className={styles.addButton}
          >
            + Add
          </button>
        </div>
      </div>

      <div className={styles.twoColumns}>
        <label className={styles.field}>
          <span>Live link (optional)</span>
          <input
            type="url"
            value={project.liveUrl ?? ""}
            onChange={(e) => updateProject("liveUrl", e.target.value)}
            placeholder="https://project.com"
          />
        </label>
        <label className={styles.field}>
          <span>GitHub link (optional)</span>
          <input
            type="url"
            value={project.githubUrl ?? ""}
            onChange={(e) => updateProject("githubUrl", e.target.value)}
            placeholder="https://github.com/user/repo"
          />
        </label>
      </div>
    </div>
  );
}