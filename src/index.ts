#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const RATE_LIMIT_MS = 200;
let last = 0;

async function doiFetch(url: string, accept = "application/json"): Promise<any> {
  const now = Date.now(); if (now - last < RATE_LIMIT_MS) await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - (now - last)));
  last = Date.now();
  const res = await fetch(url, { headers: { Accept: accept } });
  if (!res.ok) throw new Error(`DOI ${res.status}`);
  return res.json();
}

const server = new McpServer({ name: "mcp-doi", version: "1.0.0" });

server.tool("resolve", "Resolve a DOI to its metadata.", {
  doi: z.string().describe("DOI (e.g. '10.1038/nature12373')"),
}, async ({ doi }) => {
  const d = await doiFetch(`https://doi.org/${encodeURIComponent(doi)}`, "application/vnd.citationstyles.csl+json");
  return { content: [{ type: "text" as const, text: JSON.stringify({
    title: d.title, type: d.type, DOI: d.DOI,
    authors: d.author?.map((a: any) => `${a.given || ""} ${a.family || ""}`),
    published: d.issued?.["date-parts"]?.[0]?.join("-"),
    journal: d["container-title"], publisher: d.publisher, url: d.URL,
    abstract: d.abstract?.slice(0, 500),
  }, null, 2) }] };
});

server.tool("get_citation", "Get a formatted citation for a DOI.", {
  doi: z.string(),
  style: z.enum(["apa", "chicago-fullnote-bibliography", "ieee", "harvard-cite-them-right", "vancouver"]).default("apa"),
}, async ({ doi, style }) => {
  const now = Date.now(); if (now - last < RATE_LIMIT_MS) await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - (now - last)));
  last = Date.now();
  const res = await fetch(`https://doi.org/${encodeURIComponent(doi)}`, {
    headers: { Accept: `text/x-bibliography; style=${style}` },
  });
  const text = await res.text();
  return { content: [{ type: "text" as const, text: JSON.stringify({ doi, style, citation: text.trim() }, null, 2) }] };
});

server.tool("get_bibtex", "Get BibTeX entry for a DOI.", {
  doi: z.string(),
}, async ({ doi }) => {
  const now = Date.now(); if (now - last < RATE_LIMIT_MS) await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - (now - last)));
  last = Date.now();
  const res = await fetch(`https://doi.org/${encodeURIComponent(doi)}`, {
    headers: { Accept: "application/x-bibtex" },
  });
  const text = await res.text();
  return { content: [{ type: "text" as const, text }] };
});

server.tool("check_doi", "Check if a DOI exists and get its redirect URL.", {
  doi: z.string(),
}, async ({ doi }) => {
  const now = Date.now(); if (now - last < RATE_LIMIT_MS) await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - (now - last)));
  last = Date.now();
  const res = await fetch(`https://doi.org/${encodeURIComponent(doi)}`, { redirect: "manual" });
  return { content: [{ type: "text" as const, text: JSON.stringify({
    doi, exists: res.status === 302 || res.status === 303 || res.status === 301,
    status: res.status, redirectUrl: res.headers.get("location"),
  }, null, 2) }] };
});

server.tool("search_datacite", "Search for DOIs via DataCite (datasets, software, etc.).", {
  query: z.string(), pageSize: z.number().min(1).max(100).default(10),
}, async ({ query, pageSize }) => {
  const d = await doiFetch(`https://api.datacite.org/dois?query=${encodeURIComponent(query)}&page[size]=${pageSize}`);
  const items = d.data?.map((i: any) => ({
    doi: i.attributes?.doi, title: i.attributes?.titles?.[0]?.title,
    type: i.attributes?.types?.resourceTypeGeneral,
    published: i.attributes?.publicationYear, publisher: i.attributes?.publisher,
    url: i.attributes?.url,
  }));
  return { content: [{ type: "text" as const, text: JSON.stringify({ total: d.meta?.total, items }, null, 2) }] };
});

async function main() { const t = new StdioServerTransport(); await server.connect(t); }
main().catch((e) => { console.error("Fatal:", e); process.exit(1); });
