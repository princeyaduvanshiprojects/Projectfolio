import Link from "next/link";
import { ArrowRight, Brain, Cpu, Database, FlaskConical, Globe, Layers, Shield, Smartphone, Wifi } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { getCategories } from "@/lib/queries/projects";

export const metadata = {
  title: "Project Categories",
};

const ICON_MAP: Record<string, typeof Brain> = {
  "ai-machine-learning": Brain,
  "web-development": Globe,
  "app-development": Smartphone,
  "data-science": Database,
  cybersecurity: Shield,
  "iot-robotics": Wifi,
  electronics: Cpu,
  "research-innovation": FlaskConical,
  "other-technical-domains": Layers,
};

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text-main">
            Project Categories
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-text-muted">
            Browse engineering and technology projects across software, AI, hardware, research, and cybersecurity domains.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = ICON_MAP[cat.slug] || Layers;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border-main bg-bg-card p-6 transition-all hover:border-accent/50 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-text-main group-hover:text-accent transition-colors">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-text-muted leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-accent-sky">
                  Browse projects <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
