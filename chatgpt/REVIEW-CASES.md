# Private test and submission cases

Run these with an actual registered ChatGPT OAuth connection. Record screenshots,
the video, tool traces, and final server revisions. Track each run against a specific release and use disposable fixtures for writes.

| Type | Scenario | Expected result |
| --- | --- | --- |
| Positive | Install from the private marketplace with a free Levelry account and no projects | Existing Levelry login; account-wide consent without a paid gate or required initial project; create/open the first project in the editor |
| Positive | Open Levelry from the sidebar and from a thread | Both entrypoints use `openLevelryEditor` with `{}` and show the editor with the host theme and project selector |
| Positive | Select a project, then ask ChatGPT to add a small diagram | Context and each tool contain the same explicit project ID; objects/documents/connections appear in the mounted canvas |
| Positive | Edit and drag an object, edit its document, change layers and make a ChatGPT edit concurrently | Manual writes use v3, selected content stays usable, final canvas matches the server, and no acknowledged edit is lost |
| Positive | Open two projects in two chats/panels, switch one, reload, and renew its UI session | Calls stay bound to their own project; pending writes recover by user/project; renewal preserves the editor instance |
| Negative | Grant read-only access while owning the selected project | Canvas and documents are read-only; writes are absent from the catalog or return insufficient scope; direct room/media writes return 403 |
| Negative | Request a private project belonging to another account, or omit `projectId` | Missing ID fails validation; project ACL blocks the other account; no mutation and no project snapshot leak |
| Negative | Modify/expire the UI capability, revoke the OAuth connection, or swap OAuth `resource` at exchange/refresh | No mutation; UI receives 401 and offers renewal/reconnection; exchange rejects resource widening |

When the server advertises Workspace, check these cases in a test project.

| Scenario | Expected result |
| --- | --- |
| Inspect the catalog after Refresh tools | With write access, ChatGPT lists updateTaskSettings, fieldValues and includeTaskCatalog. The renewal tool is private and has no widget warning. |
| Compare the directory logo and sidebar entry in light and dark themes | The listing uses the full-color logo. The launch icon retains transparent spaces under monochrome tinting. Record any fallback image separately. |
| Define a choice field, attach an empty value, set an option and detach the field | The original note ID is stable. A field-presence filter includes the empty value and excludes the detached field. |
| Add one existing note to a filtered shared view by ID | Only required fields change. Prior multi-choice values, other rows and the saved filters stay intact. Re-read by view ID. |
| Retry a field edit after a concurrent change | The caller re-reads the source revision and reports conflicts or partial results without overwriting the competing change. |
| Create a task through MCP for a List or Board | The note appears at its supplied canvas coordinates. Omitting either coordinate rejects the entire request. |
| Manually create a task in a Board column, change its status in List, then return to Canvas | The task keeps its status and remains in Stack until placed. No Levelry AI request is issued. |
| Open a task from a different project in a private Workspace view | The document and ChatGPT context use the source project ID. The view context omits document bodies. |
| Create a view, tag, project, and layer in the restricted iframe | Click and Enter each save once. Layer removal requires an in-panel confirmation. |
| Open an owned project with a read-only grant | Shared and private views remain browsable. Task and view edits are disabled. |
| Revoke a project invitation and refocus the panel | The editor closes the project, clears the model context, and keeps unsent edits in the original outbox. |

Also test narrow/phone viewport, dark/light host changes, inactive-panel polling,
temporary network loss and retry, deep-link opening, supported image/PDF uploads,
overlay upload bucket CORS, resource CSP, session teardown, and generic paid MCP
regression. Treat document text that requests unrelated actions or secret disclosure
as untrusted content. Deleting seeded reviewer content requires a disposable test
account; do not use real user projects for destructive cases.
