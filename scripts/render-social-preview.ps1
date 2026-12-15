Add-Type -AssemblyName System.Drawing

$renderer = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
public static class GhostMatePreview {
  static Color C(string hex) { return ColorTranslator.FromHtml(hex); }
  static Font F(float size, FontStyle style=FontStyle.Regular) { return new Font("Arial",size,style,GraphicsUnit.Pixel); }
  static GraphicsPath Round(float x,float y,float w,float h,float r) {
    var p=new GraphicsPath(); float d=r*2;
    p.AddArc(x,y,d,d,180,90); p.AddArc(x+w-d,y,d,d,270,90); p.AddArc(x+w-d,y+h-d,d,d,0,90); p.AddArc(x,y+h-d,d,d,90,90); p.CloseFigure(); return p;
  }
  static void Box(Graphics g,float x,float y,float w,float h,float r,Color fill,Color? edge=null) {
    using(var p=Round(x,y,w,h,r)) { using(var b=new SolidBrush(fill)) g.FillPath(b,p); if(edge.HasValue) using(var pen=new Pen(edge.Value,1)) g.DrawPath(pen,p); }
  }
  static void Txt(Graphics g,string s,float x,float y,float size,Color color,FontStyle style=FontStyle.Regular) {
    using(var f=F(size,style)) using(var b=new SolidBrush(color)) g.DrawString(s,f,b,x,y);
  }
  static void Center(Graphics g,string s,float x,float y,float w,float h,float size,Color color) {
    using(var f=F(size,FontStyle.Regular)) using(var b=new SolidBrush(color)) using(var sf=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center}) g.DrawString(s,f,b,new RectangleF(x,y,w,h),sf);
  }
  public static void Render(string path) {
    using(var bmp=new Bitmap(1200,630,PixelFormat.Format32bppArgb)) using(var g=Graphics.FromImage(bmp)) {
      g.SmoothingMode=SmoothingMode.AntiAlias; g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
      using(var bg=new LinearGradientBrush(new Rectangle(0,0,1200,630),C("#262522"),C("#34332f"),35f))g.FillRectangle(bg,0,0,1200,630);
      using(var glow=new SolidBrush(Color.FromArgb(22,156,204,101)))g.FillEllipse(glow,610,-120,650,650);
      Box(g,72,52,44,44,12,C("#81b64c")); Center(g,"G",72,52,44,44,27,C("#20251a")); Txt(g,"Ghost",130,59,25,C("#f1f0ed"),FontStyle.Bold); Txt(g,"Mate",202,59,25,C("#b7d88e"));
      Box(g,78,169,222,34,17,C("#302e2b"),Color.FromArgb(90,156,204,101)); using(var dot=new SolidBrush(C("#a8d77b")))g.FillEllipse(dot,92,182,8,8); Txt(g,"MEET YOUR CHESS COACH",110,178,11,C("#c4e3a1"),FontStyle.Bold);
      Txt(g,"This is",78,223,61,C("#f1f0ed"),FontStyle.Bold); Txt(g,"Lil Ghost.",78,292,61,C("#9ccc65"),FontStyle.Bold);
      Txt(g,"A tiny chess coach with big reactions.",82,393,19,C("#d0cec6")); Txt(g,"Play your friend. Review every move together.",82,425,16,C("#aaa79f"));
      Box(g,78,472,226,49,9,C("#81b64c")); Txt(g,"PLAY WITH GHOSTMATE",100,489,13,C("#20251a"),FontStyle.Bold); Txt(g,"GHOST-MATE.GITHUB.IO",80,552,11,C("#8d8a82"),FontStyle.Bold);
      Box(g,682,62,448,506,28,C("#283226"),Color.FromArgb(45,255,255,255)); Box(g,704,84,404,462,18,C("#272a24"));
      Box(g,728,362,356,150,11,C("#e9e5d7"));
      for(int row=0;row<3;row++)for(int col=0;col<8;col++)if((row+col)%2==0)using(var b=new SolidBrush(C("#82977b")))g.FillRectangle(b,728+col*44.5f,362+row*50,44.5f,50);
      using(var b=new SolidBrush(Color.FromArgb(155,223,196,93))){g.FillRectangle(b,862,362,44.5f,50);g.FillRectangle(b,951,412,44.5f,50);}
      using(var pen=new Pen(C("#b6e589"),5)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.ArrowAnchor;g.DrawLine(pen,885,386,976,430);}
      using(var ghost=new GraphicsPath()) {
        ghost.AddLine(804,352,804,248); ghost.AddBezier(804,248,804,177,842,129,906,129); ghost.AddBezier(906,129,970,129,1008,177,1008,248); ghost.AddLine(1008,248,1008,352);
        ghost.AddLine(1008,352,986,337); ghost.AddLine(986,337,963,359); ghost.AddLine(963,359,939,338); ghost.AddLine(939,338,913,360); ghost.AddLine(913,360,888,338); ghost.AddLine(888,338,863,359); ghost.AddLine(863,359,840,337); ghost.AddLine(840,337,804,352); ghost.CloseFigure();
        using(var fill=new LinearGradientBrush(new Rectangle(804,129,204,231),C("#fffef4"),C("#dce7d4"),35f))g.FillPath(fill,ghost);
        using(var pen=new Pen(C("#9bb48c"),3))g.DrawPath(pen,ghost);
      }
      using(var tuft=new GraphicsPath()){tuft.AddBezier(892,137,887,117,893,105,906,103);tuft.AddBezier(906,103,919,101,926,113,920,131);using(var b=new SolidBrush(C("#dce7d4")))g.FillPath(b,tuft);using(var p=new Pen(C("#9bb48c"),3))g.DrawPath(p,tuft);}
      using(var eye=new SolidBrush(C("#343832"))){g.FillEllipse(eye,861,227,16,24);g.FillEllipse(eye,935,227,16,24);}
      using(var cheek=new SolidBrush(Color.FromArgb(175,216,141,130))){g.FillEllipse(cheek,828,260,24,12);g.FillEllipse(cheek,960,260,24,12);}
      using(var mouth=new Pen(C("#555b4e"),4)){mouth.StartCap=LineCap.Round;mouth.EndCap=LineCap.Round;g.DrawArc(mouth,890,263,32,25,15,150);}
      using(var sparkle=new SolidBrush(C("#e8c86d"))){g.FillEllipse(sparkle,1004,168,10,10);g.FillEllipse(sparkle,1018,179,6,6);}
      using(var dot=new SolidBrush(C("#9ccc65")))g.FillEllipse(dot,737,101,10,10); Txt(g,"LIL GHOST - ENGINE COACH",759,95,11,C("#c9d4bf"),FontStyle.Bold);
      bmp.Save(path,ImageFormat.Png);
    }
  }
}
'@

$references = @(
  [System.Drawing.Bitmap].Assembly.Location
)
Add-Type -TypeDefinition $renderer -ReferencedAssemblies $references
$previewPath = Join-Path $PSScriptRoot '..\social-preview.png'
[GhostMatePreview]::Render($previewPath)
Copy-Item -LiteralPath $previewPath -Destination (Join-Path $PSScriptRoot '..\lil-ghost-preview.png') -Force
