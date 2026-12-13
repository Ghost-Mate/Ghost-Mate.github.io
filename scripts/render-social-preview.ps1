Add-Type -AssemblyName System.Drawing

$renderer = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
public static class GhostMatePreview {
  static Color C(string hex) { return ColorTranslator.FromHtml(hex); }
  static Font F(float size, FontStyle style=FontStyle.Regular, string face="Arial") { return new Font(face,size,style,GraphicsUnit.Pixel); }
  static GraphicsPath Round(float x,float y,float w,float h,float r) {
    var p=new GraphicsPath(); float d=r*2;
    p.AddArc(x,y,d,d,180,90); p.AddArc(x+w-d,y,d,d,270,90); p.AddArc(x+w-d,y+h-d,d,d,0,90); p.AddArc(x,y+h-d,d,d,90,90); p.CloseFigure(); return p;
  }
  static void Box(Graphics g,float x,float y,float w,float h,float r,Color fill,Color? edge=null) {
    using(var p=Round(x,y,w,h,r)) { using(var b=new SolidBrush(fill)) g.FillPath(b,p); if(edge.HasValue) using(var pen=new Pen(edge.Value,1)) g.DrawPath(pen,p); }
  }
  static void Txt(Graphics g,string s,float x,float y,float size,Color color,FontStyle style=FontStyle.Regular,string face="Arial") {
    using(var f=F(size,style,face)) using(var b=new SolidBrush(color)) g.DrawString(s,f,b,x,y);
  }
  static void Center(Graphics g,string s,float x,float y,float w,float h,float size,Color color,string face="Segoe UI Symbol") {
    using(var f=F(size,FontStyle.Regular,face)) using(var b=new SolidBrush(color)) using(var sf=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center}) g.DrawString(s,f,b,new RectangleF(x,y,w,h),sf);
  }
  public static void Render(string path) {
    using(var bmp=new Bitmap(1200,630,PixelFormat.Format32bppArgb)) using(var g=Graphics.FromImage(bmp)) {
      g.SmoothingMode=SmoothingMode.AntiAlias; g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit; g.InterpolationMode=InterpolationMode.HighQualityBicubic;
      using(var bg=new LinearGradientBrush(new Rectangle(0,0,1200,630),C("#f8f8f2"),C("#e9eee4"),35f)) g.FillRectangle(bg,0,0,1200,630);
      using(var b=new SolidBrush(Color.FromArgb(45,210,226,207))) g.FillEllipse(b,835,-250,650,650);
      Box(g,70,52,43,43,12,C("#173f2e")); Center(g,"G",70,51,43,43,26,C("#dceab8"),"Arial");
      Txt(g,"Ghost",126,59,25,C("#193729"),FontStyle.Bold); Txt(g,"Mate",198,59,25,C("#407152"));
      Box(g,767,52,363,42,21,C("#e5ebdf")); using(var b=new SolidBrush(C("#42835d")))g.FillEllipse(b,786,69,9,9);
      Txt(g,"YOUR PERSONAL CHESS CLUB",805,66,12,C("#45624e"),FontStyle.Bold);
      Txt(g,"Know their game.",76,155,59,C("#1a3426"),FontStyle.Bold);
      Txt(g,"Meet your match.",76,225,59,C("#347b56"),FontStyle.Bold);
      Txt(g,"Build a chess rival from public games.",82,296,19,C("#5e7164"));
      Txt(g,"Play a personal rematch. Review every move.",82,326,19,C("#5e7164"));
      Box(g,82,381,252,53,10,C("#173f2e")); Txt(g,"BUILD A GHOSTMATE",107,397,14,C("#f5f6ed"),FontStyle.Bold);
      using(var pen=new Pen(C("#dceab8"),2)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.Round;g.DrawLine(pen,298,407,316,407);g.DrawLine(pen,308,399,316,407);g.DrawLine(pen,308,415,316,407);}
      using(var b=new SolidBrush(C("#42835d")))g.FillEllipse(b,84,464,10,10);
      Txt(g,"PUBLIC GAMES  ·  NO PASSWORD REQUIRED",102,462,11,C("#738177"),FontStyle.Bold);
      Box(g,690,98,430,430,26,C("#173f2e")); Box(g,721,129,368,368,10,C("#e8eadc"));
      float sq=46f;
      for(int row=0;row<8;row++) for(int col=0;col<8;col++) if((row+col)%2==0) using(var b=new SolidBrush(C("#7d9a81")))g.FillRectangle(b,721+col*sq,129+row*sq,sq,sq);
      using(var b=new SolidBrush(Color.FromArgb(150,217,185,92))){g.FillRectangle(b,905,313,sq,sq);g.FillRectangle(b,951,221,sq,sq);}
      using(var pen=new Pen(C("#e0eabd"),4)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.ArrowAnchor;g.DrawLine(pen,928,338,969,258);}
      string[,] pieces=new string[8,8]; pieces[0,0]="♚";pieces[0,4]="♟";pieces[0,7]="♜";pieces[1,2]="♟";pieces[1,5]="♞";pieces[3,1]="♙";pieces[3,3]="♟";pieces[3,7]="♗";pieces[4,2]="♙";pieces[4,6]="♞";pieces[7,1]="♔";pieces[7,5]="♖";pieces[7,7]="♙";
      for(int row=0;row<8;row++) for(int col=0;col<8;col++) if(pieces[row,col]!=null) {
        bool white=pieces[row,col]=="♚"||pieces[row,col]=="♞"||pieces[row,col]=="♗"||pieces[row,col]=="♙";
        Center(g,pieces[row,col],721+col*sq,127+row*sq,sq,sq+3,31,white?C("#f8f7ed"):C("#263c31"));
      }
      Box(g,664,510,482,52,13,C("#fffefa"),C("#dce3da"));
      Txt(g,"PLAY",688,526,13,C("#367452"),FontStyle.Bold); Txt(g,"·",750,526,13,C("#a7b3a8"));
      Txt(g,"REVIEW",768,526,13,C("#367452"),FontStyle.Bold); Txt(g,"·",850,526,13,C("#a7b3a8"));
      Txt(g,"IMPROVE",868,526,13,C("#367452"),FontStyle.Bold); Txt(g,"ghost-mate.github.io",993,527,11,C("#829084"));
      bmp.Save(path,ImageFormat.Png);
    }
  }
}
'@

$references = @(
  [System.Drawing.Bitmap].Assembly.Location,
  [System.Drawing.Color].Assembly.Location,
  (Join-Path $PSHOME 'System.Private.Windows.Core.dll'),
  (Join-Path $PSHOME 'System.Private.Windows.GdiPlus.dll')
)
Add-Type -TypeDefinition $renderer -ReferencedAssemblies $references
[GhostMatePreview]::Render((Join-Path $PSScriptRoot '..\social-preview.png'))
