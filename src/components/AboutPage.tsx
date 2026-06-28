import { Github, Mail } from "lucide-react";
import { aboutContent } from "../content/about";

export function AboutPage() {
  return (
    <article className="mx-auto w-full max-w-3xl pb-12 pt-3 sm:pt-6 lg:mt-2 lg:pt-0">
      <header>
        <h1 className="ui-page-title text-[#6849bf]">{aboutContent.title}</h1>
      </header>

      <div className="space-y-5 pb-6 pt-7 sm:space-y-6 sm:pb-8 sm:pt-7 lg:pt-8">
        {aboutContent.paragraphs.map((paragraph) => (
          <p className="ui-body max-w-none" key={paragraph}>
            {paragraph}
          </p>
        ))}
        <p className="ui-body max-w-none">
          {aboutContent.feedback.prefix}
          <a
            className="font-semibold text-[#6849bf] underline decoration-[#6849bf]/40 underline-offset-4 transition hover:text-[#5737aa] hover:decoration-[#5737aa]"
            href={aboutContent.repositoryUrl}
            rel="noreferrer"
            target="_blank"
          >
            {aboutContent.feedback.repositoryLinkText}
          </a>
          {aboutContent.feedback.suffix}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <a
          className="inline-flex max-w-full items-center gap-2 rounded-[8px] border border-stone-200 bg-white px-3 py-2 text-sm font-semibold leading-5 text-stone-700 shadow-soft transition hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          href={`mailto:${aboutContent.email}`}
        >
          <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="break-all">{aboutContent.email}</span>
        </a>
        <a
          className="inline-flex items-center gap-2 rounded-[8px] border border-stone-200 bg-white px-3 py-2 text-sm font-semibold leading-5 text-stone-700 shadow-soft transition hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          href={aboutContent.repositoryUrl}
          rel="noreferrer"
          target="_blank"
        >
          <Github aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>GitHub</span>
        </a>
      </div>
    </article>
  );
}
