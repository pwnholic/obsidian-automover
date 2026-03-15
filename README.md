# Clara - Obsidian Automover Plugin

Clara is an advanced logic routing engine and inbox sweeper for Obsidian, designed to support PARA + GTD workflows.

## Features

- **Advanced Logic Routing Engine:** Automatically moves notes based on complex logic conditions evaluated against note metadata (Frontmatter) and tags.
- **Inbox Sweeper (Triage Mode):** Quickly go through your inbox (or root folder) and categorize notes without using a mouse. 
- **Vault-Aware Constraints:** Enforces business rules like a maximum number of active projects, or auto-generating MOCs when a folder reaches a certain number of notes.
- **Smart Path Creation:** Automatically creates missing folders when moving notes.
- **Tag Normalization:** Seamlessly evaluates tags whether they contain a `#` prefix or not, ensuring compatibility with various Obsidian setups.

## Usage

1. **Auto-Routing:** Once enabled in settings, simply modify the frontmatter or tags of a file. Clara will automatically evaluate the configured rules and move the note if a condition matches.
2. **Sweep Mode:** Use the `Alt+M` hotkey on any note in the configured inbox folder to open the Triage modal. Select a destination, and Clara will move the file and automatically open the next file in the inbox.

### Example Rules

Configure rules in the Clara settings tab using JavaScript-like expressions:

- `fm.type === "project"` ➔ `projects`
- `fm.type === "concept" && contains(tags, "golang")` ➔ `resources/golang`
- `contains(tags, "meeting")` ➔ `areas/work/meetings`

### Development

```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```
