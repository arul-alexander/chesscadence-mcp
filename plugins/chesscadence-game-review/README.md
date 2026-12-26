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

The plugin has two parts: instructions for Claude and the ChessCadence connector (https://chesscadence.com/mcp). Claude sends the moves to our server. Stockfish 19 checks every move at depth 12, then checks the turning points again at up to depth 18. That usually takes 5 to 30 seconds, a long game more. Claude explains what the engine found. Stockfish runs on our server, so you don't need to download it.

If Stockfish on our server is busy or has reached its daily limit, you usually get a link that opens the review in your browser instead.

The connector also answers questions about openings, ratings and the daily puzzle.

## Limits

- One game at a time, standard chess only, up to 200 moves
- Not for a game that is still being played, and not for a position from one
- One game says little about your habits. Two blunders might be typical for you or just a bad day
- A link to a game is not enough for an explanation: paste the PGN

## Data

When you have a game checked, Claude sends the full PGN to chesscadence.com, including any player names and ratings it contains. We use this data only to answer your request and don't store it. We count calls by tool name, assistant app and outcome, but don't record their content. When you ask for a player's rating, we send the username to Chess.com or Lichess.

What happens when you open the link to our website depends on the game:

- Lichess games and some Chess.com games: the link contains the game ID, and our website loads the game from that site.
- Any other game: the link contains the player names and moves after the # sign. Browsers do not send that part of a link to the server.

Stockfish then reviews the game in your browser. Details: https://chesscadence.com/privacy

## Support

hello@chesscadence.com, or an issue in this repository.

ChessCadence is independent and not affiliated with Chess.com, Lichess or the Stockfish project. Stockfish is free software under the GPL, version 3. It runs on our server and is not part of this plugin.
