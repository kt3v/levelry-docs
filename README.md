# Levelry MCP — Visual Canvas for AI Agents

> Connect AI agents to a [visual knowledge base](https://levelry.app) via the Model Context Protocol. Includes a ready-made SKILL.md for instant agent setup with Claude, GPT, Hermes, or any MCP-compatible tool.

---

## What is Levelry?

Levelry is a visual knowledge base platform built around:

- **Canvas** — an infinite visual workspace where ideas live in space
- **Objects** — every canvas object is also a full document (not just a label)
- **Layers** — separate concerns (narrative, economy, tasks) without losing the big picture
- **AI Copilot** — contextual AI that understands your canvas and selects the right skills per task
- **Skills** — modular AI behaviors (balance analysis, creative ideation, etc.)
- **MCP** — Model Context Protocol for AI agent integration

---

## ChatGPT plugin

Install [Levelry from the ChatGPT directory](https://chatgpt.com/plugins/plugin_asdk_app_6ac9707d0aa881919c80dc052ed4722f).
The [plugin source](plugins/levelry) uses the dedicated `/mcp/chatgpt` endpoint and the Levelry editor.

Create a free Levelry account or sign in, choose **Read only** or **Read + Write**, then click **Allow**. If you have no projects of your own or shared with you, Levelry tries to create **My first board** under either choice. Only **Read + Write** lets ChatGPT add notes, and you must also have permission to edit the project.

Ask ChatGPT to open Levelry. If you have one accessible project, it opens automatically. If you have several, choose one in the editor.

## MCP Server

**Endpoint:** `https://go.levelry.app/mcp`

**Transport:** HTTP + SSE

**Auth:** OAuth sign-in with your Levelry account. You choose **Read only** or **Read + Write** when you approve access.

See [Connect Your Agent](#connect-your-agent) below for setup instructions.

---

## What You Can Do with MCP

| Capability | Description |
|------------|-------------|
| Read canvas state | List objects, search documents, read project metadata |
| Write to canvas | Create objects, update positions and content, connect objects |
| Workspace | Select projects by ID and read accessible layers across projects |
| Fields and views | Place new notes on the canvas, set their properties and configure shared, team or personal List, Board and Canvas views |
| Layer management | Place content on specific layers, move objects between layers |
| Batch operations | Create up to 100 objects at once, update up to 200 |

---

## Use Cases

### Research & Lookup
*"What do we have on the boss fight design?"* — semantic search across all object documents and names.

### Structured Capture
*"Add this mechanic to the canvas"* — place a new object with full documentation right where it belongs visually.

### Visual Mapping
*"Connect these systems"* — create objects and link them with visual connections to map dependencies.

### AI-Assisted Design
*"Analyze balance on this layer"* — AI copilot reads canvas context and applies domain-specific skills.

---

## Connect Your Agent

Open Levelry, go to the menu and click **MCP**. Copy the prompt and paste it to your agent. The agent adds the server and opens the sign-in page, where you choose the access level and click **Allow**.

To set it up yourself, add a Streamable HTTP server named `levelry` with the URL `https://go.levelry.app/mcp`, then sign in through OAuth. For example:

```bash
# Claude Code
claude mcp add --transport http --scope user levelry https://go.levelry.app/mcp
claude mcp login levelry

# Codex
codex mcp add levelry --url https://go.levelry.app/mcp
codex mcp login levelry
```

Connections that use the previous server address and existing API keys keep working.

### Name your agent

When you approve access, **Connect as** lets you choose an agent for the connection or create one. Tasks can then be assigned to that agent, it finds them by asking for its own tasks, and the notes it adds show its name. An agent never has more access than you do. Assigning a task does not start the agent.

Rename or archive agents and change which connection uses them under **Agents** in the settings. Connections without an agent keep working as before.

---

## The Skill

The [`levelry-mcp` skill](skills/levelry-mcp-guide/SKILL.md) helps an agent choose how to work with your project. Ask a question and it looks for evidence in existing notes. Ask for a plan and it connects decisions to actions, reusing the same notes across Canvas, List and Board. It checks changes in the source project before reporting results. Saved views supply filters and grouping. Temporary screen settings and personal row order depend on the connected host. Archived Service skills remain readable as reference documents and cannot run.

The [ChatGPT edition](plugins/levelry/skills/levelry-mcp/SKILL.md) shares the same guidance and adds editor selection and conversation scope. Update both editions together and run `node scripts/validate-plugin.mjs` before packaging. App tool discovery and skill releases are separate.

### Install in Your Project

```bash
npx skills add kt3v/levelry-docs --skill levelry-mcp
```

---

## Make Levelry the Default in Your Repo

The skill teaches an agent **how** to work with the canvas. But a skill is passive — it only loads when the agent decides it is relevant, so it can't answer "**when** should I look at the board" or "**which** board belongs to this repo". That's why agents keep asking where the documentation lives.

`AGENTS.md` solves this: it is auto-loaded into every agent session (Claude Code, opencode, Kimi Code, etc.), with no triggers and no reminders. Write the mapping once per repo, and every future session knows to treat the Levelry board as the project's knowledge base by default — and what to do when the MCP server isn't connected.

Copy this block into your repo's `AGENTS.md` and replace `<BOARD_NAME>` with your Levelry project name:

```markdown
## Levelry

This project's knowledge base lives on a Levelry canvas board named "<BOARD_NAME>",
accessible via the Levelry MCP server (tools like `switchProject`, `searchDocuments`).

- **Read first.** When you need project documentation, design decisions, entities,
  tasks, or diagrams, switch to the "<BOARD_NAME>" project and search the board
  (`searchDocuments`, `listObjects`) before guessing or asking the user.
- **Write back.** When asked to save findings, plans, documentation, or diagrams,
  create or update objects on the board instead of adding stray files to the repo.
- **Degrade gracefully.** If Levelry MCP tools are not available in this session,
  say so once and continue working locally.
- **Mechanics.** For canvas rules (bounds, layers, object types, tool limits, batch
  operations), follow the `levelry-mcp` skill.
```

---

**weird_drop by [[indie indie](https://x.com/1hrOk)]**
