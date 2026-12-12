import { Chess } from './chess.js';
// Compact opening book: "ECO|Name|moves"
const LINES = `C20|King's Pawn Game|e4 e5
C40|King's Knight Opening|e4 e5 Nf3
C41|Philidor Defense|e4 e5 Nf3 d6
B00|King's Pawn|e4
A40|Queen's Pawn|d4
A10|English Opening|c4 e5 Nc3 Nf6 Nf3 Nc6
A04|Reti Opening|Nf3 d5 c4 e6 g3 Nf6
C50|Italian Game|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6
C55|Two Knights Defense|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5
C60|Ruy Lopez|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6
C65|Ruy Lopez: Berlin|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4
C45|Scotch Game|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6
C42|Petrov Defense|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5
C41|Philidor Defense|e4 e5 Nf3 d6 d4 exd4 Nxd4 Nf6
C30|King's Gambit|e4 e5 f4 exf4 Nf3 g5
C25|Vienna Game|e4 e5 Nc3 Nf6 f4 d5
C47|Four Knights|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4
B20|Sicilian Defense|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3
B90|Sicilian: Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
B70|Sicilian: Dragon|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
B30|Sicilian: Old Sicilian|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5
B40|Sicilian: French Variation|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6
B22|Sicilian: Alapin|e4 c5 c3 Nf6 e5 Nd5
C00|French Defense|e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7
C02|French: Advance|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3
B10|Caro-Kann Defense|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5
B12|Caro-Kann: Advance|e4 c6 d4 d5 e5 Bf5 Nf3 e6
B01|Scandinavian Defense|e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6
B07|Pirc Defense|e4 d6 d4 Nf6 Nc3 g6
B06|Modern Defense|e4 g6 d4 Bg7 Nc3 d6
B02|Alekhine Defense|e4 Nf6 e5 Nd5 d4 d6
D06|Queen's Gambit|d4 d5 c4
D30|Queen's Gambit Declined|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3
D20|Queen's Gambit Accepted|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5
D10|Slav Defense|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5
D02|London System|d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6
D00|London System|d4 d5 Bf4 Nf6 e3 c5
A45|Indian Defense|d4 Nf6 Bg5 Ne4
E60|King's Indian Defense|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5
E20|Nimzo-Indian Defense|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O
E12|Queen's Indian Defense|d4 Nf6 c4 e6 Nf3 b6 g3 Bb7
D70|Grunfeld Defense|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7
A57|Benko Gambit|d4 Nf6 c4 c5 d5 b5
A60|Benoni Defense|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6
A80|Dutch Defense|d4 f5 g3 Nf6 Bg2 e6`;

export const book = new Map();
for (const line of LINES.split('\n')) {
  const [eco, name, moves] = line.split('|');
  let p = new Chess();
  moves.split(' ').forEach((san, i) => {
    const m = p.fromSan(san);
    if (!m) throw new Error('Bad book line ' + name + ' ' + san);
    p = p.play(m);
    // Only the end of a line names an opening; earlier positions are just "book".
    const end = i + 1 === moves.split(' ').length;
    if (end) book.set(p.key(), { eco, name });
    else if (!book.has(p.key())) book.set(p.key(), {});
  });
}
