import { getTechnologies } from "@/lib/queries/projects";
import { TechnologyManager } from "./technology-manager";

export const metadata = { title: "Admin — Technologies" };

export default async function AdminTechnologiesPage() {
  const technologies = await getTechnologies();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Technology Tags</h1>
        <p className="mt-1 text-sm text-text-muted">Manage standardized stack tags used in project publishing and filters.</p>
      </div>
      <TechnologyManager technologies={technologies} />
    </div>
  );
}
