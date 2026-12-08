import { escapeHtml } from "../components/html";
import { catalogFormFooter, field } from "../components/formFields";
import type { Album, WorkVersion } from "../types/albums";
import type { EditorDialog } from "./editorContracts";
import type { EditorDrafts } from "./editorDrafts";
import { workVersionSubmissionSchema } from "./formValidation";
import { makeId } from "./id";

interface WorkVersionEditorDependencies {
  dialog: EditorDialog;
  beginDraft: EditorDrafts["beginDraft"];
  works: () => Album[];
  finishSave: (id: string, message: string) => Promise<void>;
}

export class WorkVersionEditor {
  private readonly ops: WorkVersionEditorDependencies;

  constructor(ops: WorkVersionEditorDependencies) {
    this.ops = ops;
  }

  public open(work: Album, version?: WorkVersion): void {
    if (
      !this.ops.beginDraft({
        kind: "version",
        item: work,
        versionId: version?.id,
      })
    )
      return;

    this.ops.dialog.show(
      version ? "Edit version" : "Add a version",
      /* HTML */ `<form
        id="work-version-form"
        data-id="${escapeHtml(work.id)}"
        data-version-id="${escapeHtml(version?.id ?? "")}"
      >
        <div class="dialog-body">
          <p class="dialog-intro">${escapeHtml(work.title)}</p>
          ${field(/* HTML */ `Version label <span class="muted" aria-hidden="true">(required)</span>`, "label", version?.label, { attributes: "required", placeholder: "e.g. Kleiber / Vienna Philharmonic" })}
          <div class="field-grid">
            ${field("Conductor", "conductor", version?.conductor)}
            ${field("Ensemble", "ensemble", version?.ensemble)}
          </div>
          <label class="field">
            <span>Performers</span>
            <textarea
              name="performers"
              rows="2"
              placeholder="One performer per line"
            >
${escapeHtml(version?.performers?.join("\n"))}</textarea>
          </label>
          <div class="field-grid">
            ${field("City", "city", version?.city)}
            ${field("Venue", "venue", version?.venue)}
          </div>
          <div class="field-grid">
            ${field("Performance date", "performanceDate", version?.performanceDate, { type: "date", attributes: 'min="0001-01-01" max="9999-12-31"' })}
            ${field("Performance year", "performanceYear", version?.performanceYear, { type: "number", attributes: 'min="1" max="9999" step="1"', placeholder: "e.g. 1974" })}
          </div>
          <div class="field-grid">
            ${field("Release year", "releaseYear", version?.releaseYear, { type: "number", attributes: 'min="1000" max="9999" step="1"' })}
            <label class="field">
              <span>Performance type</span>
              <select name="isLive">
                <option value="">Unspecified</option>
                <option
                  value="true"
                  ${version?.isLive === true ? "selected" : ""}
                >
                  Live
                </option>
                <option
                  value="false"
                  ${version?.isLive === false ? "selected" : ""}
                >
                  Non-live
                </option>
              </select>
            </label>
          </div>
          <label class="field">
            <span>Version notes</span>
            <textarea name="notes" rows="2">
${escapeHtml(version?.notes)}</textarea>
          </label>
          <p id="form-error" class="form-error" role="alert" hidden></p>
        </div>
        ${catalogFormFooter(version ? "Save changes" : "Save version")}
        ${
          version
            ? /* HTML */ `<div class="listen-delete">
                <details>
                  <summary>Delete version</summary>
                  <p>
                    Listens linked to this version will stay in your history.
                  </p>
                  <button
                    type="button"
                    class="button secondary danger"
                    data-action="delete-work-version"
                  >
                    Delete version permanently
                  </button>
                </details>
              </div>`
            : ""
        }
      </form>`,
      '[name="label"]',
    );
  }

  public click(button: HTMLButtonElement, work?: Album): boolean {
    switch (button.dataset.action) {
      case "add-work-version":
        if (work) this.open(work);
        return true;
      case "edit-work-version": {
        const version = work?.versions?.find(
          (item) => item.id === button.dataset.id,
        );
        if (work && version) this.open(work, version);
        return true;
      }
      case "delete-work-version": {
        const form = button.closest<HTMLFormElement>("#work-version-form");
        if (form) this.remove(form);
        return true;
      }
      default:
        return false;
    }
  }

  public submit(form: HTMLFormElement): void {
    const work = this.ops.works().find((item) => item.id === form.dataset.id);
    if (!work) return;

    const versions = work.versions ?? [];
    const existing = versions.find(
      (item) => item.id === form.dataset.versionId,
    );
    if (form.dataset.versionId && !existing) return;

    const parsed = workVersionSubmissionSchema.safeParse(
      Object.fromEntries(
        [...new FormData(form)].map(([name, value]) => [
          name,
          String(value).trim(),
        ]),
      ),
    );
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const name = String(issue.path[0]);
      const input = form.elements.namedItem(name);
      if (input instanceof HTMLElement)
        this.ops.dialog.formError(issue.message, input);
      return;
    }

    const version = parsed.data;
    const saved: WorkVersion = {
      id: existing?.id ?? makeId(),
      label: version.label,
      conductor: version.conductor || null,
      ensemble: version.ensemble || null,
      performers: version.performers
        ? version.performers
            .split("\n")
            .map((name) => name.trim())
            .filter(Boolean)
        : null,
      city: version.city || null,
      venue: version.venue || null,
      performanceDate: version.performanceDate || null,
      performanceYear: version.performanceYear,
      releaseYear: version.releaseYear,
      isLive: version.isLive ? version.isLive === "true" : null,
      notes: version.notes || null,
    };

    work.versions = existing
      ? versions.map((item) => (item.id === saved.id ? saved : item))
      : [...versions, saved];
    work.updatedAt = new Date().toISOString();
    void this.ops.finishSave(
      work.id,
      existing ? "Version updated." : "Version added.",
    );
  }

  private remove(form: HTMLFormElement): void {
    const work = this.ops.works().find((item) => item.id === form.dataset.id);
    const id = form.dataset.versionId;
    if (!work?.versions?.some((item) => item.id === id)) return;

    const now = new Date().toISOString();
    work.versions = work.versions.filter((item) => item.id !== id);
    for (const listen of work.listeningEntries) {
      if (listen.versionId === id) {
        listen.versionId = null;
        listen.updatedAt = now;
      }
    }
    work.updatedAt = now;
    void this.ops.finishSave(work.id, "Version deleted.");
  }
}
