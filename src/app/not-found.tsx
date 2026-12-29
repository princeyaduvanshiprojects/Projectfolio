import Link from "next/link";
import { Compass } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-1 items-center px-4 py-20">
        <EmptyState
          icon={Compass}
          title="Page not found"
          description="The project, profile, or page you're looking for doesn't exist or may be private."
          action={
            <div className="flex gap-2">
              <Link href="/explore" className={buttonClasses("primary", "sm")}>
                Explore Projects
              </Link>
              <Link href="/" className={buttonClasses("secondary", "sm")}>
                Home
              </Link>
            </div>
          }
        />
      </main>
      <Footer />
    </div>
  );
}
