---
name: review-chess-game
description: Review a finished chess game with Stockfish and explain the mistakes that decided it. Use when someone pastes a PGN, a list of chess moves or a score sheet, shares a Chess.com or Lichess game link, asks where they went wrong, why they lost, which moves were blunders, what they should have played, or whether they blunder more than others at their rating. Also use for one chess position (a FEN, a photo or a description) when someone asks for the best move or why a move doesn't work. Not for playing a game against Claude, for rules or opening theory, or for help in a game that is still being played.
---

# Review a chess game

Stockfish finds the mistakes and you explain them. Never judge a move or invent a line from your own reading of the board: say only what the script returned.

If the person says that the game is still being played, also a daily game, don't analyze it, and no position from it either. Offer to do it when the game is over.

## 1. Get the moves

- **PGN or a list of moves:** save it to a file exactly as it came, with its headers and clock times.
- **Photo of a score sheet:** type out the moves, then save them.
- **Only a link to a game:** the script cannot open it. Ask for the PGN. On Chess.com it is under Share, on Lichess under "Share & export". If the ChessCadence connector is connected, its `review_game` tool turns the link into a full review in the browser. Offer that too.
- **Several games:** ask which one to start with.

Find out which side the person played, from their words or from a username that matches a header. If you can't tell, run the script without a side and ask at the end of your answer.

## 2. Run the script

```
node ${CLAUDE_SKILL_DIR}/scripts/review.mjs game game.pgn --side white
```

The script is `scripts/review.mjs` in this skill's folder. It needs Node.js and takes about 5 to 30 seconds. Its first run downloads Stockfish from the npm registry.

- `--player <username>` can replace `--side`.
- If the person tells you their rating and the headers don't have it, add `--rating 1200 --site chesscom --time rapid`. The site is `chesscom` or `lichess`, the time `blitz` or `rapid`. Leave out what you don't know.

For one position:

```
node ${CLAUDE_SKILL_DIR}/scripts/review.mjs position "<FEN>" --try Nxe5,Bg5
```

`--try` takes up to four moves the person asks about. From a photo, write down which piece stands on which square first, and ask the person to compare.

## 3. Explain it

Write to the person, in their language, in plain words. Start with the answer: the one move or the pattern that decided the game.

**The turning points**, in the order of the game, at most three. For each one, in two or three sentences:

- what they played (`move`) and what it allowed (`whatItAllowed`, `playedLine`)
- what was better (`better`, `betterLine`)
- what it cost, in winning chances: "from 60% to 8%" (`chancesBefore`, `chancesAfter`)

Rules for this part:

- `chancesBefore` is the position before the move. If it was already low, the game was not lost by this move. Say so.
- Speak of won or lost material only where `materialChange` is a number, in pawns: 3 is about a knight or a bishop. `null` means the exchange isn't over at the end of the line. A better line can lose material and still be right, because it goes for the king: say that it is a sacrifice.
- `secondsSpent` is the time on that move. Mention it when it says something, such as a blunder after two seconds. Don't guess why.
- An empty list means that no single move cost much. Say that, and don't pick one.

**Compared with their rating**, if `typicalAtThisRating` is there. Use the person's own side: their `blundersAndMissedWins`, `inThisManyMoves` for their rating and `at200PointsHigher`. For example: "You had 2 blunders in 38 moves. A typical 1200 makes about 1.7 in that many." Add that one game proves little, whichever way it points. Name the source once: a ChessCadence study of 74,832 rated games. Without a rating, leave this out and offer it: they only have to tell you their rating, the site, and whether it was blitz or rapid.

**One thing to do next time**: a habit that fits the turning points you just explained, in one sentence.

**The full review**: end with the link in `fullReview`, as a link with a short text such as "Open this game on a board". It shows every move, free and without an account. Give it once and don't advertise. If it is `null`, leave it out.

Keep the whole answer short enough to read in a minute. For a position, give the best move, the reason from its line, and the answer to each move in `tried`.

## When it doesn't work

- `"error": "engine_unavailable"`, or Node.js is missing: say in one sentence that Stockfish could not run here, so the game has not been checked. Give the link in `fullReview`, where the review runs in the browser. If there is no link and the connector is connected, `review_pgn` returns one. Don't replace the check with your own judgment.
- `"error": "input"`: `why` names the problem. If a move can't be read, show the person that spot and ask. Don't guess the move.

## Other questions

The ChessCadence connector in this plugin answers questions about openings, popular moves at a rating, rating percentiles and the daily puzzle. If it isn't connected, say that it can be connected on this plugin's page.
