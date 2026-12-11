import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { parseBlocks } from "@/lib/legal/text";

const LINK = "text-link underline";

/** `[text](url)` links; everything else is plain text. */
function inline(text: string): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)]+\))/).map((part, index) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!link) return <Fragment key={index}>{part}</Fragment>;
    const [, label, href] = link;
    return href.startsWith("/") ? (
      <Link key={index} href={href} className={LINK}>
        {label}
      </Link>
    ) : (
      <a key={index} href={href} className={LINK} rel="noopener noreferrer" target="_blank">
        {label}
      </a>
    );
  });
}

export function LegalText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-4 text-[15px] leading-relaxed text-ink">
      {parseBlocks(text).map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <h2 key={index} className="m-0 mt-4 font-display text-xl font-semibold text-ink">
                {block.text}
              </h2>
            );
          case "paragraph":
            return (
              <p key={index} className="m-0">
                {inline(block.text)}
              </p>
            );
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={index}
                className={`m-0 flex flex-col gap-1.5 pl-5 ${block.ordered ? "list-decimal" : "list-disc"}`}
              >
                {block.items.map((item) => (
                  <li key={item}>{inline(item)}</li>
                ))}
              </List>
            );
          }
          case "table":
            return (
              <div key={index} className="relative overflow-x-auto border border-border bg-surface">
                <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-surface-muted">
                      {block.header.map((cell) => (
                        <th key={cell} scope="col" className="px-3.5 py-2.5 font-semibold">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row) => (
                      <tr key={row[0]} className="border-t border-border">
                        {row.map((cell, column) => (
                          <td key={column} className="px-3.5 py-2.5 align-top">
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
