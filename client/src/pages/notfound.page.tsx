import { ArrowLeft, ArrowUpRight, Disc3 } from "lucide-react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";
import Reveal from "../components/reveal.component";

interface NotFoundProps {
  title?: string;
  message?: string;
  backTo?: string;
  backLabel?: string;
  embedded?: boolean;
}

export default function NotFound({ title = "This page missed the party.", message = "We couldn’t find the page you’re looking for. The link may have changed, or the page may no longer be available.", backTo = "/events", backLabel = "Explore events", embedded = false }: NotFoundProps) {
  usePageTitle("Page not found");
  return (
    <section className={`${embedded ? "py-8 sm:py-12" : "page-shell section-space"} flex min-h-[60svh] items-center justify-center`} aria-labelledby="not-found-title">
      <Reveal immediate className="w-full max-w-2xl rounded-3xl border border-line bg-surface px-6 py-10 text-center sm:px-12 sm:py-14">
        <div className="mx-auto mb-7 flex size-16 items-center justify-center rounded-2xl bg-primary/12 text-deep-primary">
          <Disc3 size={32} strokeWidth={1.4} aria-hidden="true" />
        </div>
        <p className="eyebrow mb-4">404 · A little off the dance floor</p>
        <h1 id="not-found-title" className="font-display text-2xl leading-tight tracking-tight sm:text-4xl">{title}</h1>
        <p className="muted mx-auto mt-5 max-w-md text-xs leading-6 sm:text-sm">{message}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to={backTo} className="button-primary">{backLabel} <ArrowUpRight size={16} aria-hidden="true" /></Link>
          {backTo !== "/" && <Link to="/" className="button-secondary"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link>}
        </div>
      </Reveal>
    </section>
  );
}
