# mcp-doi

Resolve DOIs to metadata, get formatted citations, BibTeX, and search DataCite.

> **Free API** — No API key required.

## Tools

| Tool | Description |
|------|-------------|
| `resolve` | Resolve a DOI to its metadata. |
| `get_citation` | Get a formatted citation for a DOI. |
| `get_bibtex` | Get BibTeX entry for a DOI. |
| `check_doi` | Check if a DOI exists and get its redirect URL. |
| `search_datacite` | Search for DOIs via DataCite (datasets, software, etc.). |

## Installation

```bash
git clone https://github.com/PetrefiedThunder/mcp-doi.git
cd mcp-doi
npm install
npm run build
```

## Usage with Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "doi": {
      "command": "node",
      "args": ["/path/to/mcp-doi/dist/index.js"]
    }
  }
}
```

## Usage with npx

```bash
npx mcp-doi
```

## License

MIT
