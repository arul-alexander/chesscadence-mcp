# ChessCadence MCP server

Free chess game review for AI assistants. ChessCadence is a remote MCP server at
`https://chesscadence.com/mcp` (Streamable HTTP, no sign-in, read-only).

Listed in the official MCP Registry as `com.chesscadence/chesscadence`.

## Tools

| Tool | What it does |
| --- | --- |
| `opening_stats` | How an opening scores at each rating band, from 40,954 rated blitz and rapid games |
| `rating_benchmarks` | Typical mistake rates for players at a given rating |
| `review_game` | Turns a Chess.com or Lichess game link into a free ChessCadence review link |
| `review_pgn` | Turns a PGN into a free ChessCadence review link |

The engine (Stockfish) runs in the player's browser when they open the review. The tools return facts and a link.

## Add it

- **Claude Code:** `claude mcp add --transport http chesscadence https://chesscadence.com/mcp`
- **Claude (web and desktop):** open the Connectors page, select + next to Connectors, search for ChessCadence and select Connect. Not in the list? Add a custom connector with the URL `https://chesscadence.com/mcp`
- **ChatGPT:** Settings, Connectors (developer mode), add `https://chesscadence.com/mcp`

Full guide: https://chesscadence.com/developers/mcp

## Privacy

Requests are answered and not stored. We count tool calls by tool name, assistant app and outcome, without
their content. See https://chesscadence.com/privacy

## Issues

Open an issue here or write to hello@chesscadence.com.

The ChessCadence app itself is closed source; this repository holds the public MCP listing and documentation.
