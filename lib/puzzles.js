/* Lichess Puzzle Database sample. Data is CC0. FEN includes the move that sets up the puzzle; moves[1] begins the solver's line. */
export const puzzles = [
  {
    "id": "03U5L",
    "fen": "r1b1k2N/pppp2pp/2n5/3Qp3/2B5/8/PPP4P/RNB1q1Kn w q - 2 12",
    "moves": [
      "c4f1",
      "e1f2",
      "g1h1",
      "f2f1"
    ],
    "rating": 1088,
    "rd": 75,
    "theme": "deflection",
    "themes": [
      "deflection",
      "kingsideAttack",
      "mate",
      "mateIn2",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "02zyG",
    "fen": "r4rk1/ppp3pp/1bnq1p2/1B2p3/2P5/1QP1nN2/PP3PPP/R4RK1 b - - 0 14",
    "moves": [
      "e3f1",
      "c4c5",
      "g8h8",
      "c5d6"
    ],
    "rating": 1046,
    "rd": 78,
    "theme": "discoveredAttack",
    "themes": [
      "advantage",
      "discoveredAttack",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "01LO7",
    "fen": "r3r1k1/1pqb1p1p/4p1nQ/p1bp3N/3p4/P2B1P2/1PP2P1P/R3R1K1 b - - 0 17",
    "moves": [
      "c5f8",
      "h5f6",
      "g8h8",
      "h6h7"
    ],
    "rating": 1131,
    "rd": 76,
    "theme": "fork",
    "themes": [
      "fork",
      "mate",
      "mateIn2",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "00XL2",
    "fen": "2kr3r/ppp3pp/6q1/3Pnp2/1PP1p3/7P/P2QNPP1/R4RK1 w - - 1 17",
    "moves": [
      "d2d4",
      "e5f3",
      "g1h1",
      "f3d4"
    ],
    "rating": 948,
    "rd": 77,
    "theme": "pin",
    "themes": [
      "crushing",
      "middlegame",
      "pin",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "00DBg",
    "fen": "rn2kbnr/pp6/2p2p2/4P3/4P1pq/2N3N1/PPPB2B1/R2Q1RK1 w kq - 1 17",
    "moves": [
      "g1f2",
      "f8c5",
      "d2e3",
      "c5e3",
      "f2e3",
      "h4g3"
    ],
    "rating": 1168,
    "rd": 75,
    "theme": "attraction",
    "themes": [
      "advantage",
      "attraction",
      "exposedKing",
      "long",
      "middlegame"
    ],
    "popularity": 100
  },
  {
    "id": "00BJm",
    "fen": "r2q1rk1/1Q2bppp/p1N1p3/1p6/2pP1n2/2P5/PP3PPP/R4RK1 b - - 1 18",
    "moves": [
      "d8d5",
      "c6e7",
      "g8h8",
      "e7d5"
    ],
    "rating": 1050,
    "rd": 76,
    "theme": "fork",
    "themes": [
      "advantage",
      "fork",
      "hangingPiece",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "033FN",
    "fen": "rn2kb1r/p4ppp/1qp2n2/1p2p2b/1PBpP3/2PP1P2/PB2N1PP/RN1Q1RK1 w kq - 1 11",
    "moves": [
      "c4b3",
      "d4c3",
      "g1h1",
      "c3b2"
    ],
    "rating": 1011,
    "rd": 78,
    "theme": "advancedPawn",
    "themes": [
      "advancedPawn",
      "crushing",
      "discoveredAttack",
      "opening",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "02zar",
    "fen": "r1bk1r2/pppp2pp/8/2PNnq2/5Q2/8/PPP3PP/R1B1R1K1 w - - 1 17",
    "moves": [
      "f4e5",
      "f5f2",
      "g1h1",
      "f2f1",
      "e1f1",
      "f8f1"
    ],
    "rating": 1151,
    "rd": 75,
    "theme": "backRankMate",
    "themes": [
      "backRankMate",
      "long",
      "mate",
      "mateIn3",
      "middlegame",
      "sacrifice"
    ],
    "popularity": 99
  },
  {
    "id": "01U4x",
    "fen": "r3k2r/ppp2ppp/n3b3/1N1p1q2/3P4/1BP5/PP4PP/R1BQ3K b kq - 0 14",
    "moves": [
      "c7c6",
      "b5d6",
      "e8d7",
      "d6f5"
    ],
    "rating": 1294,
    "rd": 77,
    "theme": "fork",
    "themes": [
      "advantage",
      "fork",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "01MiZ",
    "fen": "r1b2rk1/p1ppq3/5n1p/2p3p1/2Q1p3/2N2P2/PPP2KPP/4RB1R b - - 1 15",
    "moves": [
      "d7d5",
      "c3d5",
      "f6g4",
      "f2g1"
    ],
    "rating": 1406,
    "rd": 77,
    "theme": "defensiveMove",
    "themes": [
      "advantage",
      "defensiveMove",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "01V4g",
    "fen": "3r1rk1/p2nppbp/2p2np1/qpPp4/N2P1B2/PP1BP2P/5PP1/R2Q1RK1 b - - 0 15",
    "moves": [
      "b5a4",
      "b3b4",
      "a5b5",
      "d3b5"
    ],
    "rating": 1249,
    "rd": 77,
    "theme": "trappedPiece",
    "themes": [
      "advantage",
      "middlegame",
      "short",
      "trappedPiece"
    ],
    "popularity": 100
  },
  {
    "id": "03MvE",
    "fen": "r2q1rk1/ppp1bpp1/2n1b2p/3nP3/2B5/5N2/PPP1QPPP/RNBR2K1 w - - 5 10",
    "moves": [
      "b1c3",
      "d5c3",
      "b2c3",
      "e6c4"
    ],
    "rating": 1455,
    "rd": 78,
    "theme": "discoveredAttack",
    "themes": [
      "advantage",
      "discoveredAttack",
      "master",
      "opening",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "02Smp",
    "fen": "2r2rk1/pb1nqpp1/1p5p/3p1B2/3Pn3/2N2N2/PPQ2PPP/2R2RK1 w - - 0 16",
    "moves": [
      "c3d5",
      "b7d5",
      "c2c8",
      "f8c8",
      "c1c8",
      "d7f8"
    ],
    "rating": 1449,
    "rd": 76,
    "theme": "defensiveMove",
    "themes": [
      "advantage",
      "defensiveMove",
      "hangingPiece",
      "long",
      "middlegame"
    ],
    "popularity": 99
  },
  {
    "id": "01VQD",
    "fen": "r1b2rk1/ppp2p1p/6p1/1N1P2q1/1PPbBp2/6n1/1P2Q1PP/R1B2R1K w - - 5 18",
    "moves": [
      "h2g3",
      "g5h6",
      "e2h5",
      "h6h5"
    ],
    "rating": 1397,
    "rd": 75,
    "theme": "mateIn2",
    "themes": [
      "mate",
      "mateIn2",
      "middlegame",
      "short"
    ],
    "popularity": 98
  },
  {
    "id": "01mxD",
    "fen": "rn3rk1/p1b2ppp/1p1qp3/3p2n1/1P1P4/PN1QPN2/5PPP/R3BRK1 w - - 6 17",
    "moves": [
      "b4b5",
      "g5f3",
      "g2f3",
      "d6h2"
    ],
    "rating": 1215,
    "rd": 77,
    "theme": "kingsideAttack",
    "themes": [
      "kingsideAttack",
      "mate",
      "mateIn2",
      "opening",
      "short"
    ],
    "popularity": 98
  },
  {
    "id": "01ehq",
    "fen": "2kr3r/1bpp1ppp/1b4q1/p3Pn2/PpN5/1BpP1P2/1P1BQ1PP/R4R1K w - - 0 18",
    "moves": [
      "b2c3",
      "f5g3",
      "h2g3",
      "g6h5"
    ],
    "rating": 1493,
    "rd": 76,
    "theme": "kingsideAttack",
    "themes": [
      "kingsideAttack",
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short"
    ],
    "popularity": 97
  },
  {
    "id": "00Ngg",
    "fen": "3qk2r/1p1bbppp/4pn2/1BPp1n2/3P4/4PN2/5PPP/BN1QK2R w Kk - 1 15",
    "moves": [
      "d1e2",
      "d8a5",
      "a1c3",
      "a5b5"
    ],
    "rating": 1547,
    "rd": 79,
    "theme": "fork",
    "themes": [
      "advantage",
      "fork",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "00qk4",
    "fen": "3r4/ppN1kppp/5n2/8/1n3Nb1/4P3/1B3PPP/R3KB1R w KQ - 0 18",
    "moves": [
      "a1c1",
      "b4c2",
      "c1c2",
      "d8d1"
    ],
    "rating": 1624,
    "rd": 74,
    "theme": "mateIn2",
    "themes": [
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short"
    ],
    "popularity": 98
  },
  {
    "id": "01d2J",
    "fen": "r3r1k1/pp4pp/2pq4/3nNQ1b/3P4/4pP1P/PP2P1B1/1K1R3R b - - 0 19",
    "moves": [
      "g7g6",
      "f5f7",
      "g8h8",
      "f7e8",
      "a8e8",
      "e5f7",
      "h8g7",
      "f7d6"
    ],
    "rating": 1573,
    "rd": 73,
    "theme": "clearance",
    "themes": [
      "clearance",
      "crushing",
      "fork",
      "middlegame",
      "sacrifice",
      "veryLong"
    ],
    "popularity": 96
  },
  {
    "id": "02nli",
    "fen": "r2q2rk/pp1n1pnp/2p5/3pP3/3P1Q1N/8/PPP2PPP/R4RK1 b - - 2 18",
    "moves": [
      "f7f5",
      "h4g6",
      "h7g6",
      "f4h6"
    ],
    "rating": 1720,
    "rd": 76,
    "theme": "kingsideAttack",
    "themes": [
      "kingsideAttack",
      "mate",
      "mateIn2",
      "middlegame",
      "sacrifice",
      "short"
    ],
    "popularity": 96
  },
  {
    "id": "03OJW",
    "fen": "r2q3r/pbpn1k2/1p2pb1B/4n3/4NQp1/3B4/PPP2PPP/R3R1K1 b - - 3 16",
    "moves": [
      "e5g6",
      "e4g5",
      "f7g8",
      "d3g6"
    ],
    "rating": 1632,
    "rd": 75,
    "theme": "deflection",
    "themes": [
      "crushing",
      "deflection",
      "discoveredAttack",
      "middlegame",
      "pin",
      "short"
    ],
    "popularity": 96
  },
  {
    "id": "00ZWf",
    "fen": "r1b2bnr/ppQp3p/2n2q1k/6pP/2B1P3/3P4/PPP2PP1/RNB1K2R w KQ - 1 11",
    "moves": [
      "c2c3",
      "f8d6",
      "c7d6",
      "f6d6"
    ],
    "rating": 1521,
    "rd": 75,
    "theme": "trappedPiece",
    "themes": [
      "crushing",
      "middlegame",
      "short",
      "trappedPiece"
    ],
    "popularity": 95
  },
  {
    "id": "02Dnf",
    "fen": "rnbq1rk1/p3b1pp/4pP2/1Pp3B1/8/2p2N2/PP3PPP/R2QKB1R b KQ - 0 11",
    "moves": [
      "c3b2",
      "f6e7",
      "d8d1",
      "a1d1"
    ],
    "rating": 1627,
    "rd": 75,
    "theme": "advancedPawn",
    "themes": [
      "advancedPawn",
      "crushing",
      "fork",
      "opening",
      "short"
    ],
    "popularity": 95
  },
  {
    "id": "016rF",
    "fen": "r4qk1/pppb2p1/1bnp1R2/6N1/8/2NQ2B1/PP4PP/7K b - - 0 19",
    "moves": [
      "f8f6",
      "d3h7",
      "g8f8",
      "h7h8",
      "f8e7",
      "c3d5"
    ],
    "rating": 1777,
    "rd": 75,
    "theme": "kingsideAttack",
    "themes": [
      "kingsideAttack",
      "long",
      "mate",
      "mateIn3",
      "middlegame"
    ],
    "popularity": 95
  },
  {
    "id": "00IYg",
    "fen": "r1b2r2/pp2npp1/1qn1p1k1/3pP1N1/3P3P/P7/1P1Q1PP1/RN2K2R b KQ - 0 13",
    "moves": [
      "f7f6",
      "h4h5",
      "g6h6",
      "g5e6",
      "h6h7",
      "e6f8"
    ],
    "rating": 1857,
    "rd": 74,
    "theme": "discoveredAttack",
    "themes": [
      "advantage",
      "discoveredAttack",
      "long",
      "middlegame"
    ],
    "popularity": 100
  },
  {
    "id": "00JsQ",
    "fen": "r1b1k1nr/pp1np2p/2q1Npp1/2P1p3/2B5/2N3B1/PPPR1PPP/2K4R b kq - 2 14",
    "moves": [
      "d7c5",
      "d2d8",
      "e8f7",
      "d8f8"
    ],
    "rating": 1820,
    "rd": 80,
    "theme": "mateIn2",
    "themes": [
      "mate",
      "mateIn2",
      "middlegame",
      "short"
    ],
    "popularity": 100
  },
  {
    "id": "00NHK",
    "fen": "r1b2rk1/1p2b1p1/pqn1p1P1/3pP3/1P1P4/P1N1P3/6P1/R2QK2R b KQ - 0 17",
    "moves": [
      "c6e5",
      "h1h8",
      "g8h8",
      "d1h5",
      "h8g8",
      "h5h7"
    ],
    "rating": 1831,
    "rd": 75,
    "theme": "attraction",
    "themes": [
      "attraction",
      "fork",
      "long",
      "mate",
      "mateIn3",
      "middlegame",
      "sacrifice"
    ],
    "popularity": 97
  },
  {
    "id": "01xmi",
    "fen": "r1bqk2r/pp2nppp/4p3/2bnP3/8/3B1N2/PP2QPPP/RNB2RK1 b kq - 1 10",
    "moves": [
      "e7g6",
      "d3g6",
      "f7g6",
      "e2b5",
      "c8d7",
      "b5c5"
    ],
    "rating": 2028,
    "rd": 76,
    "theme": "clearance",
    "themes": [
      "clearance",
      "crushing",
      "fork",
      "long",
      "opening"
    ],
    "popularity": 96
  },
  {
    "id": "03CZE",
    "fen": "r1bq1r1k/2p1b2p/p1np2p1/1p2p1P1/n3PN2/P1PP1Q2/BP3P2/RNB1K2R b KQ - 1 15",
    "moves": [
      "e5f4",
      "h1h7",
      "h8h7",
      "f3h1",
      "c8h3",
      "h1h3",
      "h7g7",
      "h3h6"
    ],
    "rating": 1867,
    "rd": 75,
    "theme": "attraction",
    "themes": [
      "attraction",
      "kingsideAttack",
      "mate",
      "mateIn4",
      "middlegame",
      "sacrifice",
      "veryLong"
    ],
    "popularity": 96
  },
  {
    "id": "01qh2",
    "fen": "r1b1r1k1/pp1p1Npp/2p2q2/2bn3Q/2B5/3P4/PPP2PPP/R1B2RK1 w - - 0 12",
    "moves": [
      "c4d5",
      "f6f2",
      "g1h1",
      "f2f1"
    ],
    "rating": 2032,
    "rd": 77,
    "theme": "deflection",
    "themes": [
      "deflection",
      "kingsideAttack",
      "mate",
      "mateIn2",
      "opening",
      "short"
    ],
    "popularity": 95
  },
  {
    "id": "01UsT",
    "fen": "r3r1k1/pp2qp1p/3b2p1/3p4/3P2n1/1PN5/PBP1BPPP/R2QK2R w KQ - 6 15",
    "moves": [
      "h2h3",
      "g4f2",
      "e1f2",
      "e7e3",
      "f2f1",
      "d6g3"
    ],
    "rating": 2072,
    "rd": 77,
    "theme": "attraction",
    "themes": [
      "advantage",
      "attackingF2F7",
      "attraction",
      "defensiveMove",
      "long",
      "middlegame",
      "sacrifice"
    ],
    "popularity": 95
  },
  {
    "id": "01vxD",
    "fen": "rn1q1r1k/pbN5/1pp1Qp1p/2Pp2p1/3Pn3/P7/1P2PPPP/R3KBNR w KQ - 1 17",
    "moves": [
      "c7a8",
      "b7c8",
      "e6c8",
      "d8c8"
    ],
    "rating": 1807,
    "rd": 75,
    "theme": "trappedPiece",
    "themes": [
      "crushing",
      "middlegame",
      "short",
      "trappedPiece"
    ],
    "popularity": 95
  },
  {
    "id": "01Aoh",
    "fen": "r1b2rk1/3nbppp/p2pp3/q5B1/2PQ3P/2NB4/PP4PR/3K2N1 b - - 4 16",
    "moves": [
      "e7g5",
      "d3h7",
      "g8h7",
      "h4g5",
      "h7g6",
      "d4h4"
    ],
    "rating": 2310,
    "rd": 80,
    "theme": "clearance",
    "themes": [
      "advantage",
      "clearance",
      "defensiveMove",
      "discoveredAttack",
      "intermezzo",
      "kingsideAttack",
      "long",
      "middlegame"
    ],
    "popularity": 100
  },
  {
    "id": "01xUb",
    "fen": "r1b1k2r/1p2qpbp/p1n1pnp1/8/Q7/2N2N2/PP1B1PPP/2KR1B1R b kq - 9 14",
    "moves": [
      "b7b5",
      "f1b5",
      "e8g8",
      "b5c6"
    ],
    "rating": 2123,
    "rd": 76,
    "theme": "pin",
    "themes": [
      "advantage",
      "opening",
      "pin",
      "short"
    ],
    "popularity": 97
  },
  {
    "id": "01fsb",
    "fen": "3q1rk1/1R3ppp/r5b1/p1bN4/6P1/5N1P/P1P2P2/3QR1K1 w - - 1 18",
    "moves": [
      "b7d7",
      "d8d7",
      "d5f6",
      "a6f6",
      "d1d7",
      "f6f3"
    ],
    "rating": 2107,
    "rd": 76,
    "theme": "hangingPiece",
    "themes": [
      "advantage",
      "hangingPiece",
      "long",
      "master",
      "middlegame"
    ],
    "popularity": 95
  },
  {
    "id": "03Cdz",
    "fen": "r1b1rnk1/pp1n1p1p/4p1pP/3pP3/3Q1P2/2N3q1/PPPKB1P1/R6R b - - 2 18",
    "moves": [
      "b7b6",
      "e2f3",
      "c8a6",
      "h1h3",
      "g3h3",
      "g2h3"
    ],
    "rating": 2258,
    "rd": 76,
    "theme": "trappedPiece",
    "themes": [
      "advantage",
      "long",
      "middlegame",
      "trappedPiece"
    ],
    "popularity": 95
  },
  {
    "id": "02vZm",
    "fen": "r4rk1/5pp1/pqnNp2p/1p6/5P1b/1B5P/PP2Q1P1/2R2R1K b - - 0 19",
    "moves": [
      "a8d8",
      "d6f7",
      "c6d4",
      "f7h6",
      "g7h6",
      "e2g4",
      "g8h7",
      "g4h4"
    ],
    "rating": 2247,
    "rd": 76,
    "theme": "fork",
    "themes": [
      "advantage",
      "fork",
      "middlegame",
      "veryLong"
    ],
    "popularity": 94
  },
  {
    "id": "03IMR",
    "fen": "r2qkb1r/pp3ppp/4pn2/1N3b2/Q1nP4/5N2/PP3PPP/R1B1R1K1 b kq - 1 11",
    "moves": [
      "c4b6",
      "b5d6",
      "e8e7",
      "d6f5"
    ],
    "rating": 2235,
    "rd": 77,
    "theme": "doubleCheck",
    "themes": [
      "doubleCheck",
      "mate",
      "mateIn2",
      "opening",
      "pin",
      "short"
    ],
    "popularity": 94
  },
  {
    "id": "00LZl",
    "fen": "r2qkb1r/ppp2ppp/2n5/3pPb2/3n1B2/2NB1N2/PP3PPP/R2QK2R b KQkq - 3 9",
    "moves": [
      "f8b4",
      "f3d4",
      "c6d4",
      "d1a4",
      "d4c6",
      "d3f5"
    ],
    "rating": 2210,
    "rd": 77,
    "theme": "deflection",
    "themes": [
      "advantage",
      "deflection",
      "fork",
      "long",
      "opening"
    ],
    "popularity": 93
  },
  {
    "id": "02j44",
    "fen": "rn3knr/pbppq3/1p4Bp/4P1pQ/2p5/2P3N1/P4PPP/R3R1K1 b - - 1 17",
    "moves": [
      "b8c6",
      "h5f3",
      "f8g7",
      "g3f5",
      "g7g6",
      "f5e7",
      "c6e7",
      "f3b7"
    ],
    "rating": 2223,
    "rd": 81,
    "theme": "exposedKing",
    "themes": [
      "crushing",
      "exposedKing",
      "fork",
      "middlegame",
      "veryLong"
    ],
    "popularity": 92
  },
  {
    "id": "03BKg",
    "fen": "1rbq1k1r/p1p3pp/2nbPpn1/3N4/3P4/2P2Q2/PP3PPP/R1B1R1K1 b - - 2 18",
    "moves": [
      "c6e7",
      "f3f6",
      "g7f6",
      "c1h6",
      "f8g8",
      "d5f6"
    ],
    "rating": 2512,
    "rd": 82,
    "theme": "intermezzo",
    "themes": [
      "intermezzo",
      "long",
      "mate",
      "mateIn3",
      "opening",
      "sacrifice"
    ],
    "popularity": 93
  },
  {
    "id": "01uWs",
    "fen": "2kr3r/bpp2pp1/2pqbn2/P6p/1p2P3/2PP3P/2N1BPP1/R1BQK2R w KQ - 1 14",
    "moves": [
      "c2b4",
      "f6e4",
      "d3e4",
      "d6c5",
      "e1g1",
      "d8d1"
    ],
    "rating": 2585,
    "rd": 84,
    "theme": "discoveredAttack",
    "themes": [
      "crushing",
      "discoveredAttack",
      "long",
      "middlegame",
      "sacrifice"
    ],
    "popularity": 93
  },
  {
    "id": "03Idr",
    "fen": "r1b2k1r/p1bp2p1/1pn4p/2p2q2/4N2N/1Q6/PP3PPP/R1B1R1K1 b - - 3 15",
    "moves": [
      "f5g4",
      "e4g5",
      "c7h2",
      "g1h1"
    ],
    "rating": 2516,
    "rd": 82,
    "theme": "defensiveMove",
    "themes": [
      "crushing",
      "defensiveMove",
      "opening",
      "quietMove",
      "short"
    ],
    "popularity": 92
  },
  {
    "id": "01o5f",
    "fen": "rn2k3/pp6/2pp2pp/4Prq1/2B4b/2N2N2/PPP5/R2Q1K1R w q - 2 17",
    "moves": [
      "e5d6",
      "g5e3",
      "h1h2",
      "f5f3",
      "f1g2",
      "f3f2",
      "g2h1",
      "f2h2"
    ],
    "rating": 2544,
    "rd": 101,
    "theme": "exposedKing",
    "themes": [
      "advantage",
      "exposedKing",
      "middlegame",
      "pin",
      "veryLong"
    ],
    "popularity": 91
  },
  {
    "id": "03E8w",
    "fen": "rnq2rk1/ppp1bNpp/4p3/3b2BP/2BP2P1/2P5/P1P1Q3/R4RK1 b - - 4 15",
    "moves": [
      "f8f7",
      "c4d5",
      "f7f1",
      "a1f1",
      "e6d5",
      "g5e7",
      "b8c6",
      "f1f8",
      "c8f8",
      "e7f8"
    ],
    "rating": 2417,
    "rd": 100,
    "theme": "fork",
    "themes": [
      "advantage",
      "fork",
      "middlegame",
      "veryLong"
    ],
    "popularity": 90
  },
  {
    "id": "00sJ9",
    "fen": "r3r1k1/p4ppp/2p2n2/1p6/3P1qb1/2NQR3/PPB2PP1/R1B3K1 w - - 5 18",
    "moves": [
      "e3g3",
      "e8e1",
      "g1h2",
      "e1c1",
      "a1c1",
      "f4h6",
      "h2g1",
      "h6c1"
    ],
    "rating": 2543,
    "rd": 97,
    "theme": "attraction",
    "themes": [
      "advantage",
      "attraction",
      "fork",
      "middlegame",
      "sacrifice",
      "veryLong"
    ],
    "popularity": 90
  },
  {
    "id": "031tN",
    "fen": "r2q1rk1/1bppnpbp/p5p1/1p3PN1/3nP3/1B6/PP4PP/RNBQ1RK1 b - - 0 12",
    "moves": [
      "g6f5",
      "d1h5",
      "h7h6",
      "g5f7",
      "f8f7",
      "b3f7"
    ],
    "rating": 2507,
    "rd": 96,
    "theme": "kingsideAttack",
    "themes": [
      "advantage",
      "kingsideAttack",
      "long",
      "opening"
    ],
    "popularity": 85
  },
  {
    "id": "02Fdp",
    "fen": "3k3r/pp1P1ppp/r1p3q1/1N3n2/6n1/8/PP3PPP/2RQR1K1 b - - 2 19",
    "moves": [
      "g6f6",
      "d1g4",
      "c6b5",
      "c1c8",
      "d8d7",
      "c8h8"
    ],
    "rating": 2409,
    "rd": 90,
    "theme": "exposedKing",
    "themes": [
      "crushing",
      "exposedKing",
      "long",
      "middlegame",
      "skewer"
    ],
    "popularity": 84
  }
];
