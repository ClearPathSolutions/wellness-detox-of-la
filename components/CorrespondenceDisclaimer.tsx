import { useId } from "react";

/* Electronic communications & formal correspondence disclaimer.
   The wording is fixed (Quadrant Health Group legal) — do not edit, reword or
   add contact details here. The full text appears in two places:
     - this box, on the contact page below the email / phone / address list;
     - its own section in the Terms of Service (data/legal/terms-of-service.html),
       which the footer links to via CORRESPONDENCE_DISCLAIMER_ID. */

export const CORRESPONDENCE_DISCLAIMER_TITLE =
  "Electronic Communications & Formal Correspondence Disclaimer";

/** id of the disclaimer section in the Terms of Service. */
export const CORRESPONDENCE_DISCLAIMER_ID = "electronic-communications-disclaimer";

const PARAGRAPHS = [
  "General email addresses, website contact forms, and electronic inquiry submissions are provided as a convenience for general informational purposes. Submission of an inquiry, question, complaint, or other correspondence through these channels does not guarantee acknowledgment, a response, or resolution, nor does it independently establish an obligation for the organization to respond.",
  "Individuals wishing to submit a formal complaint, grievance, request, or other official correspondence are encouraged to submit written documentation via U.S. mail, preferably certified mail, to the physical address of the respective facility or its designated corporate office, addressed to Administration with attention to Michael Zornberg.",
  "Electronic communication channels are not intended for emergencies, urgent clinical concerns, or the transmission of confidential or sensitive patient information.",
  "Nothing in this disclaimer is intended to limit or waive any patient rights, employment rights, established grievance procedures, or obligations of the organization under applicable state or federal laws and regulations.",
];

type Props = {
  /** Heading level that fits the surrounding outline. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
};

export function CorrespondenceDisclaimer({
  headingLevel = 3,
  className = "",
}: Props) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";

  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border border-line border-l-4 border-l-rose bg-white p-5 shadow-card sm:p-6 ${className}`}
    >
      <Heading id={id} className="font-display text-base font-semibold text-ink">
        {CORRESPONDENCE_DISCLAIMER_TITLE}
      </Heading>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-700">
        {PARAGRAPHS.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </section>
  );
}
