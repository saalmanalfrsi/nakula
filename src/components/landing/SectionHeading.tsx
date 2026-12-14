import { Reveal, StaggerText } from "@/components/ui/Reveal";

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "left",
  className = "",
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      <Reveal>
        <p className="eyebrow mb-4">{eyebrow}</p>
      </Reveal>
      <StaggerText as="h2" text={title} className="title-lg block" />
      {lead && (
        <Reveal delay={0.15}>
          <p className="lead mt-5">{lead}</p>
        </Reveal>
      )}
    </div>
  );
}
