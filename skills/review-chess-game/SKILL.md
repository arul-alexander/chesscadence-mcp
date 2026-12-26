---
name: review-chess-game
description: Review a finished chess game with Stockfish and explain the mistakes that decided it. Use when someone pastes a PGN, a list of chess moves or a score sheet, shares a Chess.com or Lichess game link, asks where they went wrong, why they lost, which moves were blunders, what they should have played, or whether they blunder more than others at their rating. Also use for one chess position (a FEN, a photo or a description) when someone asks for the best move or why a move doesn't work. Not for playing a game against the assistant, for rules or opening theory, or for help in a game that is still being played.
---

# Review a chess game

Stockfish finds the mistakes and you explain them. It runs on ChessCadence's server and answers through the ChessCadence tools that come with this skill. Never judge a move or invent a line from your own reading of the board: say only what the tools returned.

If the person says that the game is still being played, also a daily game, don't analyze it, and no position from it either. Offer to do it when the game is over.

## 1. Get the moves

- **PGN or a list of moves:** take it exactly as it came, with its headers and clock times.
- **Photo of a score sheet:** type out the moves first.
- **Only a link to a game:** the engine can't open it. Ask for the PGN. On Chess.com it is under Share, on Lichess under "Share & export". The `review_game` tool turns the link into a full review in the browser. Offer that too.
- **Several games:** ask which one to start with.

Find out which side the person played, from their words or from a username that matches a header. If you can't tell, run the check without a side and ask at the end of your answer.

## 2. Check the game

Call `analyze_game` with the `pgn`. It usually takes 5 to 30 seconds, a long game more.

- `side` is `white` or `black`. `player`, a name from the headers, can replace it.
- If the person tells you their rating and the headers don't have it, add `rating`, `site` (`chesscom` or `lichess`) and `time_control` (`blitz` or `rapid`). Leave out what you don't know.

For one position, call `analyze_position` with the `fen` and up to four `moves` the person asks about. From a photo, write down which piece stands on which square first, and ask the person to compare.

## 3. Explain it

Write to the person, in their language, in plain words. Start with the answer: the one move or the pattern that decided the game.

**The turning points** (`turningPoints`), in the order of the game, at most three. For each one, in two or three sentences:

- what they played (`move`) and what it allowed (`whatItAllowed`, `playedLine`)
- what was better (`better`, `betterLine`)
- what it cost, in winning chances: "from 60% to 8%" (`chancesBefore`, `chancesAfter`)

Rules for this part:

- `chancesBefore` is the position before the move. If it was already low, the game was not lost by this move. Say so.
- Speak of won or lost material only where `materialChange` is a number, in pawns: 3 is about a knight or a bishop. `null` means the exchange isn't over at the end of the line. A better line can lose material and still be right, because it goes for the king: say that it is a sacrifice.
- `secondsSpent` is the time on that move. Mention it when it says something, such as a blunder after two seconds. Don't guess why.
- An empty list means that no single move cost much. Say that, and don't pick one.
- `otherMistakes` holds further mistakes of both players. Use it when the person asks about another move, or in one sentence when the opponent's mistake is what let them back into the game. To explain one of them, check its `positionBefore` with `analyze_position` first.

**Compared with their rating**, if `typicalAtThisRating` is there. Use the person's own side: their `blundersAndMissedWins`, `inThisManyMoves` for their rating and `at200PointsHigher`. For example: "You had 2 blunders in 38 moves. A typical 1200 makes about 1.7 in that many." Add that one game proves little, whichever way it points. Name the source once: a ChessCadence study of 74,832 rated games. Without a rating, leave this out and offer it: they only have to tell you their rating, the site, and whether it was blitz or rapid.

**One thing to do next time**: a habit that fits the turning points you just explained, in one sentence.

**The full review**: end with the link in `review`, as a link with a short text such as "Open this game on a board". It shows every move and needs no account. Give it once and don't advertise. If it is `null`, leave it out.

Keep the whole answer short enough to read in a minute. For a position, give the best move, the reason from its line, and the answer to each move in `tried`.

## When it doesn't work

- **The ChessCadence tools aren't available:** say in one sentence that the check needs them, and that ChessCadence has to be switched on in this app's settings, without an account. Don't replace the check with your own judgment.
- **The tool says that Stockfish is busy or has reached its limit:** say that the game has not been checked, and give the link from the message, where the review runs in the browser.
- **The tool can't read the moves:** show the person that spot and ask. Don't guess the move.

## Other questions

The ChessCadence tools also answer questions about openings, popular moves at a rating, rating percentiles and the daily puzzle.
