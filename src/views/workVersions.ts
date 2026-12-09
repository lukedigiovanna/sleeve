import { renderDetailHeading } from "../components/detailHeading";
import { escapeHtml } from "../components/html";
import { icon } from "../components/icons";
import { formatListeningDate } from "../components/listeningDate";
import { orderedVersions } from "../components/presentation";
import type { Album, WorkVersion } from "../types/albums";

function renderVersion(version: WorkVersion): string {
  const details = [
    ["Conductor", version.conductor],
    ["Ensemble", version.ensemble],
    ["Performers", version.performers?.join(", ")],
    ["City", version.city],
    ["Venue", version.venue],
    [
      version.performanceDate ? "Performance date" : "Performance year",
      version.performanceDate
        ? formatListeningDate(version.performanceDate)
        : version.performanceYear,
    ],
    [
      "Performance type",
      version.isLive == null ? null : version.isLive ? "Live" : "Non-live",
    ],
    ["Release year", version.releaseYear],
    ["Notes", version.notes],
  ].filter(([, value]) => value);

  return /* HTML */ `<li class="work-version">
    ${
      details.length
        ? /* HTML */ `<details>
            <summary class="work-version-title">
              ${escapeHtml(version.label)}
            </summary>
            <dl>
              ${details
                .map(
                  ([label, value]) =>
                    /* HTML */ `<div>
                      <dt>${label}</dt>
                      <dd>${escapeHtml(value)}</dd>
                    </div>`,
                )
                .join("")}
            </dl>
          </details>`
        : /* HTML */ `<span class="work-version-title"
            >${escapeHtml(version.label)}</span
          >`
    }
    <button
      type="button"
      class="icon-button work-version-edit"
      data-action="edit-work-version"
      data-id="${escapeHtml(version.id)}"
      aria-label="Edit version: ${escapeHtml(version.label)}"
      title="Edit version"
    >
      ${icon("edit", 15)}
    </button>
  </li>`;
}

export function renderWorkVersions(work: Album): string {
  const versions = orderedVersions(work);

  return /* HTML */ `<section aria-labelledby="versions-title">
    ${renderDetailHeading(
      "versions-title",
      "Versions",
      "disc",
      /* HTML */ `<button
        type="button"
        class="button section-edit"
        data-action="add-work-version"
      >
        ${icon("plus", 14)} Add a version
      </button> `,
    )}
    ${
      versions.length
        ? /* HTML */ `<ul class="work-versions divided-rows">
            ${versions.map(renderVersion).join("")}
          </ul>`
        : /* HTML */ `<p class="muted">No versions added yet.</p>`
    }
  </section>`;
}
