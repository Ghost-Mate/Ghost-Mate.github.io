Add-Type -AssemblyName System.Drawing

$renderer = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
public static class GhostMatePreview {
  static Color H(string s) { return ColorTranslator.FromHtml(s); }
  static Font F(float n, FontStyle style=FontStyle.Regular) { return new Font("Arial",n,style,GraphicsUnit.Pixel); }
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
  static void Center(Graphics g,string s,float x,float y,float w,float h,float size,Color color,string face="Arial") {
    using(var f=new Font(face,size,FontStyle.Regular,GraphicsUnit.Pixel)) using(var b=new SolidBrush(color)) using(var sf=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center}) g.DrawString(s,f,b,new RectangleF(x,y,w,h),sf);
  }
  public static void Render(string path) {
    using(var bmp=new Bitmap(1200,630,PixelFormat.Format32bppArgb)) using(var g=Graphics.FromImage(bmp)) {
      g.SmoothingMode=SmoothingMode.AntiAlias; g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit; g.InterpolationMode=InterpolationMode.HighQualityBicubic;
      using(var bg=new LinearGradientBrush(new Rectangle(0,0,1200,630),H("#252522"),H("#302f2a"),45f)) g.FillRectangle(bg,0,0,1200,630);
      using(var pen=new Pen(Color.FromArgb(9,255,255,255),1)) { for(int x=0;x<1200;x+=56)g.DrawLine(pen,x,0,x,630); for(int y=0;y<630;y+=56)g.DrawLine(pen,0,y,1200,y); }
      using(var b=new SolidBrush(Color.FromArgb(13,141,189,85)))g.FillEllipse(b,720,0,580,580);
      using(var p=new Pen(Color.FromArgb(22,230,228,216),1)) { g.DrawEllipse(p,750,0,520,520); p.DashPattern=new float[]{2,8}; g.DrawEllipse(p,705,-45,610,610); }
      Box(g,76,58,40,40,11,H("#95c75a"));
      using(var b=new SolidBrush(H("#252522"))) { g.FillEllipse(b,92,66,9,9); g.FillRectangle(b,88,78,17,10); PointF[] tri={new PointF(85,89),new PointF(108,89),new PointF(105,94),new PointF(88,94)}; g.FillPolygon(b,tri); }
      Txt(g,"Ghost",130,63,25,H("#f0efe8"),FontStyle.Bold); Txt(g,"Mate",202,63,25,H("#a4d76c"),FontStyle.Bold);
      Txt(g,"PLAY  ·  REVIEW  ·  IMPROVE",839,70,13,H("#d1d0c6"),FontStyle.Bold);
      Txt(g,"Make a GhostMate",78,164,60,H("#f3f2ec"),FontStyle.Bold);
      Txt(g,"out of your friend.",78,232,60,H("#9bce60"),FontStyle.Bold);
      Txt(g,"A playful chess rival, shaped by their public games.",82,315,19,H("#d0cfc6"));
      Txt(g,"Find their habits. Review every move. Rematch.",82,346,19,H("#d0cfc6"));
      Box(g,724,112,394,394,25,Color.FromArgb(48,48,44),Color.FromArgb(38,255,255,255));
      Box(g,747,135,348,348,10,H("#e6e3d5"));
      float sq=43.5f;
      for(int row=0;row<8;row++)for(int col=0;col<8;col++)if((row+col)%2==0)using(var b=new SolidBrush(H("#7e9663")))g.FillRectangle(b,747+col*sq,135+row*sq,sq,sq);
      string[,] pcs=new string[8,8]; pcs[0,0]="♚";pcs[0,4]="♟";pcs[0,7]="♜";pcs[1,2]="♟";pcs[1,5]="♞";pcs[3,1]="♙";pcs[3,3]="♟";pcs[3,7]="♗";pcs[4,2]="♙";pcs[4,6]="♞";pcs[7,1]="♔";pcs[7,5]="♖";pcs[7,7]="♙";
      for(int row=0;row<8;row++)for(int col=0;col<8;col++)if(pcs[row,col]!=null){bool white=pcs[row,col]=="♚"||pcs[row,col]=="♞"||pcs[row,col]=="♗"||pcs[row,col]=="♙";Center(g,pcs[row,col],747+col*sq,135+row*sq-2,sq,sq+4,32,white?H("#f9f8f1"):H("#34362f"),"Segoe UI Symbol");}
      using(var b=new SolidBrush(Color.FromArgb(160,155,206,96)))g.FillRectangle(b,790.5f,265.5f,43.5f,43.5f);
      using(var pen=new Pen(Color.FromArgb(190,247,245,233),2.5f)){g.DrawLine(pen,812,282,812,300);g.DrawLine(pen,808,296,812,300);g.DrawLine(pen,816,296,812,300);}
      using(var sh=new SolidBrush(Color.FromArgb(45,0,0,0)))g.FillEllipse(sh,650,486,164,30);
      using(var gp=new GraphicsPath()) {
        gp.StartFigure(); gp.AddBezier(678,475,678,420,694,378,734,378); gp.AddBezier(734,378,774,378,790,420,790,475); gp.AddLine(790,475,790,499); gp.AddBezier(790,499,783,494,777,489,770,498); gp.AddBezier(770,498,763,507,758,507,751,498); gp.AddBezier(751,498,744,490,738,489,731,498); gp.AddBezier(731,498,724,507,718,506,711,497); gp.AddBezier(711,497,704,489,697,493,690,499); gp.AddLine(690,499,678,475); gp.CloseFigure();
        using(var b=new LinearGradientBrush(new Rectangle(678,378,112,130),H("#f5f4e9"),H("#d8d9cc"),35f))g.FillPath(b,gp); using(var pen=new Pen(H("#bebfb3"),2))g.DrawPath(pen,gp);
      }
      using(var pen=new Pen(H("#d8d9cc"),8)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.Round;g.DrawBezier(pen,724,382,720,366,729,362,738,379);}
      using(var b=new SolidBrush(H("#373832"))){g.FillEllipse(b,715,429,8,12);g.FillEllipse(b,750,429,8,12);}
      using(var pen=new Pen(H("#626259"),2.5f)){pen.StartCap=LineCap.Round;pen.EndCap=LineCap.Round;g.DrawArc(pen,723,447,25,15,15,150);}
      using(var b=new SolidBrush(H("#d4978d"))){g.FillEllipse(b,704,445,9,5);g.FillEllipse(b,761,445,9,5);}
      using(var p=new Pen(H("#a4d76c"),2)){g.DrawLine(p,783,394,787,402);g.DrawLine(p,787,402,796,405);g.DrawLine(p,796,405,787,408);g.DrawLine(p,787,408,783,416);g.DrawLine(p,783,416,780,408);g.DrawLine(p,780,408,772,405);g.DrawLine(p,772,405,780,402);}
      string[] tags={"THEIR PLAYING STYLE","MOVE-BY-MOVE REVIEW","CHESS PUZZLES"}; int[] widths={182,184,136};int[] xpos={80,274,470};
      for(int i=0;i<3;i++){Box(g,xpos[i],431,widths[i],38,19,Color.FromArgb(12,255,255,255),Color.FromArgb(30,255,255,255));using(var b=new SolidBrush(H("#a4d76c")))g.FillEllipse(b,xpos[i]+15,446,8,8);Txt(g,tags[i],xpos[i]+33,444,12,H("#e1e0d7"),FontStyle.Bold);}
      using(var p=new Pen(Color.FromArgb(33,255,255,255),1))g.DrawLine(p,78,544,1122,544);
      Txt(g,"A LITTLE FRIENDLY COMPETITION",80,566,14,H("#a4d76c"),FontStyle.Bold);
      using(var f=F(15,FontStyle.Regular))using(var b=new SolidBrush(H("#cac9bf")))using(var sf=new StringFormat{Alignment=StringAlignment.Far})g.DrawString("ghost-mate.github.io",f,b,new RectangleF(840,565,280,22),sf);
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
