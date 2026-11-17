import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { errorMessage } from "../api/error-message.js";
import { createProject, deleteProject, updateProject } from "../api/projects.js";
import { deleteTag, updateTag } from "../api/tags.js";
import { healthQuery, projectsQuery, tagsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { navLinkClass, smallButtonClass } from "./styles.js";

function Count({ n }: { n: number }) {
  return <span className="ml-auto text-stone-400 text-xs tabular-nums">{n}</span>;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="px-2 font-medium text-stone-400 text-xs uppercase tracking-wide">{children}</h2>
  );
}

const onError = (err: unknown) => window.alert(errorMessage(err));

export function Sidebar() {
  const projects = useQuery(projectsQuery);
  const tags = useQuery(tagsQuery);
  const health = useQuery(healthQuery);
  const navigate = useNavigate();
  const params = useParams({ strict: false });

  const createProjectMutation = useLibraryMutation(createProject);
  const renameProjectMutation = useLibraryMutation(({ id, name }: { id: string; name: string }) =>
    updateProject(id, { name }),
  );
  const deleteProjectMutation = useLibraryMutation(deleteProject);
  const renameTagMutation = useLibraryMutation(({ id, name }: { id: string; name: string }) =>
    updateTag(id, { name }),
  );
  const deleteTagMutation = useLibraryMutation(deleteTag);

  function handleNewProject() {
    const name = window.prompt("New project name")?.trim();
    if (name) createProjectMutation.mutate({ name }, { onError });
  }

  function handleRename(kind: "project" | "tag", id: string, current: string) {
    const name = window.prompt(`Rename ${kind}`, current)?.trim();
    if (!name || name === current) return;
    if (kind === "project") {
      renameProjectMutation.mutate({ id, name }, { onError });
      return;
    }
    renameTagMutation.mutate(
      { id, name },
      {
        onError,
        onSuccess: (tag) => {
          if (params.tagName !== current) return;
          void navigate({ to: "/tags/$tagName", params: { tagName: tag.name } });
        },
      },
    );
  }

  function handleDelete(kind: "project" | "tag", id: string, name: string) {
    const consequence =
      kind === "project" ? "Its items stay, without a project." : "It is removed from its items.";
    if (!window.confirm(`Delete ${kind} "${name}"? ${consequence}`)) return;
    const viewing = kind === "project" ? params.projectId === id : params.tagName === name;
    const onSuccess = () => {
      if (viewing) void navigate({ to: "/" });
    };
    const mutation = kind === "project" ? deleteProjectMutation : deleteTagMutation;
    mutation.mutate(id, { onError, onSuccess });
  }

  return (
    <aside className="space-y-6 md:w-56 md:shrink-0">
      <nav className="space-y-0.5">
        <Link to="/" activeOptions={{ exact: true }} className={navLinkClass}>
          Inbox
        </Link>
        <Link to="/all" className={navLinkClass}>
          All
        </Link>
        <Link to="/archived" className={navLinkClass}>
          Archived
        </Link>
      </nav>

      <section className="space-y-1">
        <div className="flex items-center pr-1">
          <SectionTitle>Projects</SectionTitle>
          <button
            type="button"
            className={`${smallButtonClass} ml-auto`}
            onClick={handleNewProject}
            title="New project"
          >
            + New
          </button>
        </div>
        {projects.isError && <p className="px-2 text-red-600 text-xs">{projects.error.message}</p>}
        {projects.data?.length === 0 && (
          <p className="px-2 text-stone-400 text-xs">No projects yet</p>
        )}
        <ul className="space-y-0.5">
          {projects.data?.map((project) => (
            <li key={project.id} className="group flex items-center">
              <Link
                to="/projects/$projectId"
                params={{ projectId: project.id }}
                className={`${navLinkClass} min-w-0 flex-1`}
              >
                <span className="truncate">{project.name}</span>
                <Count n={project.itemCount} />
              </Link>
              <span className="hidden shrink-0 group-focus-within:flex group-hover:flex">
                <button
                  type="button"
                  className={smallButtonClass}
                  onClick={() => handleRename("project", project.id, project.name)}
                  aria-label={`Rename project ${project.name}`}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className={smallButtonClass}
                  onClick={() => handleDelete("project", project.id, project.name)}
                  aria-label={`Delete project ${project.name}`}
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-1">
        <SectionTitle>Tags</SectionTitle>
        {tags.isError && <p className="px-2 text-red-600 text-xs">{tags.error.message}</p>}
        {tags.data?.length === 0 && <p className="px-2 text-stone-400 text-xs">No tags yet</p>}
        <ul className="space-y-0.5">
          {tags.data?.map((tag) => (
            <li key={tag.id} className="group flex items-center">
              <Link
                to="/tags/$tagName"
                params={{ tagName: tag.name }}
                className={`${navLinkClass} min-w-0 flex-1`}
              >
                <span className="truncate">#{tag.name}</span>
                <Count n={tag.itemCount} />
              </Link>
              <span className="hidden shrink-0 group-focus-within:flex group-hover:flex">
                <button
                  type="button"
                  className={smallButtonClass}
                  onClick={() => handleRename("tag", tag.id, tag.name)}
                  aria-label={`Rename tag ${tag.name}`}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className={smallButtonClass}
                  onClick={() => handleDelete("tag", tag.id, tag.name)}
                  aria-label={`Delete tag ${tag.name}`}
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {health.data && <p className="px-2 text-stone-400 text-xs">Hako v{health.data.version}</p>}
    </aside>
  );
}
