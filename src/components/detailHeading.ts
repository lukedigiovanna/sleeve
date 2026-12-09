import { escapeHtml } from "./html";
import { icon } from "./icons";

export function renderDetailHeading(
  id: string,
  title: string,
  iconName: string,
  action = "",
): string {
  return /* HTML */ `<div class="detail-heading">
    ${icon(iconName, 21)}
    <h2 id="${escapeHtml(id)}">${escapeHtml(title)}</h2>
    ${action}
  </div>`;
}
