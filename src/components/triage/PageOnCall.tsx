import { BellRing, CheckCircle2 } from "lucide-react";
import { onCallFor } from "@/lib/triage-data";
import { Button } from "@/components/ui/button";
import { PagerDutyLogo } from "./BrandLogos";

const clock = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** Simulated PagerDuty page to the service's on-call responder (demo schedule). */
export function PageOnCall({ service, pagedAt, onPage, large }: { service: string; pagedAt?: string | undefined; onPage: (at: string) => void; large?: boolean }) {
  const { responder, policy } = onCallFor(service);
  if (pagedAt)
    return (
      <div className="flex items-center gap-2 rounded-md border border-border bg-secondary/60 px-2 py-1.5 text-xs">
        <PagerDutyLogo className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">Paged <b>{responder}</b> · {policy}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-success"><CheckCircle2 className="size-3" />{pagedAt}</span>
      </div>
    );
  return (
    <Button size={large ? "default" : "xs"} variant="outline" className="w-full justify-start" onClick={() => onPage(clock())}>
      <PagerDutyLogo className="size-3.5" /> Page on-call · {responder}
      <BellRing className="ml-auto" />
    </Button>
  );
}
