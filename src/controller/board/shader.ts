// The controller, drawn as signed distance shapes in one fragment shader, so
// it stays sharp at any zoom and the light can fall on every piece. Positions
// match geometry.ts.

export const vertexShader = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

export const uniformNames = [
  'uSize', // the canvas, in device pixels
  'uEye', // the camera's centre
  'uZoom', // board units across the screen's short side
  'uShade', // the shade behind text: direction, offset, amount
  'uLamp', // the light that trails the cursor
  'uGlow', // how strong the light is
  'uFlash', // the whole board lighting up as the intro ends
  'uDials', // each wheel's marker angle and where its ring starts: left, then right
  'uBlades', // extra turn on each wheel's blades
  'uFader', // the crossfader, 0 to 1
  'uLevels', // the two level bars
  'uVolumes', // the two volume sliders
  'uKnobsLeft', // the left channel's knob angles
  'uKnobsRight', // and the right's
] as const

export const fragmentShader = `
precision highp float;

uniform vec2 uSize,uEye,uLamp,uBlades;
uniform vec4 uShade,uDials;
uniform float uZoom,uGlow,uFlash,uFader;
uniform vec2 uLevels,uVolumes;
uniform vec3 uKnobsLeft,uKnobsRight;

const float PI=3.14159265;
const vec3 slate=vec3(.086,.090,.114),violet=vec3(.427,.157,.851),lav=vec3(.72,.61,1.);
const vec3 low=vec3(.105,.110,.140),mid=vec3(.140,.146,.186);
vec3 c;
vec2 p,L;
float P,spot,h;

float n(vec2 v) {
  return fract(sin(dot(v,vec2(12.98,78.23)))*43758.5);
}

float box(vec2 v,vec2 b,float r) {
  vec2 q=abs(v)-b+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}

/* how close the light is to a whole piece, so the piece it touches lights up as one */
void near(float d) {
  h=max(exp(-max(d,0.)/uZoom*15.)*uGlow,uFlash*.8);
}

/* a raised piece with a soft edge b wide */
void put(float d,vec3 base,float b) {
  float body=smoothstep(P,-P,d),heat=clamp(h*(.22+.8*spot)+spot*.3,0.,1.);
  c*=1.-.5*exp(-max(d,0.)*75.)*(1.-body);
  vec3 f=mix(base,violet,heat*.85);
  f=mix(f,lav,smoothstep(.75,1.2,h*.5+spot*.7)*.4);
  c=mix(c,f,body);
  c+=mix(vec3(.15,.16,.21),lav,clamp(spot*1.1+h*.5,0.,1.))*smoothstep(-b,0.,d)*body*(.2+.5*max(spot,h*.7));
}

/* a light */
void led(float d,vec3 col) {
  float body=smoothstep(P,-P,d);
  c+=col*.32*exp(-max(d,0.)*85.)*(1.-body);
  c=mix(c,col,body);
}

/* everything but the wheels: a flat shape with one clean outline */
void plate(float d,vec3 base) {
  float heat=clamp(h*(.3+.7*spot)+spot*.12,0.,1.);
  c=mix(c,mix(base,violet,heat*.9),smoothstep(P,-P,d));
  c=mix(c,mix(vec3(.27,.285,.36),lav,clamp(heat*1.3+spot*.5,0.,1.)),smoothstep(P*1.9,P*.5,abs(d))*.9);
}

void disc(vec2 o,float r) {
  float d=length(p-o)-r;
  near(length(L-o)-r);
  plate(d,low);
}

void block(vec2 o,vec2 b,float r,vec3 base) {
  near(box(L-o,b,r));
  plate(box(p-o,b,r),base);
}

void rule(vec2 o,vec2 b) {
  c=mix(c,mix(vec3(.27,.285,.36),lav,spot),smoothstep(P,-P,box(p-o,b,min(b.x,b.y))));
}

void deck(float s) {
  vec2 o=vec2(s*.65,.1),v=p-o;
  float r=length(v),t=atan(v.y,v.x),j=s<0.?uDials.x:uDials.z,j0=s<0.?uDials.y:uDials.w,w0=j+(s<0.?uBlades.x:uBlades.y);
  if(r<.29) {
    near(length(L-o)-.25);
    h*=.45;
    plate(r-.25,low);
    /* the ring fills from the first item to the dot */
    float ring=abs(r-.196),sg=sign(j0-j+1e-5),far=(t-j0)*-sg;
    far-=2.*PI*floor(far/(2.*PI));
    c=mix(c,mix(vec3(.27,.285,.36),lav,spot*.6),smoothstep(P,-P,ring-.0012));
    float arc=far<abs(j-j0)?ring:min(length(v-.196*vec2(cos(j0),sin(j0))),length(v-.196*vec2(cos(j),sin(j))));
    led(arc-.0024,mix(violet,lav,.45));
    /* two blades from the Nudge mark show the turn */
    float a=t-w0,id=floor(a/PI+.5),q=a-id*PI;
    vec2 b=vec2((abs(q)-PI*.5+.2)*r,abs(r-.082)-.021);
    plate(length(max(b,0.))+min(max(b.x,b.y),0.)-.004,mid);
    float d=length(v-.196*vec2(cos(j),sin(j)))-.0095;
    c+=lav*.2*exp(-max(d,0.)*80.);
    c=mix(c,vec3(.86,.80,1.),smoothstep(P,-P,d));
  }
  vec2 lv=vec2(s*.65,0.);
  v=p-lv;
  if(v.y<-.16) {
    if(abs(v.x)<.2) {
      vec2 g=lv+vec2((clamp(floor(v.x/.086)+.5,-1.5,1.5))*.086,-.335-clamp(floor((-.335-v.y)/.086+.5),0.,1.)*.086);
      block(g,vec2(.035),.007,low);
    } else if(v.x<0.)disc(lv+vec2(-.255,v.y>-.378?-.335:-.421),.035);
    else {
      rule(lv+vec2(.255,-.378),vec2(.0012,.078));
      block(lv+vec2(.255,s<0.?-.36:-.40),vec2(.026,.012),.005,mid);
    }
  }
}

void mixer() {
  float s=p.x<0.?-1.:1.;
  c=mix(c,vec3(.20,.21,.27),smoothstep(P*1.4,0.,abs(abs(p.x)-.325))*.8*(1.-uShade.w));
  if(p.y>.0) {
    float row=clamp(floor((.33-p.y)/.125+.5),0.,2.);
    vec3 k=s<0.?uKnobsLeft:uKnobsRight;
    float a=row<.5?k.x:row<1.5?k.y:k.z;
    vec2 g=vec2(s*.1,.33-row*.125);
    disc(g,.043);
    float d=length(p-g-.0285*vec2(sin(a),cos(a)))-.0052;
    c+=lav*.16*exp(-max(d,0.)*120.);
    c=mix(c,vec3(.86,.80,1.),smoothstep(P,-P,d));
  }
  /* level: two plain bars */
  if(abs(p.x)<.055)for(int i=0;i<2;i++) {
    float x=i==0?-.012:.012,t=.33*(i==0?uLevels.x:uLevels.y);
    rule(vec2(x,.205),vec2(.0032,.165));
    if(t>.002)led(box(p-vec2(x,.04+t*.5),vec2(.0032,t*.5),.003),mix(violet,lav,.35));
  }
  if(p.y<-.02&&p.y>-.42) {
    rule(vec2(s*.1,-.185),vec2(.0012,.092));
    block(vec2(s*.1,mix(-.262,-.108,s<0.?uVolumes.x:uVolumes.y)),vec2(.028,.013),.005,mid);
  }
}

/* the bottom slider: drawn over the shading, because it runs the case studies */
void crossfade() {
  if(p.y<-.4) {
    float f=uFader*.23-.115;
    rule(vec2(0.,-.485),vec2(.135,.0012));
    led(box(p-vec2((f-.135)*.5,-.485),vec2((f+.135)*.5,.0016),.0015),mix(violet,lav,.4));
    block(vec2(f,-.485),vec2(.018,.034),.006,mid);
    rule(vec2(f,-.485),vec2(.0012,.02));
  }
}

void main() {
  vec2 q=(gl_FragCoord.xy-.5*uSize)/min(uSize.x,uSize.y),o=q-uLamp;
  p=uEye+q*uZoom;
  L=uEye+uLamp*uZoom;
  P=.8*uZoom/min(uSize.x,uSize.y);
  h=0.;
  float dd=dot(o,o),wideL=exp(-dd*1.9)*uGlow;
  spot=max(exp(-dd*11.)*uGlow,uFlash*.7);
  c=vec3(.052,.054,.070)+violet*wideL*.10;
  float edge=box(p,vec2(1.,.56),.03);
  if(edge<.12) {
    near(1e3);
    h=0.;
    put(edge,slate,.006);
    if(edge<0.)c+=violet*wideL*.10;
  }
  if(edge<0.) {
    if(abs(p.x)>.33)deck(p.x<0.?-1.:1.);
    else mixer();
  }
  vec2 uv=(gl_FragCoord.xy-.5*uSize)/(.5*uSize);
  c=mix(c,slate*.92+violet*(spot*.13+wideL*.09),uShade.w*smoothstep(-.14,.12,dot(uv,uShade.xy)-uShade.z));
  if(edge<0.&&abs(p.x)<.3)crossfade();
  c+=(n(gl_FragCoord.xy)-.5)/150.;
  gl_FragColor=vec4(c,1.);
}
`
