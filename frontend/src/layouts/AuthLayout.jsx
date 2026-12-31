
import { Sparkles, ShieldCheck, BrainCircuit, FileSearch } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-2">
      {/* Left branding panel */}
      <section className="relative hidden overflow-hidden bg-[#17152b] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-violet-600/30 blur-[100px]" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[100px]" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="rounded-xl bg-violet-500 p-2.5">
            <Sparkles size={23} />
          </div>
          <span className="font-heading text-2xl font-extrabold">
            DocuMind AI
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-violet-200">
            <Sparkles size={15} />
            Intelligent document workspace
          </div>

          <h1 className="font-heading text-5xl font-extrabold leading-tight xl:text-6xl">
            Turn your documents into
            <span className="block text-violet-400">
              knowledge.
            </span>
          </h1>

          <p className="mt-7 max-w-md text-lg leading-8 text-gray-300">
            One intelligent space to organize documents, discover
            insights and get answers backed by your own information.
          </p>

          <div className="mt-12 space-y-5">
            {[
              {
                icon: BrainCircuit,
                title: "Intelligent AI answers",
                description: "Ask questions across your documents.",
              },
              {
                icon: FileSearch,
                title: "Grounded document search",
                description: "Find relevant information with sources.",
              },
              {
                icon: ShieldCheck,
                title: "Private workspaces",
                description: "Keep your documents organized and secure.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-4">
                <div className="rounded-xl border border-white/10 bg-white/10 p-3 text-violet-300">
                  <item.icon size={21} />
                </div>
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm text-gray-400">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-sm text-gray-500">
          © 2026 DocuMind AI. Built for smarter knowledge discovery.
        </p>
      </section>

      {/* Right authentication area */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="rounded-xl bg-brand-600 p-2.5 text-white">
              <Sparkles size={22} />
            </div>
            <span className="font-heading text-xl font-extrabold">
              DocuMind AI
            </span>
          </div>

          {children}

          <p className="mt-12 text-center text-xs text-muted">
            Secure access to your document intelligence workspace.
          </p>
        </div>
      </section>
    </div>
  );
}
