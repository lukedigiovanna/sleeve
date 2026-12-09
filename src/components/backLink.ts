import { escapeHtml } from "./html.ts";
import { icon } from "./icons.ts";

export function renderBackLinkLabel(destination: string): string {
  return /* HTML */ `${icon("back", 17)} Back to ${escapeHtml(destination)}`;
}

export function renderBackLink(href: string, destination: string): string {
  return /* HTML */ `<a class="back-link" href="${escapeHtml(href)}"
    >${renderBackLinkLabel(destination)}</a
  >`;
}
