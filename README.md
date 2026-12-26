# ChessCadence MCP server

Free chess game review for AI assistants. ChessCadence is a remote MCP server at
`https://chesscadence.com/mcp` (Streamable HTTP, no sign-in, read-only).

Listed in the official MCP Registry as `com.chesscadence/chesscadence`.

## Tools

| Tool | What it does |
| --- | --- |
| `analyze_game` | Checks every move of a finished game with Stockfish: up to three turning points with the better move, and your blunders beside the typical number at your rating |
| `analyze_position` | The three best moves in a position, with lines and winning chances, and the same for up to four moves you ask about |
| `review_game` | Turns a Chess.com or Lichess game link into a free ChessCadence review link |
| `review_pgn` | Reads the players, result, opening and length from a PGN and gives a free review link |
| `player_ratings` | Current bullet, blitz and rapid ratings of a Chess.com or Lichess player, and the share of players below each |
| `rating_percentile` | The share of Chess.com or Lichess players with a lower rating |
| `rating_benchmarks` | Typical mistake rates for players at a given rating |
| `rating_change` | Expected score and Elo change after a win, a draw or a loss |
| `opening_guide` | The idea, plans for both sides and common mistakes in an opening |
| `identify_opening` | Names an opening from its moves, with ECO code |
| `popular_moves` | Which moves players at a rating choose next, from 40,954 rated blitz and rapid games |
| `opening_stats` | How an opening scores at each rating band, from the same games |
| `describe_position` | Facts about a position given as FEN: material, check, legal moves |
| `daily_puzzle` | The puzzle of the day at three levels |

`player_ratings` reads public ratings from Chess.com or Lichess. All other tools use data on our own server.
ChatGPT currently has four tools: `review_game`, `review_pgn`, `opening_stats` and `rating_benchmarks`.
ChessCadence is independent and not affiliated with Chess.com or Lichess.

For `analyze_game` and `analyze_position`, Stockfish 19 runs on our own server. When you open a review link, Stockfish runs in your browser.

## Add it

- **Claude Code:** `claude mcp add --transport http chesscadence https://chesscadence.com/mcp`
- **Claude (web and desktop):** open the Connectors page, select + next to Connectors, search for ChessCadence and select Connect. Not in the list? Add a custom connector with the URL `https://chesscadence.com/mcp`
- **ChatGPT:** Settings, Connectors (developer mode), add `https://chesscadence.com/mcp`
- **Gemini CLI:** `gemini extensions install https://github.com/arul-alexander/chesscadence-mcp`

Full guide: https://chesscadence.com/developers/mcp

## Plugin for Claude: Chess Game Review

Paste a finished chess game. Claude uses Stockfish to check every move, explains up to three turning points and
compares your blunders with the typical number at your rating. The plugin is in
[`plugins/chesscadence-game-review`](plugins/chesscadence-game-review), with its own README.

## The same guide for other assistants

The files in the main folder are the package for assistants other than Claude: `gemini-extension.json` for Gemini CLI, and `plugin.json`
with `mcp.json` in the open Agent Plugins format. Both load the connector and
[`skills/review-chess-game`](skills/review-chess-game/SKILL.md), which tells the assistant how to explain a checked game.

The guide has the same content as the one in the plugin for Claude. A change to one goes into the other, too.

## Privacy

Requests to the MCP server are answered and not stored, the moves of your game included. For `player_ratings`, we send the username to Chess.com or Lichess and
cache the answer for ten minutes. We count tool calls by tool name, assistant app and outcome, without
their content. See https://chesscadence.com/privacy

## Issues

Open an issue here or write to hello@chesscadence.com.

The ChessCadence app itself is closed source; this repository holds the public MCP listing, the plugin for Claude, the package for other assistants and documentation.
