import { Fragment } from "react";
import { renderContract, type ContractValues } from "@/lib/contracts/fields";
import { FilledField } from "./filled-field";

/** Rendered preview of a contract document with highlighted fields and signature lines. */
export function ContractDocument({
  heading,
  body,
  values,
  signers,
}: {
  heading: string;
  body: string;
  values: ContractValues;
  signers: [string, string];
}) {
  const paragraphs = renderContract(body, values);

  return (
    <article className="flex flex-col gap-3 border border-border bg-surface px-10 py-9 font-serif text-sm leading-[1.7] shadow-[0_10px_30px_rgba(11,18,32,0.08)] max-sm:px-5 max-sm:py-6">
      <h3 className="m-0 text-center font-display text-lg font-semibold tracking-[.04em]">
        {heading.toLocaleUpperCase("es")}
      </h3>

      {paragraphs.map((segments, paragraphIndex) => (
        <p key={paragraphIndex} className="m-0 whitespace-pre-line">
          {segments.map((segment, segmentIndex) => {
            const content = segment.field ? (
              <FilledField empty={segment.field.empty}>{segment.text}</FilledField>
            ) : (
              segment.text
            );
            return segment.bold ? (
              <strong key={segmentIndex}>{content}</strong>
            ) : (
              <Fragment key={segmentIndex}>{content}</Fragment>
            );
          })}
        </p>
      ))}

      <div className="mt-8 grid grid-cols-2 gap-10">
        {signers.map((name, index) => (
          <div key={index} className="flex flex-col gap-1.5 text-[13px] text-ink">
            <div className="h-14 border-b border-border-strong" aria-hidden="true" />
            <span className="min-h-5">{name}</span>
          </div>
        ))}
      </div>
    </article>
  );
}
