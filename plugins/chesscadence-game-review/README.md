# Chess Game Review by ChessCadence

Paste a finished chess game and find the moves that mattered most. Stockfish checks every move, and Claude explains up to three turning points in plain words: what you played, what it allowed and what was better. You also see how your blunders compare with the typical number at your rating.

It's free, and you don't need a ChessCadence account.

## What you can ask

- "Review this game. I was White and lost. Where did it go wrong?" (with the PGN or the list of moves)
- "I'm 1200 in rapid on Chess.com. Did I blunder more than a typical player at my rating?"
- "Why was 14...Bxh2+ a mistake? I thought it won a pawn."
- "In this position from my last game, what was the best move, and why didn't Nxe5 work?" (with the position as FEN)

## What you get

- Up to three turning points, each with the better move and a line that shows what it leads to
- Your blunder count next to the typical count at your rating and 200 points higher, for blitz and rapid on Chess.com and Lichess
- How long you spent on each of those moves, if the PGN includes clock times
- A link that opens the same game on a board at chesscadence.com, with every move reviewed

The typical numbers come from our study of 74,832 rated games, analyzed with the same engine and settings as your game: https://chesscadence.com/mistakes-by-rating

## How it works

The skill runs a script where Claude runs code: in Claude's own workspace in chat, or on your computer in Claude Code. The script needs Node.js and curl. On its first run, it downloads two Stockfish 19 files (about 2 MB in total) from the public npm registry, registry.npmjs.org. It checks that they are exactly the files it expects and keeps them in the temporary files folder. If the download is blocked, Claude tells you that it could not check the game and gives you a link to review it on our website instead.

The plugin also includes the ChessCadence connector (https://chesscadence.com/mcp), for questions about openings, ratings and the daily puzzle. The game review works without it.

## Limits

- One game at a time, standard chess only
- Not for a game that is still being played, and not for a position from one
- One game says little about your habits. Two blunders might be typical for you or just a bad day
- A link to a game is not enough: the script cannot open Chess.com or Lichess. Paste the PGN

## Data

When you paste a game into Claude, you share it with Claude. The review script does not send it anywhere else. What happens when you open the link to our website depends on the game:

- Lichess games and some Chess.com games: the link contains the game ID, and our website loads the game from that site.
- Any other game: the link contains the player names and moves after the # sign. Browsers do not send that part of a link to the server.

Stockfish then reviews the game in your browser. The link also tells our website that the visit came from this plugin, so we can count those visits.

If you connect the ChessCadence connector, your questions to it go to chesscadence.com. We answer them without storing them and count calls by tool name, assistant app and outcome. For player ratings, we send the username to Chess.com or Lichess. Details: https://chesscadence.com/privacy

## Support

hello@chesscadence.com, or an issue in this repository.

ChessCadence is independent and not affiliated with Chess.com, Lichess or the Stockfish project. Stockfish is free software under the GPL, version 3. It is downloaded from npm and is not part of this plugin.
