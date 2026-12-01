/**
 * The small Markdown subset the assistant writes (spec §11.6): paragraphs and line breaks, bold, italics, inline
 * code, bullet and numbered lists, and headings. It builds React elements only, never HTML from the text, so any
 * raw HTML in an answer stays visible text. Links aren't parsed: "[text](url)" shows as written.
 */
import { Fragment, type ReactNode } from "react";

type Block =
  | { kind: "heading"; level: number; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] }
  | { kind: "paragraph"; lines: string[] };

const HEADING = /^(#{1,3})\s+(.+)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const startsBlock = (line: string) => HEADING.test(line) || BULLET.test(line) || NUMBERED.test(line);

function blocksOf(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const heading = HEADING.exec(line);
    if (!line.trim()) {
      i += 1;
    } else if (heading) {
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2].trim() });
      i += 1;
    } else if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = !BULLET.test(line);
      const pattern = ordered ? NUMBERED : BULLET;
      const items: string[] = [];
      const start = ordered ? Number(NUMBERED.exec(line)![1]) : 1;
      while (i < lines.length && pattern.test(lines[i])) {
        const match = pattern.exec(lines[i])!;
        items.push(ordered ? match[2] : match[1]);
        i += 1;
      }
      blocks.push({ kind: "list", ordered, start, items });
    } else {
      const paragraph: string[] = [];
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) {
        paragraph.push(lines[i].trim());
        i += 1;
      }
      blocks.push({ kind: "paragraph", lines: paragraph });
    }
  }
  return blocks;
}

// Code first (its content is literal), then bold before italics. Underscores only italicise at word edges, so
// snake_case names such as gap_text stay as written; a mark next to a space ("2 * 3") isn't one. The optional tail
// is lazy (??) so a one-character span closes at its own mark: "**1** stop, then **2**" is two bold numbers.
const INLINE = /`([^`\n]+)`|\*\*(\S(?:.*?\S)??)\*\*|\*(\S(?:.*?\S)??)\*|(?<!\w)_(\S(?:.*?\S)??)_(?!\w)/;

function inline(text: string, key = "i"): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest) {
    const match = INLINE.exec(rest);
    if (!match) {
      nodes.push(rest);
      break;
    }
    if (match.index > 0) nodes.push(rest.slice(0, match.index));
    const id = `${key}.${n++}`;
    const [, code, bold, star, underscore] = match;
    if (code !== undefined) {
      nodes.push(
        <code key={id} className="rounded border border-line bg-card px-1 font-mono text-[13px]">{code}</code>);
    } else if (bold !== undefined) {
      nodes.push(<strong key={id} className="font-semibold">{inline(bold, id)}</strong>);
    } else {
      nodes.push(<em key={id}>{inline(star ?? underscore, id)}</em>);
    }
    rest = rest.slice(match.index + match[0].length);
  }
  return nodes;
}

function renderBlock(block: Block, index: number): ReactNode {
  if (block.kind === "heading") {
    // The panel's own title is the h2, so an answer's headings start one level below it.
    const Tag = block.level === 3 ? "h4" : "h3";
    const size = block.level === 3 ? "text-[15px]" : "text-[16px]";
    return <Tag key={index} className={`${size} font-semibold leading-snug`}>{inline(block.text)}</Tag>;
  }
  if (block.kind === "list") {
    const items = block.items.map((item, i) => <li key={i} className="pl-0.5">{inline(item)}</li>);
    return block.ordered
      ? <ol key={index} start={block.start} className="list-decimal space-y-1 pl-5">{items}</ol>
      : <ul key={index} className="list-disc space-y-1 pl-5">{items}</ul>;
  }
  return (
    <p key={index}>
      {block.lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {inline(line)}
        </Fragment>
      ))}
    </p>
  );
}

export function Markdown({ text }: { text: string }) {
  return <div className="space-y-2 break-words">{blocksOf(text).map(renderBlock)}</div>;
}
