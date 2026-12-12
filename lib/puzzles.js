const bases=[
 {fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w - - 0 4',move:'h5f7',theme:'Checkmate',rating:900,tip:'The queen can take the pawn beside the king.'},
 {fen:'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b - - 0 2',move:'d8h4',theme:'King attack',rating:700,tip:'Look for a diagonal route to the white king.'},
 {fen:'7k/6pp/8/8/8/3Q4/8/6K1 w - - 0 1',move:'d3d8',theme:'Queen mate',rating:850,tip:'The back rank is vulnerable.'},
 {fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',move:'d1d8',theme:'Rook mate',rating:1000,tip:'Can the rook reach the eighth rank with check?'},
 {fen:'6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1',move:'e5f7',theme:'Smothered mate',rating:1350,tip:'A knight check can be mate when the king is boxed in by its own pieces.'},
 {fen:'3q4/6k1/8/2N5/8/8/8/K7 w - - 0 1',move:'c5e6',theme:'Knight fork',rating:1450,tip:'A knight check can attack another valuable piece at the same time.'},
 {fen:'r3k3/8/6Q1/8/8/8/8/7K w - - 0 1',move:'g6c6',theme:'Queen fork',rating:1550,tip:'Give check while lining up an attack on the rook.'},
 {fen:'2q3k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1',move:'c1c8',theme:'Win the queen',rating:1100,tip:'The file is clear. Can your rook take the queen safely?'}
];
function transform(fen,rotate){
 const [placement,turn]=fen.split(' '),rows=placement.split('/').map(row=>{let a=[];for(const c of row){if(/\d/.test(c))a.push(...Array(+c).fill(''));else a.push(c)}return a});
 const out=Array.from({length:8},(_,r)=>{const src=rows[rotate?7-r:r],cells=rotate?[...src].reverse():src;let s='',n=0;for(let c of cells){if(rotate&&c)c=c===c.toUpperCase()?c.toLowerCase():c.toUpperCase();if(!c)n++;else{if(n)s+=n,n=0;s+=c}}if(n)s+=n;return s}).join('/');
 const sq=s=>{let f=s.charCodeAt(0)-97,r=+s[1]-1;if(rotate){f=7-f;r=7-r}return 'abcdefgh'[f]+(r+1)};
 return {fen:out+' '+(rotate?(turn==='w'?'b':'w'):turn)+' - - 0 1',sq};
}
export const puzzles=bases.flatMap((b,bi)=>[false,true].map((rot,ti)=>{const t=transform(b.fen,rot);return {id:bi*2+ti+1,fen:t.fen,move:t.sq(b.move.slice(0,2))+t.sq(b.move.slice(2,4)),theme:b.theme,rating:b.rating+(ti?75:0),tip:b.tip}}));
