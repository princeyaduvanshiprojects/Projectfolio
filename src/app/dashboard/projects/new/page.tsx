import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, getTechnologies } from "@/lib/queries/projects";
import { ProjectForm } from "@/components/projects/project-form";

export const metadata = {
  title: "Showcase New Project",
};

export default async function NewProjectPage() {
  const [{ userId }, categories, technologies] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    getTechnologies(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Showcase a new project
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Document your problem, solution, tech stack, and achievements. External links are optional.
        </p>
      </div>
      <ProjectForm
        mode="create"
        userId={userId}
        categories={categories}
        technologies={technologies}
      />
    </div>
  );
}
