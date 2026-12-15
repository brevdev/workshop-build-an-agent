import{B as zr,C as mn,N as mh,R as b0,a as Gn,D as Bi,T as Yr,S as Tn,b as en,f as Ta,c as Gt,d as xc,e as Rt,F as Mc,g as mt,h as gh,P as E0,G as xo,i as pi,O as el,j as tl,k as Mo,l as $r,m as nl,o as T0,K as il,A as pr,n as Rn,s as Zd,p as _h,q as Yi,r as A0,t as R0,u as C0,v as P0,w as L0,Q as I0,W as D0}from"./index-CMSWHHzd.js";const wu="187",N0=0,vh=1,U0=2,xa=1,O0=2,Ks=3,fs=0,hn=1,_n=2,cs=0,Gr=1,Xn=2,xh=3,Mh=4,F0=5,$s=100,k0=101,B0=102,z0=103,G0=104,H0=200,V0=201,W0=202,X0=203,Jd=204,Qd=205,q0=206,Y0=207,$0=208,K0=209,Z0=210,J0=211,Q0=212,j0=213,em=214,Sc=0,yc=1,wc=2,Kr=3,bc=4,Ec=5,Tc=6,Ac=7,bu=0,tm=1,nm=2,vi=0,Eu=1,Tu=2,Au=3,Ga=4,Ru=5,Cu=6,Pu=7,jd=300,er=301,Zr=302,sl=303,rl=304,tr=1e3,ti=1001,Rc=1002,tn=1003,im=1004,So=1005,vn=1006,ol=1007,Fi=1008,An=1009,ep=1010,tp=1011,Jr=1012,Lu=1013,si=1014,Hn=1015,fn=1016,Iu=1017,Du=1018,nr=1020,np=35902,ip=35899,sp=1021,rp=1022,ni=1023,zi=1026,ki=1027,Nu=1028,Uu=1029,ds=1030,Ou=1031,Fu=1033,Ma=33776,Sa=33777,ya=33778,wa=33779,Cc=35840,Pc=35841,Lc=35842,Ic=35843,Dc=36196,Nc=37492,Uc=37496,Oc=37488,Fc=37489,Aa=37490,kc=37491,Bc=37808,zc=37809,Gc=37810,Hc=37811,Vc=37812,Wc=37813,Xc=37814,qc=37815,Yc=37816,$c=37817,Kc=37818,Zc=37819,Jc=37820,Qc=37821,jc=36492,eu=36494,tu=36495,nu=36283,iu=36284,Ra=36285,su=36286,sm=3200,Ca=0,rm=1,Oi="",gn="srgb",Pa="srgb-linear",La="linear",xt="srgb",al=7680,om=519,am=512,lm=513,cm=514,op=515,um=516,hm=517,ap=518,lp=519,cp=35044,Sh="300 es",Vn=2e3,Qr=2001;function fm(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function Ia(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function dm(){const i=Ia("canvas");return i.style.display="block",i}const yh={};function Da(...i){const e="THREE."+i.shift();console.log(e,...i)}function up(i){const e=i[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=i[1];t&&t.isStackTrace?i[0]+=" "+t.getLocation():i[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return i}function tt(...i){i=up(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...i)}}function gt(...i){i=up(i);const e="THREE."+i.shift();{const t=i[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...i)}}function Js(...i){const e=i.join(" ");e in yh||(yh[e]=!0,tt(...i))}function pm(i,e,t){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(e,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}const mm={[Sc]:Sc,[wc]:Tc,[bc]:bc,[Kr]:Ec,[yc]:yc,[Tc]:wc,[Ac]:Ac,[Ec]:Kr};class _s{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const s=n[e];if(s!==void 0){const r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}}const rn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],ll=Math.PI/180,Na=180/Math.PI;function Gi(){const i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(rn[i&255]+rn[i>>8&255]+rn[i>>16&255]+rn[i>>24&255]+"-"+rn[e&255]+rn[e>>8&255]+"-"+rn[e>>16&15|64]+rn[e>>24&255]+"-"+rn[t&63|128]+rn[t>>8&255]+"-"+rn[t>>16&255]+rn[t>>24&255]+rn[n&255]+rn[n>>8&255]+rn[n>>16&255]+rn[n>>24&255]).toLowerCase()}function ht(i,e,t){return Math.max(e,Math.min(t,i))}function gm(i,e){return(i%e+e)%e}function cl(i,e,t){return(1-t)*i+t*e}function _m(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function Ha(i){switch(i.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function hp(i,e){if(e.constructor===Float32Array)return i;const t=Ha(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(i/t,-1)}function fp(i,e){if(e.constructor===Float32Array)return i;const t=Ha(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(i*t)}const eh=class eh{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(ht(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};eh.prototype.isVector2=!0;let me=eh;class Si{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,a){let l=n[s+0],c=n[s+1],u=n[s+2],f=n[s+3],d=r[o+0],h=r[o+1],g=r[o+2],v=r[o+3];if(f!==v||l!==d||c!==h||u!==g){let p=l*d+c*h+u*g+f*v;p<0&&(d=-d,h=-h,g=-g,v=-v,p=-p);let m=1-a;if(p<.9995){const x=Math.acos(p),M=Math.sin(x);m=Math.sin(m*x)/M,a=Math.sin(a*x)/M,l=l*m+d*a,c=c*m+h*a,u=u*m+g*a,f=f*m+v*a}else{l=l*m+d*a,c=c*m+h*a,u=u*m+g*a,f=f*m+v*a;const x=1/Math.sqrt(l*l+c*c+u*u+f*f);l*=x,c*=x,u*=x,f*=x}}e[t]=l,e[t+1]=c,e[t+2]=u,e[t+3]=f}static multiplyQuaternionsFlat(e,t,n,s,r,o){const a=n[s],l=n[s+1],c=n[s+2],u=n[s+3],f=r[o],d=r[o+1],h=r[o+2],g=r[o+3];return e[t]=a*g+u*f+l*h-c*d,e[t+1]=l*g+u*d+c*f-a*h,e[t+2]=c*g+u*h+a*d-l*f,e[t+3]=u*g-a*f-l*d-c*h,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),u=a(s/2),f=a(r/2),d=l(n/2),h=l(s/2),g=l(r/2);switch(o){case"XYZ":this._x=d*u*f+c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f-d*h*g;break;case"YXZ":this._x=d*u*f+c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f+d*h*g;break;case"ZXY":this._x=d*u*f-c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f-d*h*g;break;case"ZYX":this._x=d*u*f-c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f+d*h*g;break;case"YZX":this._x=d*u*f+c*h*g,this._y=c*h*f+d*u*g,this._z=c*u*g-d*h*f,this._w=c*u*f-d*h*g;break;case"XZY":this._x=d*u*f-c*h*g,this._y=c*h*f-d*u*g,this._z=c*u*g+d*h*f,this._w=c*u*f+d*h*g;break;default:tt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],u=t[6],f=t[10],d=n+a+f;if(d>0){const h=.5/Math.sqrt(d+1);this._w=.25/h,this._x=(u-l)*h,this._y=(r-c)*h,this._z=(o-s)*h}else if(n>a&&n>f){const h=2*Math.sqrt(1+n-a-f);this._w=(u-l)/h,this._x=.25*h,this._y=(s+o)/h,this._z=(r+c)/h}else if(a>f){const h=2*Math.sqrt(1+a-n-f);this._w=(r-c)/h,this._x=(s+o)/h,this._y=.25*h,this._z=(l+u)/h}else{const h=2*Math.sqrt(1+f-n-a);this._w=(o-s)/h,this._x=(r+c)/h,this._y=(l+u)/h,this._z=.25*h}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ht(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,u=t._w;return this._x=n*u+o*a+s*c-r*l,this._y=s*u+o*l+r*a-n*c,this._z=r*u+o*c+n*l-s*a,this._w=o*u-n*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,s=-s,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){const c=Math.acos(a),u=Math.sin(c);l=Math.sin(l*c)/u,t=Math.sin(t*c)/u,this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+s*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}const th=class th{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(wh.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(wh.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){const t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*n),u=2*(a*t-r*s),f=2*(r*n-o*t);return this.x=t+l*c+o*f-a*u,this.y=n+l*u+a*c-r*f,this.z=s+l*f+r*u-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this.z=ht(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this.z=ht(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-n*l,this.z=n*a-s*o,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ul.copy(this).projectOnVector(e),this.sub(ul)}reflect(e){return this.sub(ul.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(ht(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};th.prototype.isVector3=!0;let D=th;const ul=new D,wh=new Si,nh=class nh{constructor(e,t,n,s,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c)}set(e,t,n,s,r,o,a,l,c){const u=this.elements;return u[0]=e,u[1]=s,u[2]=a,u[3]=t,u[4]=r,u[5]=l,u[6]=n,u[7]=o,u[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],u=n[4],f=n[7],d=n[2],h=n[5],g=n[8],v=s[0],p=s[3],m=s[6],x=s[1],M=s[4],_=s[7],w=s[2],b=s[5],S=s[8];return r[0]=o*v+a*x+l*w,r[3]=o*p+a*M+l*b,r[6]=o*m+a*_+l*S,r[1]=c*v+u*x+f*w,r[4]=c*p+u*M+f*b,r[7]=c*m+u*_+f*S,r[2]=d*v+h*x+g*w,r[5]=d*p+h*M+g*b,r[8]=d*m+h*_+g*S,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8];return t*o*u-t*a*c-n*r*u+n*a*l+s*r*c-s*o*l}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8],f=u*o-a*c,d=a*l-u*r,h=c*r-o*l,g=t*f+n*d+s*h;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const v=1/g;return e[0]=f*v,e[1]=(s*c-u*n)*v,e[2]=(a*n-s*o)*v,e[3]=d*v,e[4]=(u*t-s*l)*v,e[5]=(s*r-a*t)*v,e[6]=h*v,e[7]=(n*l-c*t)*v,e[8]=(o*t-n*r)*v,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return Js("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(hl.makeScale(e,t)),this}rotate(e){return Js("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(hl.makeRotation(-e)),this}translate(e,t){return Js("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(hl.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};nh.prototype.isMatrix3=!0;let nt=nh;const hl=new nt,bh=new nt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Eh=new nt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function vm(){const i={enabled:!0,workingColorSpace:Pa,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===xt&&(s.r=xi(s.r),s.g=xi(s.g),s.b=xi(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===xt&&(s.r=Qs(s.r),s.g=Qs(s.g),s.b=Qs(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Oi?La:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[Pa]:{primaries:e,whitePoint:n,transfer:La,toXYZ:bh,fromXYZ:Eh,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:gn},outputColorSpaceConfig:{drawingBufferColorSpace:gn}},[gn]:{primaries:e,whitePoint:n,transfer:xt,toXYZ:bh,fromXYZ:Eh,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:gn}}}),i}const ft=vm();function xi(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Qs(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}let Ss;class xm{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ss===void 0&&(Ss=Ia("canvas")),Ss.width=e.width,Ss.height=e.height;const s=Ss.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Ss}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=Ia("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=xi(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(xi(t[n]/255)*255):t[n]=xi(t[n]);return{data:t,width:e.width,height:e.height}}else return tt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Mm=0;class ku{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Mm++}),this.uuid=Gi(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(fl(s[o].image)):r.push(fl(s[o]))}else r=fl(s);n.url=r}return t||(e.images[this.uuid]=n),n}}function fl(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?xm.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(tt("Texture: Unable to serialize Texture."),{})}let Sm=0;const dl=new D;class an extends _s{constructor(e=an.DEFAULT_IMAGE,t=an.DEFAULT_MAPPING,n=ti,s=ti,r=vn,o=Fi,a=ni,l=An,c=an.DEFAULT_ANISOTROPY,u=Oi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Sm++}),this.uuid=Gi(),this.name="",this.source=new ku(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new me(0,0),this.repeat=new me(1,1),this.center=new me(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new nt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(dl).x}get height(){return this.source.getSize(dl).y}get depth(){return this.source.getSize(dl).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){tt(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){tt(`Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==jd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case tr:e.x=e.x-Math.floor(e.x);break;case ti:e.x=e.x<0?0:1;break;case Rc:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case tr:e.y=e.y-Math.floor(e.y);break;case ti:e.y=e.y<0?0:1;break;case Rc:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}an.DEFAULT_IMAGE=null;an.DEFAULT_MAPPING=jd;an.DEFAULT_ANISOTROPY=1;const ih=class ih{constructor(e=0,t=0,n=0,s=1){this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r;const l=e.elements,c=l[0],u=l[4],f=l[8],d=l[1],h=l[5],g=l[9],v=l[2],p=l[6],m=l[10];if(Math.abs(u-d)<.01&&Math.abs(f-v)<.01&&Math.abs(g-p)<.01){if(Math.abs(u+d)<.1&&Math.abs(f+v)<.1&&Math.abs(g+p)<.1&&Math.abs(c+h+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const M=(c+1)/2,_=(h+1)/2,w=(m+1)/2,b=(u+d)/4,S=(f+v)/4,y=(g+p)/4;return M>_&&M>w?M<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(M),s=b/n,r=S/n):_>w?_<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(_),n=b/s,r=y/s):w<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(w),n=S/r,s=y/r),this.set(n,s,r,t),this}let x=Math.sqrt((p-g)*(p-g)+(f-v)*(f-v)+(d-u)*(d-u));return Math.abs(x)<.001&&(x=1),this.x=(p-g)/x,this.y=(f-v)/x,this.z=(d-u)/x,this.w=Math.acos((c+h+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this.z=ht(this.z,e.z,t.z),this.w=ht(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this.z=ht(this.z,e,t),this.w=ht(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(ht(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};ih.prototype.isVector4=!0;let Lt=ih;class ym extends _s{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:vn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Lt(0,0,e,t),this.scissorTest=!1,this.viewport=new Lt(0,0,e,t),this.textures=[];const s=n.count;for(let r=0;r<s;r++)this.textures[r]=new an({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){const t={minFilter:vn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=n,this.textures[s].isData3DTexture!==!0&&(this.textures[s].isArrayTexture=this.textures[s].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const s=Object.assign({},e.textures[t].image);this.textures[t].source=new ku(s)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){const t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class dn extends ym{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class dp extends an{constructor(e=null,t=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=tn,this.minFilter=tn,this.wrapR=ti,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class wm extends an{constructor(e=null,t=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:s},this.magFilter=tn,this.minFilter=tn,this.wrapR=ti,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}}const za=class za{constructor(e,t,n,s,r,o,a,l,c,u,f,d,h,g,v,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,a,l,c,u,f,d,h,g,v,p)}set(e,t,n,s,r,o,a,l,c,u,f,d,h,g,v,p){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=s,m[1]=r,m[5]=o,m[9]=a,m[13]=l,m[2]=c,m[6]=u,m[10]=f,m[14]=d,m[3]=h,m[7]=g,m[11]=v,m[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new za().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();const t=this.elements,n=e.elements,s=1/ys.setFromMatrixColumn(e,0).length(),r=1/ys.setFromMatrixColumn(e,1).length(),o=1/ys.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(s),c=Math.sin(s),u=Math.cos(r),f=Math.sin(r);if(e.order==="XYZ"){const d=o*u,h=o*f,g=a*u,v=a*f;t[0]=l*u,t[4]=-l*f,t[8]=c,t[1]=h+g*c,t[5]=d-v*c,t[9]=-a*l,t[2]=v-d*c,t[6]=g+h*c,t[10]=o*l}else if(e.order==="YXZ"){const d=l*u,h=l*f,g=c*u,v=c*f;t[0]=d+v*a,t[4]=g*a-h,t[8]=o*c,t[1]=o*f,t[5]=o*u,t[9]=-a,t[2]=h*a-g,t[6]=v+d*a,t[10]=o*l}else if(e.order==="ZXY"){const d=l*u,h=l*f,g=c*u,v=c*f;t[0]=d-v*a,t[4]=-o*f,t[8]=g+h*a,t[1]=h+g*a,t[5]=o*u,t[9]=v-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){const d=o*u,h=o*f,g=a*u,v=a*f;t[0]=l*u,t[4]=g*c-h,t[8]=d*c+v,t[1]=l*f,t[5]=v*c+d,t[9]=h*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){const d=o*l,h=o*c,g=a*l,v=a*c;t[0]=l*u,t[4]=v-d*f,t[8]=g*f+h,t[1]=f,t[5]=o*u,t[9]=-a*u,t[2]=-c*u,t[6]=h*f+g,t[10]=d-v*f}else if(e.order==="XZY"){const d=o*l,h=o*c,g=a*l,v=a*c;t[0]=l*u,t[4]=-f,t[8]=c*u,t[1]=d*f+v,t[5]=o*u,t[9]=h*f-g,t[2]=g*f-h,t[6]=a*u,t[10]=v*f+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(bm,e,Em)}lookAt(e,t,n){const s=this.elements;return Mn.subVectors(e,t),Mn.lengthSq()===0&&(Mn.z=1),Mn.normalize(),Ei.crossVectors(n,Mn),Ei.lengthSq()===0&&(Math.abs(n.z)===1?Mn.x+=1e-4:Mn.z+=1e-4,Mn.normalize(),Ei.crossVectors(n,Mn)),Ei.normalize(),yo.crossVectors(Mn,Ei),s[0]=Ei.x,s[4]=yo.x,s[8]=Mn.x,s[1]=Ei.y,s[5]=yo.y,s[9]=Mn.y,s[2]=Ei.z,s[6]=yo.z,s[10]=Mn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,s=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],u=n[1],f=n[5],d=n[9],h=n[13],g=n[2],v=n[6],p=n[10],m=n[14],x=n[3],M=n[7],_=n[11],w=n[15],b=s[0],S=s[4],y=s[8],L=s[12],T=s[1],I=s[5],k=s[9],P=s[13],A=s[2],O=s[6],z=s[10],H=s[14],ne=s[3],q=s[7],j=s[11],ie=s[15];return r[0]=o*b+a*T+l*A+c*ne,r[4]=o*S+a*I+l*O+c*q,r[8]=o*y+a*k+l*z+c*j,r[12]=o*L+a*P+l*H+c*ie,r[1]=u*b+f*T+d*A+h*ne,r[5]=u*S+f*I+d*O+h*q,r[9]=u*y+f*k+d*z+h*j,r[13]=u*L+f*P+d*H+h*ie,r[2]=g*b+v*T+p*A+m*ne,r[6]=g*S+v*I+p*O+m*q,r[10]=g*y+v*k+p*z+m*j,r[14]=g*L+v*P+p*H+m*ie,r[3]=x*b+M*T+_*A+w*ne,r[7]=x*S+M*I+_*O+w*q,r[11]=x*y+M*k+_*z+w*j,r[15]=x*L+M*P+_*H+w*ie,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],u=e[2],f=e[6],d=e[10],h=e[14],g=e[3],v=e[7],p=e[11],m=e[15],x=l*h-c*d,M=a*h-c*f,_=a*d-l*f,w=o*h-c*u,b=o*d-l*u,S=o*f-a*u;return t*(v*x-p*M+m*_)-n*(g*x-p*w+m*b)+s*(g*M-v*w+m*S)-r*(g*_-v*b+p*S)}determinantAffine(){const e=this.elements,t=e[0],n=e[4],s=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],u=e[10];return t*(o*u-a*c)-n*(r*u-a*l)+s*(r*c-o*l)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8],f=e[9],d=e[10],h=e[11],g=e[12],v=e[13],p=e[14],m=e[15],x=t*a-n*o,M=t*l-s*o,_=t*c-r*o,w=n*l-s*a,b=n*c-r*a,S=s*c-r*l,y=u*v-f*g,L=u*p-d*g,T=u*m-h*g,I=f*p-d*v,k=f*m-h*v,P=d*m-h*p,A=x*P-M*k+_*I+w*T-b*L+S*y;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const O=1/A;return e[0]=(a*P-l*k+c*I)*O,e[1]=(s*k-n*P-r*I)*O,e[2]=(v*S-p*b+m*w)*O,e[3]=(d*b-f*S-h*w)*O,e[4]=(l*T-o*P-c*L)*O,e[5]=(t*P-s*T+r*L)*O,e[6]=(p*_-g*S-m*M)*O,e[7]=(u*S-d*_+h*M)*O,e[8]=(o*k-a*T+c*y)*O,e[9]=(n*T-t*k-r*y)*O,e[10]=(g*b-v*_+m*x)*O,e[11]=(f*_-u*b-h*x)*O,e[12]=(a*L-o*I-l*y)*O,e[13]=(t*I-n*L+s*y)*O,e[14]=(v*M-g*w-p*x)*O,e[15]=(u*w-f*M+d*x)*O,this}scale(e){const t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,u=r*a;return this.set(c*o+n,c*a-s*l,c*l+s*a,0,c*a+s*l,u*a+n,u*l-s*o,0,c*l-s*a,u*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){const s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,u=o+o,f=a+a,d=r*c,h=r*u,g=r*f,v=o*u,p=o*f,m=a*f,x=l*c,M=l*u,_=l*f,w=n.x,b=n.y,S=n.z;return s[0]=(1-(v+m))*w,s[1]=(h+_)*w,s[2]=(g-M)*w,s[3]=0,s[4]=(h-_)*b,s[5]=(1-(d+m))*b,s[6]=(p+x)*b,s[7]=0,s[8]=(g+M)*S,s[9]=(p-x)*S,s[10]=(1-(d+v))*S,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){const s=this.elements;e.x=s[12],e.y=s[13],e.z=s[14];const r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=ys.set(s[0],s[1],s[2]).length();const a=ys.set(s[4],s[5],s[6]).length(),l=ys.set(s[8],s[9],s[10]).length();r<0&&(o=-o),Fn.copy(this);const c=1/o,u=1/a,f=1/l;return Fn.elements[0]*=c,Fn.elements[1]*=c,Fn.elements[2]*=c,Fn.elements[4]*=u,Fn.elements[5]*=u,Fn.elements[6]*=u,Fn.elements[8]*=f,Fn.elements[9]*=f,Fn.elements[10]*=f,t.setFromRotationMatrix(Fn),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,s,r,o,a=Vn,l=!1){const c=this.elements,u=2*r/(t-e),f=2*r/(n-s),d=(t+e)/(t-e),h=(n+s)/(n-s);let g,v;if(l)g=r/(o-r),v=o*r/(o-r);else if(a===Vn)g=-(o+r)/(o-r),v=-2*o*r/(o-r);else if(a===Qr)g=-o/(o-r),v=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=f,c[9]=h,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,s,r,o,a=Vn,l=!1){const c=this.elements,u=2/(t-e),f=2/(n-s),d=-(t+e)/(t-e),h=-(n+s)/(n-s);let g,v;if(l)g=1/(o-r),v=o/(o-r);else if(a===Vn)g=-2/(o-r),v=-(o+r)/(o-r);else if(a===Qr)g=-1/(o-r),v=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=f,c[9]=0,c[13]=h,c[2]=0,c[6]=0,c[10]=g,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};za.prototype.isMatrix4=!0;let Mt=za;const ys=new D,Fn=new Mt,bm=new D(0,0,0),Em=new D(1,1,1),Ei=new D,yo=new D,Mn=new D,Th=new Mt,Ah=new Si;class Mi{constructor(e=0,t=0,n=0,s=Mi.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],u=s[9],f=s[2],d=s[6],h=s[10];switch(t){case"XYZ":this._y=Math.asin(ht(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,h),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ht(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,h),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(ht(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,h),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-ht(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,h),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(ht(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,c),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(a,h));break;case"XZY":this._z=Math.asin(-ht(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,h),this._y=0);break;default:tt("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Th.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Th,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Ah.setFromEuler(this),this.setFromQuaternion(Ah,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Mi.DEFAULT_ORDER="XYZ";class Bu{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Tm=0;const Rh=new D,ws=new Si,li=new Mt,wo=new D,mr=new D,Am=new D,Rm=new Si,Ch=new D(1,0,0),Ph=new D(0,1,0),Lh=new D(0,0,1),Ih={type:"added"},Cm={type:"removed"},bs={type:"childadded",child:null},pl={type:"childremoved",child:null};class Ot extends _s{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Tm++}),this.uuid=Gi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ot.DEFAULT_UP.clone();const e=new D,t=new Mi,n=new Si,s=new D(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new Mt},normalMatrix:{value:new nt}}),this.matrix=new Mt,this.matrixWorld=new Mt,this.matrixAutoUpdate=Ot.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ot.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Bu,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ws.setFromAxisAngle(e,t),this.quaternion.multiply(ws),this}rotateOnWorldAxis(e,t){return ws.setFromAxisAngle(e,t),this.quaternion.premultiply(ws),this}rotateX(e){return this.rotateOnAxis(Ch,e)}rotateY(e){return this.rotateOnAxis(Ph,e)}rotateZ(e){return this.rotateOnAxis(Lh,e)}translateOnAxis(e,t){return Rh.copy(e).applyQuaternion(this.quaternion),this.position.add(Rh.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ch,e)}translateY(e){return this.translateOnAxis(Ph,e)}translateZ(e){return this.translateOnAxis(Lh,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(li.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?wo.copy(e):wo.set(e,t,n);const s=this.parent;this.updateWorldMatrix(!0,!1),mr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?li.lookAt(mr,wo,this.up):li.lookAt(wo,mr,this.up),this.quaternion.setFromRotationMatrix(li),s&&(li.extractRotation(s.matrixWorld),ws.setFromRotationMatrix(li),this.quaternion.premultiply(ws.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(gt("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ih),bs.child=e,this.dispatchEvent(bs),bs.child=null):gt("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Cm),pl.child=e,this.dispatchEvent(pl),pl.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),li.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),li.multiply(e.parent.matrixWorld)),e.applyMatrix4(li),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ih),bs.child=e,this.dispatchEvent(bs),bs.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){const o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(mr,e,Am),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(mr,Rm,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,s=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*s,r[13]+=n-r[1]*t-r[5]*n-r[9]*s,r[14]+=s-r[2]*t-r[6]*n-r[10]*s}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){const s=this.parent;if(e===!0&&s!==null&&s.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){const r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,s.name=this.name,s.castShadow=this.castShadow,s.receiveShadow=this.receiveShadow,s.visible=this.visible,s.frustumCulled=this.frustumCulled,s.renderOrder=this.renderOrder,s.static=this.static,s.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.pivot!==null&&(s.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(s.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(s.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(a=>({...a})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,u=l.length;c<u;c++){const f=l[c];r(e.shapes,f)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){const a=o(e.geometries),l=o(e.materials),c=o(e.textures),u=o(e.images),f=o(e.shapes),d=o(e.skeletons),h=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),u.length>0&&(n.images=u),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),h.length>0&&(n.animations=h),g.length>0&&(n.nodes=g)}return n.object=s,n;function o(a){const l=[];for(const c in a){const u=a[c];delete u.metadata,l.push(u)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const s=e.children[n];this.add(s.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Ot.DEFAULT_UP=new D(0,1,0);Ot.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ot.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class ge extends Ot{constructor(){super(),this.isGroup=!0,this.type="Group"}}const Pm={type:"move"};class ml{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ge,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ge,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new D,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new D),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ge,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new D,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new D,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let s=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(const v of e.hand.values()){const p=t.getJointPose(v,n),m=this._getHandJoint(c,v);p!==null&&(m.matrix.fromArray(p.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=p.radius),m.visible=p!==null}const u=c.joints["index-finger-tip"],f=c.joints["thumb-tip"],d=u.position.distanceTo(f.position),h=.02,g=.005;c.inputState.pinching&&d>h+g?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=h-g&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));a!==null&&(s=t.getPose(e.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Pm)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new ge;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const pp={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ti={h:0,s:0,l:0},bo={h:0,s:0,l:0};function gl(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}class Xe{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=gn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ft.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=ft.workingColorSpace){return this.r=e,this.g=t,this.b=n,ft.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=ft.workingColorSpace){if(e=gm(e,1),t=ht(t,0,1),n=ht(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=gl(o,r,e+1/3),this.g=gl(o,r,e),this.b=gl(o,r,e-1/3)}return ft.colorSpaceToWorking(this,s),this}setStyle(e,t=gn){function n(r){r!==void 0&&parseFloat(r)<1&&tt("Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:tt("Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);tt("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=gn){const n=pp[e.toLowerCase()];return n!==void 0?this.setHex(n,t):tt("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=xi(e.r),this.g=xi(e.g),this.b=xi(e.b),this}copyLinearToSRGB(e){return this.r=Qs(e.r),this.g=Qs(e.g),this.b=Qs(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=gn){return ft.workingToColorSpace(on.copy(this),e),Math.round(ht(on.r*255,0,255))*65536+Math.round(ht(on.g*255,0,255))*256+Math.round(ht(on.b*255,0,255))}getHexString(e=gn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ft.workingColorSpace){ft.workingToColorSpace(on.copy(this),t);const n=on.r,s=on.g,r=on.b,o=Math.max(n,s,r),a=Math.min(n,s,r);let l,c;const u=(a+o)/2;if(a===o)l=0,c=0;else{const f=o-a;switch(c=u<=.5?f/(o+a):f/(2-o-a),o){case n:l=(s-r)/f+(s<r?6:0);break;case s:l=(r-n)/f+2;break;case r:l=(n-s)/f+4;break}l/=6}return e.h=l,e.s=c,e.l=u,e}getRGB(e,t=ft.workingColorSpace){return ft.workingToColorSpace(on.copy(this),t),e.r=on.r,e.g=on.g,e.b=on.b,e}getStyle(e=gn){ft.workingToColorSpace(on.copy(this),e);const t=on.r,n=on.g,s=on.b;return e!==gn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Ti),this.setHSL(Ti.h+e,Ti.s+t,Ti.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Ti),e.getHSL(bo);const n=cl(Ti.h,bo.h,t),s=cl(Ti.s,bo.s,t),r=cl(Ti.l,bo.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const on=new Xe;Xe.NAMES=pp;class Va{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new Xe(e),this.near=t,this.far=n}clone(){return new Va(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class mp extends Ot{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Mi,this.environmentIntensity=1,this.environmentRotation=new Mi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}}const kn=new D,ci=new D,_l=new D,ui=new D,Es=new D,Ts=new D,Dh=new D,vl=new D,xl=new D,Ml=new D,Sl=new Lt,yl=new Lt,wl=new Lt;class Nn{constructor(e=new D,t=new D,n=new D){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),kn.subVectors(e,t),s.cross(kn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){kn.subVectors(s,t),ci.subVectors(n,t),_l.subVectors(e,t);const o=kn.dot(kn),a=kn.dot(ci),l=kn.dot(_l),c=ci.dot(ci),u=ci.dot(_l),f=o*c-a*a;if(f===0)return r.set(0,0,0),null;const d=1/f,h=(c*l-a*u)*d,g=(o*u-a*l)*d;return r.set(1-h-g,g,h)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,ui)===null?!1:ui.x>=0&&ui.y>=0&&ui.x+ui.y<=1}static getInterpolation(e,t,n,s,r,o,a,l){return this.getBarycoord(e,t,n,s,ui)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ui.x),l.addScaledVector(o,ui.y),l.addScaledVector(a,ui.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return Sl.setScalar(0),yl.setScalar(0),wl.setScalar(0),Sl.fromBufferAttribute(e,t),yl.fromBufferAttribute(e,n),wl.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(Sl,r.x),o.addScaledVector(yl,r.y),o.addScaledVector(wl,r.z),o}static isFrontFacing(e,t,n,s){return kn.subVectors(n,t),ci.subVectors(e,t),kn.cross(ci).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return kn.subVectors(this.c,this.b),ci.subVectors(this.a,this.b),kn.cross(ci).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return Nn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return Nn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return Nn.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return Nn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return Nn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,s=this.b,r=this.c;let o,a;Es.subVectors(s,n),Ts.subVectors(r,n),vl.subVectors(e,n);const l=Es.dot(vl),c=Ts.dot(vl);if(l<=0&&c<=0)return t.copy(n);xl.subVectors(e,s);const u=Es.dot(xl),f=Ts.dot(xl);if(u>=0&&f<=u)return t.copy(s);const d=l*f-u*c;if(d<=0&&l>=0&&u<=0&&l-u>0)return o=l/(l-u),t.copy(n).addScaledVector(Es,o);Ml.subVectors(e,r);const h=Es.dot(Ml),g=Ts.dot(Ml);if(g>=0&&h<=g)return t.copy(r);const v=h*c-l*g;if(v<=0&&c>=0&&g<=0)return a=c/(c-g),t.copy(n).addScaledVector(Ts,a);const p=u*g-h*f;if(p<=0&&f-u>=0&&h-g>=0)return Dh.subVectors(r,s),a=(f-u)/(f-u+(h-g)),t.copy(s).addScaledVector(Dh,a);const m=1/(p+v+d);return o=v*m,a=d*m,t.copy(n).addScaledVector(Es,o).addScaledVector(Ts,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class vs{constructor(e=new D(1/0,1/0,1/0),t=new D(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Bn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Bn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Bn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Bn):Bn.fromBufferAttribute(r,o),Bn.applyMatrix4(e.matrixWorld),this.expandByPoint(Bn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Eo.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Eo.copy(n.boundingBox)),Eo.applyMatrix4(e.matrixWorld),this.union(Eo)}const s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Bn),Bn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(gr),To.subVectors(this.max,gr),As.subVectors(e.a,gr),Rs.subVectors(e.b,gr),Cs.subVectors(e.c,gr),Ai.subVectors(Rs,As),Ri.subVectors(Cs,Rs),$i.subVectors(As,Cs);let t=[0,-Ai.z,Ai.y,0,-Ri.z,Ri.y,0,-$i.z,$i.y,Ai.z,0,-Ai.x,Ri.z,0,-Ri.x,$i.z,0,-$i.x,-Ai.y,Ai.x,0,-Ri.y,Ri.x,0,-$i.y,$i.x,0];return!bl(t,As,Rs,Cs,To)||(t=[1,0,0,0,1,0,0,0,1],!bl(t,As,Rs,Cs,To))?!1:(Ao.crossVectors(Ai,Ri),t=[Ao.x,Ao.y,Ao.z],bl(t,As,Rs,Cs,To))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Bn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Bn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(hi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),hi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),hi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),hi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),hi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),hi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),hi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),hi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(hi),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const hi=[new D,new D,new D,new D,new D,new D,new D,new D],Bn=new D,Eo=new vs,As=new D,Rs=new D,Cs=new D,Ai=new D,Ri=new D,$i=new D,gr=new D,To=new D,Ao=new D,Ki=new D;function bl(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Ki.fromArray(i,r);const a=s.x*Math.abs(Ki.x)+s.y*Math.abs(Ki.y)+s.z*Math.abs(Ki.z),l=e.dot(Ki),c=t.dot(Ki),u=n.dot(Ki);if(Math.max(-Math.max(l,c,u),Math.min(l,c,u))>a)return!1}return!0}const kt=new D,Ro=new me;let Lm=0;class ii extends _s{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Lm++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=cp,this.updateRanges=[],this.gpuType=Hn,this.version=0,this._normalizationScale=e!==void 0?Ha(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Ro.fromBufferAttribute(this,t),Ro.applyMatrix3(e),this.setXY(t,Ro.x,Ro.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)kt.fromBufferAttribute(this,t),kt.applyMatrix3(e),this.setXYZ(t,kt.x,kt.y,kt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)kt.fromBufferAttribute(this,t),kt.applyMatrix4(e),this.setXYZ(t,kt.x,kt.y,kt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)kt.fromBufferAttribute(this,t),kt.applyNormalMatrix(e),this.setXYZ(t,kt.x,kt.y,kt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)kt.fromBufferAttribute(this,t),kt.transformDirection(e),this.setXYZ(t,kt.x,kt.y,kt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):hp(e,this.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):fp(e,this.array)}}class gp extends ii{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class _p extends ii{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class ut extends ii{constructor(e,t,n){super(new Float32Array(e),t,n)}}const Im=new vs,_r=new D,El=new D;class po{constructor(e=new D,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):Im.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;_r.subVectors(e,this.center);const t=_r.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(_r,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(El.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(_r.copy(e.center).add(El)),this.expandByPoint(_r.copy(e.center).sub(El))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let Dm=0;const Ln=new Mt,Tl=new Ot,Ps=new D,Sn=new vs,vr=new vs,Yt=new D;class Ht extends _s{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Dm++}),this.uuid=Gi(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(fm(e)?_p:gp)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new nt().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Ln.makeRotationFromQuaternion(e),this.applyMatrix4(Ln),this}rotateX(e){return Ln.makeRotationX(e),this.applyMatrix4(Ln),this}rotateY(e){return Ln.makeRotationY(e),this.applyMatrix4(Ln),this}rotateZ(e){return Ln.makeRotationZ(e),this.applyMatrix4(Ln),this}translate(e,t,n){return Ln.makeTranslation(e,t,n),this.applyMatrix4(Ln),this}scale(e,t,n){return Ln.makeScale(e,t,n),this.applyMatrix4(Ln),this}lookAt(e){return Tl.lookAt(e),Tl.updateMatrix(),this.applyMatrix4(Tl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ps).negate(),this.translate(Ps.x,Ps.y,Ps.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let s=0,r=e.length;s<r;s++){const o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ut(n,3))}else{const n=Math.min(e.length,t.count);for(let s=0;s<n;s++){const r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&tt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new vs);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){gt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new D(-1/0,-1/0,-1/0),new D(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){const r=t[n];Sn.setFromBufferAttribute(r),this.morphTargetsRelative?(Yt.addVectors(this.boundingBox.min,Sn.min),this.boundingBox.expandByPoint(Yt),Yt.addVectors(this.boundingBox.max,Sn.max),this.boundingBox.expandByPoint(Yt)):(this.boundingBox.expandByPoint(Sn.min),this.boundingBox.expandByPoint(Sn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&gt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new po);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){gt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new D,1/0);return}if(e){const n=this.boundingSphere.center;if(Sn.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){const a=t[r];vr.setFromBufferAttribute(a),this.morphTargetsRelative?(Yt.addVectors(Sn.min,vr.min),Sn.expandByPoint(Yt),Yt.addVectors(Sn.max,vr.max),Sn.expandByPoint(Yt)):(Sn.expandByPoint(vr.min),Sn.expandByPoint(vr.max))}Sn.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)Yt.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(Yt));if(t)for(let r=0,o=t.length;r<o;r++){const a=t[r],l=this.morphTargetsRelative;for(let c=0,u=a.count;c<u;c++)Yt.fromBufferAttribute(a,c),l&&(Ps.fromBufferAttribute(e,c),Yt.add(Ps)),s=Math.max(s,n.distanceToSquared(Yt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&gt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){gt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,s=t.normal,r=t.uv;let o=this.getAttribute("tangent");(o===void 0||o.count!==n.count)&&(o=new ii(new Float32Array(4*n.count),4),this.setAttribute("tangent",o));const a=[],l=[],c=new Uint8Array(n.count);for(let L=0;L<n.count;L++)a[L]=new D,l[L]=new D;const u=new D,f=new D,d=new D,h=new me,g=new me,v=new me,p=new D,m=new D;function x(L,T,I){c[L]=c[T]=c[I]=1,u.fromBufferAttribute(n,L),f.fromBufferAttribute(n,T),d.fromBufferAttribute(n,I),h.fromBufferAttribute(r,L),g.fromBufferAttribute(r,T),v.fromBufferAttribute(r,I),f.sub(u),d.sub(u),g.sub(h),v.sub(h);const k=1/(g.x*v.y-v.x*g.y);isFinite(k)&&(p.copy(f).multiplyScalar(v.y).addScaledVector(d,-g.y).multiplyScalar(k),m.copy(d).multiplyScalar(g.x).addScaledVector(f,-v.x).multiplyScalar(k),a[L].add(p),a[T].add(p),a[I].add(p),l[L].add(m),l[T].add(m),l[I].add(m))}let M=this.groups;M.length===0&&(M=[{start:0,count:e.count}]);for(let L=0,T=M.length;L<T;++L){const I=M[L],k=I.start,P=I.count;for(let A=k,O=k+P;A<O;A+=3)x(e.getX(A+0),e.getX(A+1),e.getX(A+2))}const _=new D,w=new D,b=new D,S=new D;function y(L){b.fromBufferAttribute(s,L),S.copy(b);const T=a[L];_.copy(T),_.sub(b.multiplyScalar(b.dot(T))).normalize(),w.crossVectors(S,T);const k=w.dot(l[L])<0?-1:1;o.setXYZW(L,_.x,_.y,_.z,k)}for(let L=0,T=n.count;L<T;++L)c[L]&&y(L);this._transformed=!0}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new ii(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,h=n.count;d<h;d++)n.setXYZ(d,0,0,0);const s=new D,r=new D,o=new D,a=new D,l=new D,c=new D,u=new D,f=new D;if(e)for(let d=0,h=e.count;d<h;d+=3){const g=e.getX(d+0),v=e.getX(d+1),p=e.getX(d+2);s.fromBufferAttribute(t,g),r.fromBufferAttribute(t,v),o.fromBufferAttribute(t,p),u.subVectors(o,r),f.subVectors(s,r),u.cross(f),a.fromBufferAttribute(n,g),l.fromBufferAttribute(n,v),c.fromBufferAttribute(n,p),a.add(u),l.add(u),c.add(u),n.setXYZ(g,a.x,a.y,a.z),n.setXYZ(v,l.x,l.y,l.z),n.setXYZ(p,c.x,c.y,c.z)}else for(let d=0,h=t.count;d<h;d+=3)s.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),u.subVectors(o,r),f.subVectors(s,r),u.cross(f),n.setXYZ(d+0,u.x,u.y,u.z),n.setXYZ(d+1,u.x,u.y,u.z),n.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Yt.fromBufferAttribute(e,t),Yt.normalize(),e.setXYZ(t,Yt.x,Yt.y,Yt.z)}toNonIndexed(){function e(a,l){const c=a.array,u=a.itemSize,f=a.normalized,d=new c.constructor(l.length*u);let h=0,g=0;for(let v=0,p=l.length;v<p;v++){a.isInterleavedBufferAttribute?h=l[v]*a.data.stride+a.offset:h=l[v]*u;for(let m=0;m<u;m++)d[g++]=c[h++]}return new ii(d,u,f)}if(this.index===null)return tt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new Ht,n=this.index.array,s=this.attributes;for(const a in s){const l=s[a],c=e(l,n);t.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let u=0,f=c.length;u<f;u++){const d=c[u],h=e(d,n);l.push(h)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const l in n){const c=n[l];e.data.attributes[l]=c.toJSON(e.data)}const s={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],u=[];for(let f=0,d=c.length;f<d;f++){const h=c[f];u.push(h.toJSON(e.data))}u.length>0&&(s[l]=u,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const s=e.attributes;for(const c in s){const u=s[c];this.setAttribute(c,u.clone(t))}const r=e.morphAttributes;for(const c in r){const u=[],f=r[c];for(let d=0,h=f.length;d<h;d++)u.push(f[d].clone(t));this.morphAttributes[c]=u}this.morphTargetsRelative=e.morphTargetsRelative;const o=e.groups;for(let c=0,u=o.length;c<u;c++){const f=o[c];this.addGroup(f.start,f.count,f.materialIndex)}const a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Nm{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=cp,this.updateRanges=[],this.version=0,this.uuid=Gi()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let s=0,r=this.stride;s<r;s++)this.array[e+s]=t.array[n+s];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});const t=Nh(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);const n=new this.array.constructor(e.arrayBuffers[t]),s=new this.constructor(n,this.stride);return s.setUsage(this.usage),s}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});const t=Nh(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));const n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}}function Nh(i){return i.buffer._uuid===void 0&&(i.buffer._uuid=Gi()),i.byteOffset===0&&i.byteLength===i.buffer.byteLength?i.buffer._uuid:i.buffer._uuid+":"+i.byteOffset+":"+i.byteLength}const cn=new D;class Ua{constructor(e,t,n,s=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=s,this._normalizationScale=e!==void 0?Ha(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)cn.fromBufferAttribute(this,t),cn.applyMatrix4(e),this.setXYZ(t,cn.x,cn.y,cn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)cn.fromBufferAttribute(this,t),cn.applyNormalMatrix(e),this.setXYZ(t,cn.x,cn.y,cn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)cn.fromBufferAttribute(this,t),cn.transformDirection(e),this.setXYZ(t,cn.x,cn.y,cn.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),s=this._normalize(s),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=s,this.data.array[e+3]=r,this}clone(e){if(e===void 0){Da("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return new ii(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new Ua(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Da("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const s=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[s+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):hp(e,this.data.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):fp(e,this.data.array)}}const Al=new D,Um=new D,Om=new nt;class di{constructor(e=new D(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,s){return this.normal.set(e,t,n),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const s=Al.subVectors(n,t).cross(Um.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){const s=e.delta(Al),r=this.normal.dot(s);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const o=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(o<0||o>1)?null:t.copy(e.start).addScaledVector(s,o)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||Om.getNormalMatrix(e),s=this.coplanarPoint(Al).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}}let Fm=0;class xs extends _s{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Fm++}),this.uuid=Gi(),this.name="",this.type="Material",this.blending=Gr,this.side=fs,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Jd,this.blendDst=Qd,this.blendEquation=$s,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Xe(0,0,0),this.blendAlpha=0,this.depthFunc=Kr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=om,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=al,this.stencilZFail=al,this.stencilZPass=al,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){tt(`Material: parameter '${t}' has value of undefined.`);continue}const s=this[t];if(s===void 0){tt(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector2&&n&&n.isVector2||s&&s.isEuler&&n&&n.isEuler||s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(t){const r=s(e.textures),o=s(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Xe().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new di().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new me().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new me().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const s=t.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}class ri extends xs{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Xe(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}let Ls;const xr=new D,Is=new D,Ds=new D,Ns=new me,Mr=new me,vp=new Mt,Co=new D,Sr=new D,Po=new D,Uh=new me,Rl=new me,Oh=new me;class Hi extends Ot{constructor(e=new ri){if(super(),this.isSprite=!0,this.type="Sprite",Ls===void 0){Ls=new Ht;const t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new Nm(t,5);Ls.setIndex([0,1,2,0,2,3]),Ls.setAttribute("position",new Ua(n,3,0,!1)),Ls.setAttribute("uv",new Ua(n,2,3,!1))}this.geometry=Ls,this.material=e,this.center=new me(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&gt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Is.setFromMatrixScale(this.matrixWorld),vp.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),Ds.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Is.multiplyScalar(-Ds.z);const n=this.material.rotation;let s,r;n!==0&&(r=Math.cos(n),s=Math.sin(n));const o=this.center;Lo(Co.set(-.5,-.5,0),Ds,o,Is,s,r),Lo(Sr.set(.5,-.5,0),Ds,o,Is,s,r),Lo(Po.set(.5,.5,0),Ds,o,Is,s,r),Uh.set(0,0),Rl.set(1,0),Oh.set(1,1);let a=e.ray.intersectTriangle(Co,Sr,Po,!1,xr);if(a===null&&(Lo(Sr.set(-.5,.5,0),Ds,o,Is,s,r),Rl.set(0,1),a=e.ray.intersectTriangle(Co,Po,Sr,!1,xr),a===null))return;const l=e.ray.origin.distanceTo(xr);l<e.near||l>e.far||t.push({distance:l,point:xr.clone(),uv:Nn.getInterpolation(xr,Co,Sr,Po,Uh,Rl,Oh,new me),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){const t=super.toJSON(e);return t.object.center=this.center.toArray(),t}}function Lo(i,e,t,n,s,r){Ns.subVectors(i,t).addScalar(.5).multiply(n),s!==void 0?(Mr.x=r*Ns.x-s*Ns.y,Mr.y=s*Ns.x+r*Ns.y):Mr.copy(Ns),i.copy(e),i.x+=Mr.x,i.y+=Mr.y,i.applyMatrix4(vp)}const fi=new D,Cl=new D,Io=new D,Do=new D;class xp{constructor(e=new D,t=new D(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,fi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=fi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(fi.copy(this.origin).addScaledVector(this.direction,t),fi.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Cl.copy(e).add(t).multiplyScalar(.5),Io.copy(t).sub(e).normalize(),Do.copy(this.origin).sub(Cl);const r=e.distanceTo(t)*.5,o=-this.direction.dot(Io),a=Do.dot(this.direction),l=-Do.dot(Io),c=Do.lengthSq(),u=Math.abs(1-o*o);let f,d,h,g;if(u>0)if(f=o*l-a,d=o*a-l,g=r*u,f>=0)if(d>=-g)if(d<=g){const v=1/u;f*=v,d*=v,h=f*(f+o*d+2*a)+d*(o*f+d+2*l)+c}else d=r,f=Math.max(0,-(o*d+a)),h=-f*f+d*(d+2*l)+c;else d=-r,f=Math.max(0,-(o*d+a)),h=-f*f+d*(d+2*l)+c;else d<=-g?(f=Math.max(0,-(-o*r+a)),d=f>0?-r:Math.min(Math.max(-r,-l),r),h=-f*f+d*(d+2*l)+c):d<=g?(f=0,d=Math.min(Math.max(-r,-l),r),h=d*(d+2*l)+c):(f=Math.max(0,-(o*r+a)),d=f>0?r:Math.min(Math.max(-r,-l),r),h=-f*f+d*(d+2*l)+c);else d=o>0?-r:r,f=Math.max(0,-(o*d+a)),h=-f*f+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,f),s&&s.copy(Cl).addScaledVector(Io,d),h}intersectSphere(e,t){if(e.radius<0)return null;fi.subVectors(e.center,this.origin);const n=fi.dot(this.direction),s=fi.dot(fi)-n*n,r=e.radius*e.radius;if(s>r)return null;const o=Math.sqrt(r-s),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,a,l;const c=1/this.direction.x,u=1/this.direction.y,f=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,s=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,s=(e.min.x-d.x)*c),u>=0?(r=(e.min.y-d.y)*u,o=(e.max.y-d.y)*u):(r=(e.max.y-d.y)*u,o=(e.min.y-d.y)*u),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),f>=0?(a=(e.min.z-d.z)*f,l=(e.max.z-d.z)*f):(a=(e.max.z-d.z)*f,l=(e.min.z-d.z)*f),n>l||a>s)||((a>n||n!==n)&&(n=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,fi)!==null}intersectTriangle(e,t,n,s,r){const o=this.origin,a=this.direction,l=a.x,c=a.y,u=a.z,f=e.x-o.x,d=e.y-o.y,h=e.z-o.z,g=t.x-o.x,v=t.y-o.y,p=t.z-o.z,m=n.x-o.x,x=n.y-o.y,M=n.z-o.z,_=Math.abs(l),w=Math.abs(c),b=Math.abs(u);let S,y,L,T,I,k,P,A,O,z,H,ne;if(_>=w&&_>=b?(L=l,k=f,O=g,ne=m,l>=0?(S=c,y=u,T=d,I=h,P=v,A=p,z=x,H=M):(S=u,y=c,T=h,I=d,P=p,A=v,z=M,H=x)):w>=b?(L=c,k=d,O=v,ne=x,c>=0?(S=u,y=l,T=h,I=f,P=p,A=g,z=M,H=m):(S=l,y=u,T=f,I=h,P=g,A=p,z=m,H=M)):(L=u,k=h,O=p,ne=M,u>=0?(S=l,y=c,T=f,I=d,P=g,A=v,z=m,H=x):(S=c,y=l,T=d,I=f,P=v,A=g,z=x,H=m)),L===0)return null;const q=S/L,j=y/L,ie=1/L,_e=T-q*k,Re=I-j*k,J=P-q*O,Y=A-j*O,se=z-q*ne,C=H-j*ne,F=se*Y-C*J,$=_e*C-Re*se,Ae=J*Re-Y*_e;if(s){if(F<0||$<0||Ae<0)return null}else if((F<0||$<0||Ae<0)&&(F>0||$>0||Ae>0))return null;const ye=F+$+Ae;if(ye===0)return null;const Ve=ie*(F*k+$*O+Ae*ne);return(ye>0?Ve<0:Ve>0)?null:this.at(Ve/ye,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class qn extends xs{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Xe(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Mi,this.combine=bu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Fh=new Mt,Zi=new xp,No=new po,kh=new D,Uo=new D,Oo=new D,Fo=new D,Pl=new D,ko=new D,Bh=new D,Bo=new D;class pe extends Ot{constructor(e=new Ht,t=new qn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const s=t[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){const a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){const n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(s,e);const a=this.morphTargetInfluences;if(r&&a){ko.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const u=a[l],f=r[l];u!==0&&(Pl.fromBufferAttribute(f,e),o?ko.addScaledVector(Pl,u):ko.addScaledVector(Pl.sub(t),u))}t.add(ko)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),No.copy(n.boundingSphere),No.applyMatrix4(r),Zi.copy(e.ray).recast(e.near),!(No.containsPoint(Zi.origin)===!1&&(Zi.intersectSphere(No,kh)===null||Zi.origin.distanceToSquared(kh)>(e.far-e.near)**2))&&(Fh.copy(r).invert(),Zi.copy(e.ray).applyMatrix4(Fh),!(n.boundingBox!==null&&Zi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Zi)))}_computeIntersections(e,t,n){let s;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,u=r.attributes.uv1,f=r.attributes.normal,d=r.groups,h=r.drawRange;if(a!==null)if(Array.isArray(o))for(let g=0,v=d.length;g<v;g++){const p=d[g],m=o[p.materialIndex],x=Math.max(p.start,h.start),M=Math.min(a.count,Math.min(p.start+p.count,h.start+h.count));for(let _=x,w=M;_<w;_+=3){const b=a.getX(_),S=a.getX(_+1),y=a.getX(_+2);s=zo(this,m,e,n,c,u,f,b,S,y),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=p.materialIndex,t.push(s))}}else{const g=Math.max(0,h.start),v=Math.min(a.count,h.start+h.count);for(let p=g,m=v;p<m;p+=3){const x=a.getX(p),M=a.getX(p+1),_=a.getX(p+2);s=zo(this,o,e,n,c,u,f,x,M,_),s&&(s.faceIndex=Math.floor(p/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let g=0,v=d.length;g<v;g++){const p=d[g],m=o[p.materialIndex],x=Math.max(p.start,h.start),M=Math.min(l.count,Math.min(p.start+p.count,h.start+h.count));for(let _=x,w=M;_<w;_+=3){const b=_,S=_+1,y=_+2;s=zo(this,m,e,n,c,u,f,b,S,y),s&&(s.faceIndex=Math.floor(_/3),s.face.materialIndex=p.materialIndex,t.push(s))}}else{const g=Math.max(0,h.start),v=Math.min(l.count,h.start+h.count);for(let p=g,m=v;p<m;p+=3){const x=p,M=p+1,_=p+2;s=zo(this,o,e,n,c,u,f,x,M,_),s&&(s.faceIndex=Math.floor(p/3),t.push(s))}}}}function km(i,e,t,n,s,r,o,a){let l;if(e.side===hn?l=n.intersectTriangle(o,r,s,!0,a):l=n.intersectTriangle(s,r,o,e.side===fs,a),l===null)return null;Bo.copy(a),Bo.applyMatrix4(i.matrixWorld);const c=t.ray.origin.distanceTo(Bo);return c<t.near||c>t.far?null:{distance:c,point:Bo.clone(),object:i}}function zo(i,e,t,n,s,r,o,a,l,c){i.getVertexPosition(a,Uo),i.getVertexPosition(l,Oo),i.getVertexPosition(c,Fo);const u=km(i,e,t,n,Uo,Oo,Fo,Bh);if(u){const f=new D;Nn.getBarycoord(Bh,Uo,Oo,Fo,f),s&&(u.uv=Nn.getInterpolatedAttribute(s,a,l,c,f,new me)),r&&(u.uv1=Nn.getInterpolatedAttribute(r,a,l,c,f,new me)),o&&(u.normal=Nn.getInterpolatedAttribute(o,a,l,c,f,new D),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));const d={a,b:l,c,normal:new D,materialIndex:0};Nn.getNormal(Uo,Oo,Fo,d.normal),u.face=d,u.barycoord=f}return u}class Mp extends an{constructor(e=null,t=1,n=1,s,r,o,a,l,c=tn,u=tn,f,d){super(null,o,a,l,c,u,s,r,f,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class zh extends ii{constructor(e,t,n,s=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Us=new Mt,Gh=new Mt,Go=[],Hh=new vs,Bm=new Mt,yr=new pe,wr=new po;class Sp extends pe{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new zh(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,Bm)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new vs),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Us),Hh.copy(e.boundingBox).applyMatrix4(Us),this.boundingBox.union(Hh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new po),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Us),wr.copy(e.boundingSphere).applyMatrix4(Us),this.boundingSphere.union(wr)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(e,t){const n=this.matrixWorld,s=this.count;if(yr.geometry=this.geometry,yr.material=this.material,yr.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),wr.copy(this.boundingSphere),wr.applyMatrix4(n),e.ray.intersectsSphere(wr)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,Us),Gh.multiplyMatrices(n,Us),yr.matrixWorld=Gh,yr.raycast(e,Go);for(let o=0,a=Go.length;o<a;o++){const l=Go[o];l.instanceId=r,l.object=this,t.push(l)}Go.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new zh(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){const n=t.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new Mp(new Float32Array(s*this.count),s,this.count,Nu,Hn));const r=this.morphTexture.source.data.data;let o=0;for(let c=0;c<n.length;c++)o+=n[c];const a=this.geometry.morphTargetsRelative?1:1-o,l=s*e;return r[l]=a,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Ji=new po,zm=new me(.5,.5),Ho=new D;class jr{constructor(e=new di,t=new di,n=new di,s=new di,r=new di,o=new di){this.planes=[e,t,n,s,r,o]}set(e,t,n,s,r,o){const a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Vn,n=!1){const s=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],u=r[4],f=r[5],d=r[6],h=r[7],g=r[8],v=r[9],p=r[10],m=r[11],x=r[12],M=r[13],_=r[14],w=r[15];if(s[0].setComponents(c-o,h-u,m-g,w-x).normalize(),s[1].setComponents(c+o,h+u,m+g,w+x).normalize(),s[2].setComponents(c+a,h+f,m+v,w+M).normalize(),s[3].setComponents(c-a,h-f,m-v,w-M).normalize(),n)s[4].setComponents(l,d,p,_).normalize(),s[5].setComponents(c-l,h-d,m-p,w-_).normalize();else if(s[4].setComponents(c-l,h-d,m-p,w-_).normalize(),t===Vn)s[5].setComponents(c+l,h+d,m+p,w+_).normalize();else if(t===Qr)s[5].setComponents(l,d,p,_).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Ji.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Ji.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Ji)}intersectsSprite(e){Ji.center.set(0,0,0);const t=zm.distanceTo(e.center);return Ji.radius=.7071067811865476+t,Ji.applyMatrix4(e.matrixWorld),this.intersectsSphere(Ji)}intersectsSphere(e){const t=this.planes,n=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const s=t[n];if(Ho.x=s.normal.x>0?e.max.x:e.min.x,Ho.y=s.normal.y>0?e.max.y:e.min.y,Ho.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(Ho)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const Vh=new Mt;class zu{constructor(){this.coordinateSystem=Vn,this._frustums=[],this._count=0}setFromArrayCamera(e){const t=e.cameras,n=this._frustums;for(let s=0;s<t.length;s++){const r=t[s];Vh.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[s]===void 0&&(n[s]=new jr),n[s].setFromProjectionMatrix(Vh,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;const t=this._frustums,n=e._frustums;for(let s=0;s<e._count;s++)t[s]===void 0&&(t[s]=new jr),t[s].copy(n[s]);return this._count=e._count,this}clone(){return new zu().copy(this)}}class yp extends an{constructor(e=[],t=er,n,s,r,o,a,l,c,u){super(e,t,n,s,r,o,a,l,c,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Gm extends an{constructor(e,t,n,s,r,o,a,l,c){super(e,t,n,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class ir extends an{constructor(e,t,n=si,s,r,o,a=tn,l=tn,c,u=zi,f=1){if(u!==zi&&u!==ki)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const d={width:e,height:t,depth:f};super(d,s,r,o,a,l,u,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ku(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}}class wp extends ir{constructor(e,t=si,n=er,s,r,o=tn,a=tn,l,c=zi){const u={width:e,height:e,depth:1},f=[u,u,u,u,u,u];super(e,e,t,n,s,r,o,a,l,c),this.image=f,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class bp extends an{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class Vi extends Ht{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};const a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],u=[],f=[];let d=0,h=0;g("z","y","x",-1,-1,n,t,e,o,r,0),g("z","y","x",1,-1,n,t,-e,o,r,1),g("x","z","y",1,1,e,n,t,s,o,2),g("x","z","y",1,-1,e,n,-t,s,o,3),g("x","y","z",1,-1,e,t,n,s,r,4),g("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new ut(c,3)),this.setAttribute("normal",new ut(u,3)),this.setAttribute("uv",new ut(f,2));function g(v,p,m,x,M,_,w,b,S,y,L){const T=_/S,I=w/y,k=_/2,P=w/2,A=b/2,O=S+1,z=y+1;let H=0,ne=0;const q=new D;for(let j=0;j<z;j++){const ie=j*I-P;for(let _e=0;_e<O;_e++){const Re=_e*T-k;q[v]=Re*x,q[p]=ie*M,q[m]=A,c.push(q.x,q.y,q.z),q[v]=0,q[p]=0,q[m]=b>0?1:-1,u.push(q.x,q.y,q.z),f.push(_e/S),f.push(1-j/y),H+=1}}for(let j=0;j<y;j++)for(let ie=0;ie<S;ie++){const _e=d+ie+O*j,Re=d+ie+O*(j+1),J=d+(ie+1)+O*(j+1),Y=d+(ie+1)+O*j;l.push(_e,Re,Y),l.push(Re,J,Y),ne+=6}a.addGroup(h,ne,L),h+=ne,d+=H}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Vi(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class Pn extends Ht{constructor(e=1,t=1,n=4,s=8,r=1){super(),this.type="CapsuleGeometry",this.parameters={radius:e,height:t,capSegments:n,radialSegments:s,heightSegments:r},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),s=Math.max(3,Math.floor(s)),r=Math.max(1,Math.floor(r));const o=[],a=[],l=[],c=[],u=t/2,f=Math.PI/2*e,d=t,h=2*f+d,g=n*2+r,v=s+1,p=new D,m=new D;for(let x=0;x<=g;x++){let M=0,_=0,w=0,b=0;if(x<=n){const L=x/n,T=L*Math.PI/2;_=-u-e*Math.cos(T),w=e*Math.sin(T),b=-e*Math.cos(T),M=L*f}else if(x<=n+r){const L=(x-n)/r;_=-u+L*t,w=e,b=0,M=f+L*d}else{const L=(x-n-r)/n,T=L*Math.PI/2;_=u+e*Math.sin(T),w=e*Math.cos(T),b=e*Math.sin(T),M=f+d+L*f}const S=Math.max(0,Math.min(1,M/h));let y=0;x===0?y=.5/s:x===g&&(y=-.5/s);for(let L=0;L<=s;L++){const T=L/s,I=T*Math.PI*2,k=Math.sin(I),P=Math.cos(I);m.x=-w*P,m.y=_,m.z=w*k,a.push(m.x,m.y,m.z),p.set(-w*P,b,w*k),p.normalize(),l.push(p.x,p.y,p.z),c.push(T+y,S)}if(x>0){const L=(x-1)*v;for(let T=0;T<s;T++){const I=L+T,k=L+T+1,P=x*v+T,A=x*v+T+1;o.push(I,k,P),o.push(k,A,P)}}}this.setIndex(o),this.setAttribute("position",new ut(a,3)),this.setAttribute("normal",new ut(l,3)),this.setAttribute("uv",new ut(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Pn(e.radius,e.height,e.capSegments,e.radialSegments,e.heightSegments)}}class cr extends Ht{constructor(e=1,t=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:s},t=Math.max(3,t);const r=[],o=[],a=[],l=[],c=new D,u=new me;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let f=0,d=3;f<=t;f++,d+=3){const h=n+f/t*s;c.x=e*Math.cos(h),c.y=e*Math.sin(h),o.push(c.x,c.y,c.z),a.push(0,0,1),u.x=(o[d]/e+1)/2,u.y=(o[d+1]/e+1)/2,l.push(u.x,u.y)}for(let f=1;f<=t;f++)r.push(f,f+1,0);this.setIndex(r),this.setAttribute("position",new ut(o,3)),this.setAttribute("normal",new ut(a,3)),this.setAttribute("uv",new ut(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new cr(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class oi extends Ht{constructor(e=1,t=1,n=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};const c=this;s=Math.floor(s),r=Math.floor(r);const u=[],f=[],d=[],h=[];let g=0;const v=[],p=n/2;let m=0;x(),o===!1&&(e>0&&M(!0),t>0&&M(!1)),this.setIndex(u),this.setAttribute("position",new ut(f,3)),this.setAttribute("normal",new ut(d,3)),this.setAttribute("uv",new ut(h,2));function x(){const _=new D,w=new D;let b=0;const S=(t-e)/n;for(let y=0;y<=r;y++){const L=[],T=y/r,I=T*(t-e)+e;for(let k=0;k<=s;k++){const P=k/s,A=P*l+a,O=Math.sin(A),z=Math.cos(A);w.x=I*O,w.y=-T*n+p,w.z=I*z,f.push(w.x,w.y,w.z),_.set(O,S,z).normalize(),d.push(_.x,_.y,_.z),h.push(P,1-T),L.push(g++)}v.push(L)}for(let y=0;y<s;y++)for(let L=0;L<r;L++){const T=v[L][y],I=v[L+1][y],k=v[L+1][y+1],P=v[L][y+1];(e>0||L!==0)&&(u.push(T,I,P),b+=3),(t>0||L!==r-1)&&(u.push(I,k,P),b+=3)}c.addGroup(m,b,0),m+=b}function M(_){const w=g,b=new me,S=new D;let y=0;const L=_===!0?e:t,T=_===!0?1:-1;for(let k=1;k<=s;k++)f.push(0,p*T,0),d.push(0,T,0),h.push(.5,.5),g++;const I=g;for(let k=0;k<=s;k++){const A=k/s*l+a,O=Math.cos(A),z=Math.sin(A);S.x=L*z,S.y=p*T,S.z=L*O,f.push(S.x,S.y,S.z),d.push(0,T,0),b.x=O*.5+.5,b.y=z*.5*T+.5,h.push(b.x,b.y),g++}for(let k=0;k<s;k++){const P=w+k,A=I+k;_===!0?u.push(A,A+1,P):u.push(A+1,A,P),y+=3}c.addGroup(m,y,_===!0?1:2),m+=y}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new oi(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Wa extends oi{constructor(e=1,t=1,n=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,n,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new Wa(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Kn{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){tt("Curve: .getPoint() not implemented.")}getPointAt(e,t){const n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let n,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(s),t.push(r),s=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){const n=this.getLengths();let s=0;const r=n.length;let o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=n[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,n[s]===o)return s/(r-1);const u=n[s],d=n[s+1]-u,h=(o-u)/d;return(s+h)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);const o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new me:new D);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){const n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){const n=new D,s=[],r=[],o=[],a=new D,l=new Mt;for(let h=0;h<=e;h++){const g=h/e;s[h]=this.getTangentAt(g,new D)}r[0]=new D,o[0]=new D;let c=Number.MAX_VALUE;const u=Math.abs(s[0].x),f=Math.abs(s[0].y),d=Math.abs(s[0].z);u<=c&&(c=u,n.set(1,0,0)),f<=c&&(c=f,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let h=1;h<=e;h++){if(r[h]=r[h-1].clone(),o[h]=o[h-1].clone(),a.crossVectors(s[h-1],s[h]),a.length()>Number.EPSILON){a.normalize();const g=Math.acos(ht(s[h-1].dot(s[h]),-1,1));r[h].applyMatrix4(l.makeRotationAxis(a,g))}o[h].crossVectors(s[h],r[h])}if(t===!0){let h=Math.acos(ht(r[0].dot(r[e]),-1,1));h/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(h=-h);for(let g=1;g<=e;g++)r[g].applyMatrix4(l.makeRotationAxis(s[g],h*g)),o[g].crossVectors(s[g],r[g])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){const e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}}class Gu extends Kn{constructor(e=0,t=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new me){const n=t,s=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);const a=this.aStartAngle+e*r;let l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const u=Math.cos(this.aRotation),f=Math.sin(this.aRotation),d=l-this.aX,h=c-this.aY;l=d*u-h*f+this.aX,c=d*f+h*u+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class Hm extends Gu{constructor(e,t,n,s,r,o){super(e,t,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function Hu(){let i=0,e=0,t=0,n=0;function s(r,o,a,l){i=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,u,f){let d=(o-r)/c-(a-r)/(c+u)+(a-o)/u,h=(a-o)/u-(l-o)/(u+f)+(l-a)/f;d*=u,h*=u,s(o,a,d,h)},calc:function(r){const o=r*r,a=o*r;return i+e*r+t*o+n*a}}}const Wh=new D,Xh=new D,Ll=new Hu,Il=new Hu,Dl=new Hu;class Oa extends Kn{constructor(e=[],t=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=s}getPoint(e,t=new D){const n=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e;let a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,u;this.closed||a>0?c=s[(a-1)%r]:(Xh.subVectors(s[0],s[1]).add(s[0]),c=Xh);const f=s[a%r],d=s[(a+1)%r];if(this.closed||a+2<r?u=s[(a+2)%r]:(Wh.subVectors(s[r-1],s[r-2]).add(s[r-1]),u=Wh),this.curveType==="centripetal"||this.curveType==="chordal"){const h=this.curveType==="chordal"?.5:.25;let g=Math.pow(c.distanceToSquared(f),h),v=Math.pow(f.distanceToSquared(d),h),p=Math.pow(d.distanceToSquared(u),h);v<1e-4&&(v=1),g<1e-4&&(g=v),p<1e-4&&(p=v),Ll.initNonuniformCatmullRom(c.x,f.x,d.x,u.x,g,v,p),Il.initNonuniformCatmullRom(c.y,f.y,d.y,u.y,g,v,p),Dl.initNonuniformCatmullRom(c.z,f.z,d.z,u.z,g,v,p)}else this.curveType==="catmullrom"&&(Ll.initCatmullRom(c.x,f.x,d.x,u.x,this.tension),Il.initCatmullRom(c.y,f.y,d.y,u.y,this.tension),Dl.initCatmullRom(c.z,f.z,d.z,u.z,this.tension));return n.set(Ll.calc(l),Il.calc(l),Dl.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(new D().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function qh(i,e,t,n,s){const r=(n-e)*.5,o=(s-t)*.5,a=i*i,l=i*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*i+t}function Vm(i,e){const t=1-i;return t*t*e}function Wm(i,e){return 2*(1-i)*i*e}function Xm(i,e){return i*i*e}function Hr(i,e,t,n){return Vm(i,e)+Wm(i,t)+Xm(i,n)}function qm(i,e){const t=1-i;return t*t*t*e}function Ym(i,e){const t=1-i;return 3*t*t*i*e}function $m(i,e){return 3*(1-i)*i*i*e}function Km(i,e){return i*i*i*e}function Vr(i,e,t,n,s){return qm(i,e)+Ym(i,t)+$m(i,n)+Km(i,s)}class Ep extends Kn{constructor(e=new me,t=new me,n=new me,s=new me){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new me){const n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Vr(e,s.x,r.x,o.x,a.x),Vr(e,s.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class Tp extends Kn{constructor(e=new D,t=new D,n=new D,s=new D){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=s}getPoint(e,t=new D){const n=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Vr(e,s.x,r.x,o.x,a.x),Vr(e,s.y,r.y,o.y,a.y),Vr(e,s.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class Ap extends Kn{constructor(e=new me,t=new me){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new me){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new me){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Rp extends Kn{constructor(e=new D,t=new D){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new D){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new D){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Cp extends Kn{constructor(e=new me,t=new me,n=new me){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new me){const n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Hr(e,s.x,r.x,o.x),Hr(e,s.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class ur extends Kn{constructor(e=new D,t=new D,n=new D){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new D){const n=t,s=this.v0,r=this.v1,o=this.v2;return n.set(Hr(e,s.x,r.x,o.x),Hr(e,s.y,r.y,o.y),Hr(e,s.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Pp extends Kn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new me){const n=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],u=s[o>s.length-2?s.length-1:o+1],f=s[o>s.length-3?s.length-1:o+2];return n.set(qh(a,l.x,c.x,u.x,f.x),qh(a,l.y,c.y,u.y,f.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(s.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const s=e.points[t];this.points.push(new me().fromArray(s))}return this}}var Fa=Object.freeze({__proto__:null,ArcCurve:Hm,CatmullRomCurve3:Oa,CubicBezierCurve:Ep,CubicBezierCurve3:Tp,EllipseCurve:Gu,LineCurve:Ap,LineCurve3:Rp,QuadraticBezierCurve:Cp,QuadraticBezierCurve3:ur,SplineCurve:Pp});class Lp extends Kn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){const e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){const n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Fa[n](t,e))}return this}getPoint(e,t){const n=e*this.getLength(),s=this.getCurveLengths();let r=0;for(;r<s.length;){if(s[r]>=n){const o=s[r]-n,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){const e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const e=[];let t=0;for(let n=0,s=this.curves.length;n<s;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){const t=[];let n;for(let s=0,r=this.curves;s<r.length;s++){const o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){const u=l[c];n&&n.equals(u)||(t.push(u),n=u)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){const e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){const s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const s=e.curves[t];this.curves.push(new Fa[s.type]().fromJSON(s))}return this.cacheLengths=null,this}}class ps extends Lp{constructor(e){super(),this.type="Path",this.currentPoint=new me,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){const n=new Ap(this.currentPoint.clone(),new me(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,s){const r=new Cp(this.currentPoint.clone(),new me(e,t),new me(n,s));return this.curves.push(r),this.currentPoint.set(n,s),this}bezierCurveTo(e,t,n,s,r,o){const a=new Ep(this.currentPoint.clone(),new me(e,t),new me(n,s),new me(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){const t=[this.currentPoint.clone()].concat(e),n=new Pp(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,s,r,o){const a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,n,s,r,o),this}absarc(e,t,n,s,r,o){return this.absellipse(e,t,n,n,s,r,o),this}ellipse(e,t,n,s,r,o,a,l){const c=this.currentPoint.x,u=this.currentPoint.y;return this.absellipse(e+c,t+u,n,s,r,o,a,l),this}absellipse(e,t,n,s,r,o,a,l){const c=new Gu(e,t,n,s,r,o,a,l);if(this.curves.length>0){const f=c.getPoint(0);f.equals(this.currentPoint)||this.lineTo(f.x,f.y)}this.curves.push(c);const u=c.getPoint(1);return this.currentPoint.copy(u),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){const e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}}class mo extends ps{constructor(e){super(e),this.uuid=Gi(),this.type="Shape",this.holes=[]}getPointsHoles(e){const t=[];for(let n=0,s=this.holes.length;n<s;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const s=e.holes[t];this.holes.push(s.clone())}return this}toJSON(){const e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){const s=this.holes[t];e.holes.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const s=e.holes[t];this.holes.push(new ps().fromJSON(s))}return this}}function Zm(i,e,t=2){const n=e&&e.length,s=n?e[0]*t:i.length;let r=Ip(i,0,s,t,!0);const o=[];if(!r||r.next===r.prev)return o;let a,l,c;if(n&&(r=tg(i,e,r,t)),i.length>80*t){a=i[0],l=i[1];let u=a,f=l;for(let d=t;d<s;d+=t){const h=i[d],g=i[d+1];h<a&&(a=h),g<l&&(l=g),h>u&&(u=h),g>f&&(f=g)}c=Math.max(u-a,f-l),c=c!==0?32767/c:0}return eo(r,o,t,a,l,c,0),o}function Ip(i,e,t,n,s){let r;if(s===fg(i,e,t,n)>0)for(let o=e;o<t;o+=n)r=Yh(o/n|0,i[o],i[o+1],r);else for(let o=t-n;o>=e;o-=n)r=Yh(o/n|0,i[o],i[o+1],r);return r&&sr(r,r.next)&&(no(r),r=r.next),r}function ms(i,e){if(!i)return i;e||(e=i);let t=i,n;do if(n=!1,!t.steiner&&(sr(t,t.next)||It(t.prev,t,t.next)===0)){if(no(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function eo(i,e,t,n,s,r,o){if(!i)return;!o&&r&&og(i,n,s,r);let a=i;for(;i.prev!==i.next;){const l=i.prev,c=i.next;if(r?Qm(i,n,s,r):Jm(i)){e.push(l.i,i.i,c.i),no(i),i=c.next,a=c.next;continue}if(i=c,i===a){o?o===1?(i=jm(ms(i),e),eo(i,e,t,n,s,r,2)):o===2&&eg(i,e,t,n,s,r):eo(ms(i),e,t,n,s,r,1);break}}}function Jm(i){const e=i.prev,t=i,n=i.next;if(It(e,t,n)>=0)return!1;const s=e.x,r=t.x,o=n.x,a=e.y,l=t.y,c=n.y,u=Math.min(s,r,o),f=Math.min(a,l,c),d=Math.max(s,r,o),h=Math.max(a,l,c);let g=n.next;for(;g!==e;){if(g.x>=u&&g.x<=d&&g.y>=f&&g.y<=h&&Nr(s,a,r,l,o,c,g.x,g.y)&&It(g.prev,g,g.next)>=0)return!1;g=g.next}return!0}function Qm(i,e,t,n){const s=i.prev,r=i,o=i.next;if(It(s,r,o)>=0)return!1;const a=s.x,l=r.x,c=o.x,u=s.y,f=r.y,d=o.y,h=Math.min(a,l,c),g=Math.min(u,f,d),v=Math.max(a,l,c),p=Math.max(u,f,d),m=ru(h,g,e,t,n),x=ru(v,p,e,t,n);let M=i.prevZ,_=i.nextZ;for(;M&&M.z>=m&&_&&_.z<=x;){if(M.x>=h&&M.x<=v&&M.y>=g&&M.y<=p&&M!==s&&M!==o&&Nr(a,u,l,f,c,d,M.x,M.y)&&It(M.prev,M,M.next)>=0||(M=M.prevZ,_.x>=h&&_.x<=v&&_.y>=g&&_.y<=p&&_!==s&&_!==o&&Nr(a,u,l,f,c,d,_.x,_.y)&&It(_.prev,_,_.next)>=0))return!1;_=_.nextZ}for(;M&&M.z>=m;){if(M.x>=h&&M.x<=v&&M.y>=g&&M.y<=p&&M!==s&&M!==o&&Nr(a,u,l,f,c,d,M.x,M.y)&&It(M.prev,M,M.next)>=0)return!1;M=M.prevZ}for(;_&&_.z<=x;){if(_.x>=h&&_.x<=v&&_.y>=g&&_.y<=p&&_!==s&&_!==o&&Nr(a,u,l,f,c,d,_.x,_.y)&&It(_.prev,_,_.next)>=0)return!1;_=_.nextZ}return!0}function jm(i,e){let t=i;do{const n=t.prev,s=t.next.next;!sr(n,s)&&Np(n,t,t.next,s)&&to(n,s)&&to(s,n)&&(e.push(n.i,t.i,s.i),no(t),no(t.next),t=i=s),t=t.next}while(t!==i);return ms(t)}function eg(i,e,t,n,s,r){let o=i;do{let a=o.next.next;for(;a!==o.prev;){if(o.i!==a.i&&cg(o,a)){let l=Up(o,a);o=ms(o,o.next),l=ms(l,l.next),eo(o,e,t,n,s,r,0),eo(l,e,t,n,s,r,0);return}a=a.next}o=o.next}while(o!==i)}function tg(i,e,t,n){const s=[];for(let r=0,o=e.length;r<o;r++){const a=e[r]*n,l=r<o-1?e[r+1]*n:i.length,c=Ip(i,a,l,n,!1);c===c.next&&(c.steiner=!0),s.push(lg(c))}s.sort(ng);for(let r=0;r<s.length;r++)t=ig(s[r],t);return t}function ng(i,e){let t=i.x-e.x;if(t===0&&(t=i.y-e.y,t===0)){const n=(i.next.y-i.y)/(i.next.x-i.x),s=(e.next.y-e.y)/(e.next.x-e.x);t=n-s}return t}function ig(i,e){const t=sg(i,e);if(!t)return e;const n=Up(t,i);return ms(n,n.next),ms(t,t.next)}function sg(i,e){let t=e;const n=i.x,s=i.y;let r=-1/0,o;if(sr(i,t))return t;do{if(sr(i,t.next))return t.next;if(s<=t.y&&s>=t.next.y&&t.next.y!==t.y){const f=t.x+(s-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(f<=n&&f>r&&(r=f,o=t.x<t.next.x?t:t.next,f===n))return o}t=t.next}while(t!==e);if(!o)return null;const a=o,l=o.x,c=o.y;let u=1/0;t=o;do{if(n>=t.x&&t.x>=l&&n!==t.x&&Dp(s<c?n:r,s,l,c,s<c?r:n,s,t.x,t.y)){const f=Math.abs(s-t.y)/(n-t.x);to(t,i)&&(f<u||f===u&&(t.x>o.x||t.x===o.x&&rg(o,t)))&&(o=t,u=f)}t=t.next}while(t!==a);return o}function rg(i,e){return It(i.prev,i,e.prev)<0&&It(e.next,i,i.next)<0}function og(i,e,t,n){let s=i;do s.z===0&&(s.z=ru(s.x,s.y,e,t,n)),s.prevZ=s.prev,s.nextZ=s.next,s=s.next;while(s!==i);s.prevZ.nextZ=null,s.prevZ=null,ag(s)}function ag(i){let e,t=1;do{let n=i,s;i=null;let r=null;for(e=0;n;){e++;let o=n,a=0;for(let c=0;c<t&&(a++,o=o.nextZ,!!o);c++);let l=t;for(;a>0||l>0&&o;)a!==0&&(l===0||!o||n.z<=o.z)?(s=n,n=n.nextZ,a--):(s=o,o=o.nextZ,l--),r?r.nextZ=s:i=s,s.prevZ=r,r=s;n=o}r.nextZ=null,t*=2}while(e>1);return i}function ru(i,e,t,n,s){return i=(i-t)*s|0,e=(e-n)*s|0,i=(i|i<<8)&16711935,i=(i|i<<4)&252645135,i=(i|i<<2)&858993459,i=(i|i<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,i|e<<1}function lg(i){let e=i,t=i;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==i);return t}function Dp(i,e,t,n,s,r,o,a){return(s-o)*(e-a)>=(i-o)*(r-a)&&(i-o)*(n-a)>=(t-o)*(e-a)&&(t-o)*(r-a)>=(s-o)*(n-a)}function Nr(i,e,t,n,s,r,o,a){return!(i===o&&e===a)&&Dp(i,e,t,n,s,r,o,a)}function cg(i,e){return i.next.i!==e.i&&i.prev.i!==e.i&&!ug(i,e)&&(to(i,e)&&to(e,i)&&hg(i,e)&&(It(i.prev,i,e.prev)||It(i,e.prev,e))||sr(i,e)&&It(i.prev,i,i.next)>0&&It(e.prev,e,e.next)>0)}function It(i,e,t){return(e.y-i.y)*(t.x-e.x)-(e.x-i.x)*(t.y-e.y)}function sr(i,e){return i.x===e.x&&i.y===e.y}function Np(i,e,t,n){const s=Wo(It(i,e,t)),r=Wo(It(i,e,n)),o=Wo(It(t,n,i)),a=Wo(It(t,n,e));return!!(s!==r&&o!==a||s===0&&Vo(i,t,e)||r===0&&Vo(i,n,e)||o===0&&Vo(t,i,n)||a===0&&Vo(t,e,n))}function Vo(i,e,t){return e.x<=Math.max(i.x,t.x)&&e.x>=Math.min(i.x,t.x)&&e.y<=Math.max(i.y,t.y)&&e.y>=Math.min(i.y,t.y)}function Wo(i){return i>0?1:i<0?-1:0}function ug(i,e){let t=i;do{if(t.i!==i.i&&t.next.i!==i.i&&t.i!==e.i&&t.next.i!==e.i&&Np(t,t.next,i,e))return!0;t=t.next}while(t!==i);return!1}function to(i,e){return It(i.prev,i,i.next)<0?It(i,e,i.next)>=0&&It(i,i.prev,e)>=0:It(i,e,i.prev)<0||It(i,i.next,e)<0}function hg(i,e){let t=i,n=!1;const s=(i.x+e.x)/2,r=(i.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&s<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==i);return n}function Up(i,e){const t=ou(i.i,i.x,i.y),n=ou(e.i,e.x,e.y),s=i.next,r=e.prev;return i.next=e,e.prev=i,t.next=s,s.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function Yh(i,e,t,n){const s=ou(i,e,t);return n?(s.next=n.next,s.prev=n,n.next.prev=s,n.next=s):(s.prev=s,s.next=s),s}function no(i){i.next.prev=i.prev,i.prev.next=i.next,i.prevZ&&(i.prevZ.nextZ=i.nextZ),i.nextZ&&(i.nextZ.prevZ=i.prevZ)}function ou(i,e,t){return{i,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function fg(i,e,t,n){let s=0;for(let r=e,o=t-n;r<t;r+=n)s+=(i[o]-i[r])*(i[r+1]+i[o+1]),o=r;return s}class dg{static triangulate(e,t,n=2){return Zm(e,t,n)}}class gi{static area(e){const t=e.length;let n=0;for(let s=t-1,r=0;r<t;s=r++)n+=e[s].x*e[r].y-e[r].x*e[s].y;return n*.5}static isClockWise(e){return gi.area(e)<0}static triangulateShape(e,t){const n=[],s=[],r=[];$h(e),Kh(n,e);let o=e.length;t.forEach($h);for(let l=0;l<t.length;l++)s.push(o),o+=t[l].length,Kh(n,t[l]);const a=dg.triangulate(n,s);for(let l=0;l<a.length;l+=3)r.push(a.slice(l,l+3));return r}}function $h(i){const e=i.length;e>2&&i[e-1].equals(i[0])&&i.pop()}function Kh(i,e){for(let t=0;t<e.length;t++)i.push(e[t].x),i.push(e[t].y)}class Yn extends Ht{constructor(e=new mo([new me(.5,.5),new me(-.5,.5),new me(-.5,-.5),new me(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];const n=this,s=[],r=[];for(let a=0,l=e.length;a<l;a++){const c=e[a];o(c)}this.setAttribute("position",new ut(s,3)),this.setAttribute("uv",new ut(r,2)),this.computeVertexNormals();function o(a){const l=[],c=t.curveSegments!==void 0?t.curveSegments:12,u=t.steps!==void 0?t.steps:1,f=t.depth!==void 0?t.depth:1;let d=t.bevelEnabled!==void 0?t.bevelEnabled:!0,h=t.bevelThickness!==void 0?t.bevelThickness:.2,g=t.bevelSize!==void 0?t.bevelSize:h-.1,v=t.bevelOffset!==void 0?t.bevelOffset:0,p=t.bevelSegments!==void 0?t.bevelSegments:3;const m=t.extrudePath,x=t.UVGenerator!==void 0?t.UVGenerator:pg;let M,_=!1,w,b,S,y;if(m){M=m.getSpacedPoints(u),_=!0,d=!1;const oe=m.isCatmullRomCurve3?m.closed:!1;w=m.computeFrenetFrames(u,oe),b=new D,S=new D,y=new D}d||(p=0,h=0,g=0,v=0);const L=a.extractPoints(c);let T=L.shape;const I=L.holes;if(!gi.isClockWise(T)){T=T.reverse();for(let oe=0,Me=I.length;oe<Me;oe++){const ve=I[oe];gi.isClockWise(ve)&&(I[oe]=ve.reverse())}}function P(oe){const ve=10000000000000001e-36;let Oe=oe[0];for(let Ee=1;Ee<=oe.length;Ee++){const ae=Ee%oe.length,ue=oe[ae],ze=ue.x-Oe.x,qe=ue.y-Oe.y,st=ze*ze+qe*qe,W=Math.max(Math.abs(ue.x),Math.abs(ue.y),Math.abs(Oe.x),Math.abs(Oe.y)),bt=ve*W*W;if(st<=bt){oe.splice(ae,1),Ee--;continue}Oe=ue}}P(T),I.forEach(P);const A=I.length,O=T;for(let oe=0;oe<A;oe++){const Me=I[oe];T=T.concat(Me)}function z(oe,Me,ve){return Me||gt("ExtrudeGeometry: vec does not exist"),oe.clone().addScaledVector(Me,ve)}const H=T.length;function ne(oe,Me,ve){let Oe,Ee,ae;const ue=oe.x-Me.x,ze=oe.y-Me.y,qe=ve.x-oe.x,st=ve.y-oe.y,W=ue*ue+ze*ze,bt=ue*st-ze*qe;if(Math.abs(bt)>Number.EPSILON){const rt=Math.sqrt(W),ee=Math.sqrt(qe*qe+st*st),he=Me.x-ze/rt,Qe=Me.y+ue/rt,He=ve.x-st/ee,et=ve.y+qe/ee,U=((He-he)*st-(et-Qe)*qe)/(ue*st-ze*qe);Oe=he+ue*U-oe.x,Ee=Qe+ze*U-oe.y;const E=Oe*Oe+Ee*Ee;if(E<=2)return new me(Oe,Ee);ae=Math.sqrt(E/2)}else{let rt=!1;ue>Number.EPSILON?qe>Number.EPSILON&&(rt=!0):ue<-Number.EPSILON?qe<-Number.EPSILON&&(rt=!0):Math.sign(ze)===Math.sign(st)&&(rt=!0),rt?(Oe=-ze,Ee=ue,ae=Math.sqrt(W)):(Oe=ue,Ee=ze,ae=Math.sqrt(W/2))}return new me(Oe/ae,Ee/ae)}const q=[];for(let oe=0,Me=O.length,ve=Me-1,Oe=oe+1;oe<Me;oe++,ve++,Oe++)ve===Me&&(ve=0),Oe===Me&&(Oe=0),q[oe]=ne(O[oe],O[ve],O[Oe]);const j=[];let ie,_e=q.concat();for(let oe=0,Me=A;oe<Me;oe++){const ve=I[oe];ie=[];for(let Oe=0,Ee=ve.length,ae=Ee-1,ue=Oe+1;Oe<Ee;Oe++,ae++,ue++)ae===Ee&&(ae=0),ue===Ee&&(ue=0),ie[Oe]=ne(ve[Oe],ve[ae],ve[ue]);j.push(ie),_e=_e.concat(ie)}let Re;if(p===0)Re=gi.triangulateShape(O,I);else{const oe=[],Me=[];for(let ve=0;ve<p;ve++){const Oe=ve/p,Ee=h*Math.cos(Oe*Math.PI/2),ae=g*Math.sin(Oe*Math.PI/2)+v;for(let ue=0,ze=O.length;ue<ze;ue++){const qe=z(O[ue],q[ue],ae);$(qe.x,qe.y,-Ee),Oe===0&&oe.push(qe)}for(let ue=0,ze=A;ue<ze;ue++){const qe=I[ue];ie=j[ue];const st=[];for(let W=0,bt=qe.length;W<bt;W++){const rt=z(qe[W],ie[W],ae);$(rt.x,rt.y,-Ee),Oe===0&&st.push(rt)}Oe===0&&Me.push(st)}}Re=gi.triangulateShape(oe,Me)}const J=Re.length,Y=g+v;for(let oe=0;oe<H;oe++){const Me=d?z(T[oe],_e[oe],Y):T[oe];_?(S.copy(w.normals[0]).multiplyScalar(Me.x),b.copy(w.binormals[0]).multiplyScalar(Me.y),y.copy(M[0]).add(S).add(b),$(y.x,y.y,y.z)):$(Me.x,Me.y,0)}for(let oe=1;oe<=u;oe++)for(let Me=0;Me<H;Me++){const ve=d?z(T[Me],_e[Me],Y):T[Me];_?(S.copy(w.normals[oe]).multiplyScalar(ve.x),b.copy(w.binormals[oe]).multiplyScalar(ve.y),y.copy(M[oe]).add(S).add(b),$(y.x,y.y,y.z)):$(ve.x,ve.y,f/u*oe)}for(let oe=p-1;oe>=0;oe--){const Me=oe/p,ve=h*Math.cos(Me*Math.PI/2),Oe=g*Math.sin(Me*Math.PI/2)+v;for(let Ee=0,ae=O.length;Ee<ae;Ee++){const ue=z(O[Ee],q[Ee],Oe);$(ue.x,ue.y,f+ve)}for(let Ee=0,ae=I.length;Ee<ae;Ee++){const ue=I[Ee];ie=j[Ee];for(let ze=0,qe=ue.length;ze<qe;ze++){const st=z(ue[ze],ie[ze],Oe);_?$(st.x,st.y+M[u-1].y,M[u-1].x+ve):$(st.x,st.y,f+ve)}}}se(),C();function se(){const oe=s.length/3;if(d){let Me=0,ve=H*Me;for(let Oe=0;Oe<J;Oe++){const Ee=Re[Oe];Ae(Ee[2]+ve,Ee[1]+ve,Ee[0]+ve)}Me=u+p*2,ve=H*Me;for(let Oe=0;Oe<J;Oe++){const Ee=Re[Oe];Ae(Ee[0]+ve,Ee[1]+ve,Ee[2]+ve)}}else{for(let Me=0;Me<J;Me++){const ve=Re[Me];Ae(ve[2],ve[1],ve[0])}for(let Me=0;Me<J;Me++){const ve=Re[Me];Ae(ve[0]+H*u,ve[1]+H*u,ve[2]+H*u)}}n.addGroup(oe,s.length/3-oe,0)}function C(){const oe=s.length/3;let Me=0;F(O,Me),Me+=O.length;for(let ve=0,Oe=I.length;ve<Oe;ve++){const Ee=I[ve];F(Ee,Me),Me+=Ee.length}n.addGroup(oe,s.length/3-oe,1)}function F(oe,Me){let ve=oe.length;for(;--ve>=0;){const Oe=ve;let Ee=ve-1;Ee<0&&(Ee=oe.length-1);for(let ae=0,ue=u+p*2;ae<ue;ae++){const ze=H*ae,qe=H*(ae+1),st=Me+Oe+ze,W=Me+Ee+ze,bt=Me+Ee+qe,rt=Me+Oe+qe;ye(st,W,bt,rt)}}}function $(oe,Me,ve){l.push(oe),l.push(Me),l.push(ve)}function Ae(oe,Me,ve){Ve(oe),Ve(Me),Ve(ve);const Oe=s.length/3,Ee=x.generateTopUV(n,s,Oe-3,Oe-2,Oe-1);Fe(Ee[0]),Fe(Ee[1]),Fe(Ee[2])}function ye(oe,Me,ve,Oe){Ve(oe),Ve(Me),Ve(Oe),Ve(Me),Ve(ve),Ve(Oe);const Ee=s.length/3,ae=x.generateSideWallUV(n,s,Ee-6,Ee-3,Ee-2,Ee-1);Fe(ae[0]),Fe(ae[1]),Fe(ae[3]),Fe(ae[1]),Fe(ae[2]),Fe(ae[3])}function Ve(oe){s.push(l[oe*3+0]),s.push(l[oe*3+1]),s.push(l[oe*3+2])}function Fe(oe){r.push(oe.x),r.push(oe.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return mg(t,n,e)}static fromJSON(e,t){const n=[];for(let r=0,o=e.shapes.length;r<o;r++){const a=t[e.shapes[r]];n.push(a)}const s=e.options.extrudePath;return s!==void 0&&(e.options.extrudePath=new Fa[s.type]().fromJSON(s)),new Yn(n,e.options)}}const pg={generateTopUV:function(i,e,t,n,s){const r=e[t*3],o=e[t*3+1],a=e[n*3],l=e[n*3+1],c=e[s*3],u=e[s*3+1];return[new me(r,o),new me(a,l),new me(c,u)]},generateSideWallUV:function(i,e,t,n,s,r){const o=e[t*3],a=e[t*3+1],l=e[t*3+2],c=e[n*3],u=e[n*3+1],f=e[n*3+2],d=e[s*3],h=e[s*3+1],g=e[s*3+2],v=e[r*3],p=e[r*3+1],m=e[r*3+2];return Math.abs(a-u)<Math.abs(o-c)?[new me(o,1-l),new me(c,1-f),new me(d,1-g),new me(v,1-m)]:[new me(a,1-l),new me(u,1-f),new me(h,1-g),new me(p,1-m)]}};function mg(i,e,t){if(t.shapes=[],Array.isArray(i))for(let n=0,s=i.length;n<s;n++){const r=i[n];t.shapes.push(r.uuid)}else t.shapes.push(i.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}class Vu extends Ht{constructor(e=[new me(0,-.5),new me(.5,0),new me(0,.5)],t=12,n=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:n,phiLength:s},t=Math.floor(t),s=ht(s,0,Math.PI*2);const r=[],o=[],a=[],l=[],c=[],u=1/t,f=new D,d=new me,h=new D,g=new D,v=new D;let p=0,m=0;for(let x=0;x<=e.length-1;x++)switch(x){case 0:p=e[x+1].x-e[x].x,m=e[x+1].y-e[x].y,h.x=m*1,h.y=-p,h.z=m*0,v.copy(h),h.normalize(),l.push(h.x,h.y,h.z);break;case e.length-1:v.normalize(),l.push(v.x,v.y,v.z);break;default:p=e[x+1].x-e[x].x,m=e[x+1].y-e[x].y,h.x=m*1,h.y=-p,h.z=m*0,g.copy(h),h.x+=v.x,h.y+=v.y,h.z+=v.z,h.normalize(),l.push(h.x,h.y,h.z),v.copy(g)}for(let x=0;x<=t;x++){const M=n+x*u*s,_=Math.sin(M),w=Math.cos(M);for(let b=0;b<=e.length-1;b++){f.x=e[b].x*_,f.y=e[b].y,f.z=e[b].x*w,o.push(f.x,f.y,f.z),d.x=x/t,d.y=b/(e.length-1),a.push(d.x,d.y);const S=l[3*b+0]*_,y=l[3*b+1],L=l[3*b+0]*w;c.push(S,y,L)}}for(let x=0;x<t;x++)for(let M=0;M<e.length-1;M++){const _=M+x*e.length,w=_,b=_+e.length,S=_+e.length+1,y=_+1;r.push(w,b,y),r.push(S,y,b)}this.setIndex(r),this.setAttribute("position",new ut(o,3)),this.setAttribute("uv",new ut(a,2)),this.setAttribute("normal",new ut(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Vu(e.points,e.segments,e.phiStart,e.phiLength)}}class Ct extends Ht{constructor(e=1,t=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:s};const r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(s),c=a+1,u=l+1,f=e/a,d=t/l,h=[],g=[],v=[],p=[];for(let m=0;m<u;m++){const x=m*d-o;for(let M=0;M<c;M++){const _=M*f-r;g.push(_,-x,0),v.push(0,0,1),p.push(M/a),p.push(1-m/l)}}for(let m=0;m<l;m++)for(let x=0;x<a;x++){const M=x+c*m,_=x+c*(m+1),w=x+1+c*(m+1),b=x+1+c*m;h.push(M,_,b),h.push(_,w,b)}this.setIndex(h),this.setAttribute("position",new ut(g,3)),this.setAttribute("normal",new ut(v,3)),this.setAttribute("uv",new ut(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ct(e.width,e.height,e.widthSegments,e.heightSegments)}}class Xa extends Ht{constructor(e=.5,t=1,n=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:s,thetaStart:r,thetaLength:o},n=Math.max(3,n),s=Math.max(1,s);const a=[],l=[],c=[],u=[];let f=e;const d=(t-e)/s,h=new D,g=new me;for(let v=0;v<=s;v++){for(let p=0;p<=n;p++){const m=r+p/n*o;h.x=f*Math.cos(m),h.y=f*Math.sin(m),l.push(h.x,h.y,h.z),c.push(0,0,1),g.x=(h.x/t+1)/2,g.y=(h.y/t+1)/2,u.push(g.x,g.y)}f+=d}for(let v=0;v<s;v++){const p=v*(n+1);for(let m=0;m<n;m++){const x=m+p,M=x,_=x+n+1,w=x+n+2,b=x+1;a.push(M,_,b),a.push(_,w,b)}}this.setIndex(a),this.setAttribute("position",new ut(l,3)),this.setAttribute("normal",new ut(c,3)),this.setAttribute("uv",new ut(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Xa(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class Wu extends Ht{constructor(e=new mo([new me(0,.5),new me(-.5,-.5),new me(.5,-.5)]),t=12){super(),this.type="ShapeGeometry",this.parameters={shapes:e,curveSegments:t};const n=[],s=[],r=[],o=[];let a=0,l=0;if(Array.isArray(e)===!1)c(e);else for(let u=0;u<e.length;u++)c(e[u]),this.addGroup(a,l,u),a+=l,l=0;this.setIndex(n),this.setAttribute("position",new ut(s,3)),this.setAttribute("normal",new ut(r,3)),this.setAttribute("uv",new ut(o,2));function c(u){const f=s.length/3,d=u.extractPoints(t);let h=d.shape;const g=d.holes;gi.isClockWise(h)===!1&&(h=h.reverse());for(let p=0,m=g.length;p<m;p++){const x=g[p];gi.isClockWise(x)===!0&&(g[p]=x.reverse())}const v=gi.triangulateShape(h,g);for(let p=0,m=g.length;p<m;p++){const x=g[p];h=h.concat(x)}for(let p=0,m=h.length;p<m;p++){const x=h[p];s.push(x.x,x.y,0),r.push(0,0,1),o.push(x.x,x.y)}for(let p=0,m=v.length;p<m;p++){const x=v[p],M=x[0]+f,_=x[1]+f,w=x[2]+f;n.push(M,_,w),l+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes;return gg(t,e)}static fromJSON(e,t){const n=[];for(let s=0,r=e.shapes.length;s<r;s++){const o=t[e.shapes[s]];n.push(o)}return new Wu(n,e.curveSegments)}}function gg(i,e){if(e.shapes=[],Array.isArray(i))for(let t=0,n=i.length;t<n;t++){const s=i[t];e.shapes.push(s.uuid)}else e.shapes.push(i.uuid);return e}class $n extends Ht{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const l=Math.min(o+a,Math.PI);let c=0;const u=[],f=new D,d=new D,h=[],g=[],v=[],p=[];for(let m=0;m<=n;m++){const x=[],M=m/n,_=o+M*a,w=e*Math.cos(_),b=Math.sqrt(e*e-w*w);let S=0;m===0&&o===0?S=.5/t:m===n&&l===Math.PI&&(S=-.5/t);for(let y=0;y<=t;y++){const L=y/t,T=s+L*r;f.x=-b*Math.cos(T),f.y=w,f.z=b*Math.sin(T),g.push(f.x,f.y,f.z),d.copy(f).normalize(),v.push(d.x,d.y,d.z),p.push(L+S,1-M),x.push(c++)}u.push(x)}for(let m=0;m<n;m++)for(let x=0;x<t;x++){const M=u[m][x+1],_=u[m][x],w=u[m+1][x],b=u[m+1][x+1];(m!==0||o>0)&&h.push(M,_,b),(m!==n-1||l<Math.PI)&&h.push(_,w,b)}this.setIndex(h),this.setAttribute("position",new ut(g,3)),this.setAttribute("normal",new ut(v,3)),this.setAttribute("uv",new ut(p,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new $n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class Qt extends Ht{constructor(e=1,t=.4,n=12,s=48,r=Math.PI*2,o=0,a=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:s,arc:r,thetaStart:o,thetaLength:a},n=Math.floor(n),s=Math.floor(s);const l=[],c=[],u=[],f=[],d=new D,h=new D,g=new D;for(let v=0;v<=n;v++){const p=o+v/n*a;for(let m=0;m<=s;m++){const x=m/s*r;h.x=(e+t*Math.cos(p))*Math.cos(x),h.y=(e+t*Math.cos(p))*Math.sin(x),h.z=t*Math.sin(p),c.push(h.x,h.y,h.z),d.x=e*Math.cos(x),d.y=e*Math.sin(x),g.subVectors(h,d).normalize(),u.push(g.x,g.y,g.z),f.push(m/s),f.push(v/n)}}for(let v=1;v<=n;v++)for(let p=1;p<=s;p++){const m=(s+1)*v+p-1,x=(s+1)*(v-1)+p-1,M=(s+1)*(v-1)+p,_=(s+1)*v+p;l.push(m,x,_),l.push(x,M,_)}this.setIndex(l),this.setAttribute("position",new ut(c,3)),this.setAttribute("normal",new ut(u,3)),this.setAttribute("uv",new ut(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Qt(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}}class io extends Ht{constructor(e=new ur(new D(-1,-1,0),new D(-1,1,0),new D(1,1,0)),t=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:s,closed:r};const o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;const a=new D,l=new D,c=new me;let u=new D;const f=[],d=[],h=[],g=[];v(),this.setIndex(g),this.setAttribute("position",new ut(f,3)),this.setAttribute("normal",new ut(d,3)),this.setAttribute("uv",new ut(h,2));function v(){for(let M=0;M<t;M++)p(M);p(r===!1?t:0),x(),m()}function p(M){u=e.getPointAt(M/t,u);const _=o.normals[M],w=o.binormals[M];for(let b=0;b<=s;b++){const S=b/s*Math.PI*2,y=Math.sin(S),L=-Math.cos(S);l.x=L*_.x+y*w.x,l.y=L*_.y+y*w.y,l.z=L*_.z+y*w.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=u.x+n*l.x,a.y=u.y+n*l.y,a.z=u.z+n*l.z,f.push(a.x,a.y,a.z)}}function m(){for(let M=1;M<=t;M++)for(let _=1;_<=s;_++){const w=(s+1)*(M-1)+(_-1),b=(s+1)*M+(_-1),S=(s+1)*M+_,y=(s+1)*(M-1)+_;g.push(w,b,y),g.push(b,S,y)}}function x(){for(let M=0;M<=t;M++)for(let _=0;_<=s;_++)c.x=M/t,c.y=_/s,h.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new io(new Fa[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}}function rr(i){const e={};for(const t in i){e[t]={};for(const n in i[t]){const s=i[t][n];if(Zh(s))s.isRenderTargetTexture?(tt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone();else if(Array.isArray(s))if(Zh(s[0])){const r=[];for(let o=0,a=s.length;o<a;o++)r[o]=s[o].clone();e[t][n]=r}else e[t][n]=s.slice();else e[t][n]=s}}return e}function un(i){const e={};for(let t=0;t<i.length;t++){const n=rr(i[t]);for(const s in n)e[s]=n[s]}return e}function Zh(i){return i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)}function _g(i){const e=[];for(let t=0;t<i.length;t++)e.push(i[t].clone());return e}function Op(i){const e=i.getRenderTarget();return e===null?i.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:ft.workingColorSpace}const so={clone:rr,merge:un};var vg=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,xg=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Cn extends xs{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=vg,this.fragmentShader=xg,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=rr(e.uniforms),this.uniformsGroups=_g(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const s in this.uniforms){const o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(const n in e.uniforms){const s=e.uniforms[n];switch(this.uniforms[n]={},s.type){case"t":this.uniforms[n].value=t[s.value]||null;break;case"c":this.uniforms[n].value=new Xe().setHex(s.value);break;case"v2":this.uniforms[n].value=new me().fromArray(s.value);break;case"v3":this.uniforms[n].value=new D().fromArray(s.value);break;case"v4":this.uniforms[n].value=new Lt().fromArray(s.value);break;case"m3":this.uniforms[n].value=new nt().fromArray(s.value);break;case"m4":this.uniforms[n].value=new Mt().fromArray(s.value);break;default:this.uniforms[n].value=s.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(const n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}}class Fp extends Cn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class ka extends xs{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Xe(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Xe(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ca,this.normalScale=new me(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Mi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Mg extends ka{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new me(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return ht(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new Xe(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Xe(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Xe(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return Js('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){Js('MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".'),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class Sg extends xs{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Xe(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Xe(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Ca,this.normalScale=new me(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Mi,this.combine=bu,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class yg extends xs{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=sm,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class wg extends xs{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}class qa extends Ot{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Xe(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}class bg extends qa{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ot.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Xe(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){const t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}}const Nl=new Mt,Jh=new D,Qh=new D;class Xu{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new me(512,512),this.mapType=An,this.map=null,this.mapPass=null,this.matrix=new Mt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new jr,this._frameExtents=new me(1,1),this._viewportCount=1,this._viewports=[new Lt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera;Jh.setFromMatrixPosition(e.matrixWorld),t.position.copy(Jh),Qh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Qh),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,s){Nl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Nl,e.coordinateSystem,e.reversedDepth);const r=this._frameExtents,o=s?s.z/r.x:1,a=s?s.w/r.y:1,l=s?s.x/r.x:0,c=s?s.y/r.y:0;e.coordinateSystem===Qr||e.reversedDepth?t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):t.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),t.multiply(Nl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const Xo=new D,qo=new Si,Zn=new D;class kp extends Ot{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Mt,this.projectionMatrix=new Mt,this.projectionMatrixInverse=new Mt,this.coordinateSystem=Vn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Xo,qo,Zn),Zn.x===1&&Zn.y===1&&Zn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xo,qo,Zn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Xo,qo,Zn),Zn.x===1&&Zn.y===1&&Zn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xo,qo,Zn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const Ci=new D,jh=new me,ef=new me;class En extends kp{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Na*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(ll*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Na*2*Math.atan(Math.tan(ll*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ci.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ci.x,Ci.y).multiplyScalar(-e/Ci.z),Ci.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ci.x,Ci.y).multiplyScalar(-e/Ci.z)}getViewSize(e,t){return this.getViewBounds(e,jh,ef),t.subVectors(ef,jh)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(ll*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/c,s*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class Eg extends Xu{constructor(){super(new En(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){const t=this.camera,n=Na*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){const e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}}class Tg extends qa{constructor(e,t,n=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Ot.DEFAULT_UP),this.updateMatrix(),this.target=new Ot,this.distance=n,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new Eg}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}}class Ag extends Xu{constructor(){super(new En(90,1,.5,500)),this.isPointLightShadow=!0}}class Ya extends qa{constructor(e,t,n=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Ag}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}}class qu extends kp{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=n-e,o=n+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=u*this.view.offsetY,l=a-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class Rg extends Xu{constructor(){super(new qu(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Ul extends qa{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ot.DEFAULT_UP),this.updateMatrix(),this.target=new Ot,this.shadow=new Rg}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}const Os=-90,Fs=1;class au extends Ot{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new En(Os,Fs,e,t);s.layers=this.layers,this.add(s);const r=new En(Os,Fs,e,t);r.layers=this.layers,this.add(r);const o=new En(Os,Fs,e,t);o.layers=this.layers,this.add(o);const a=new En(Os,Fs,e,t);a.layers=this.layers,this.add(a);const l=new En(Os,Fs,e,t);l.layers=this.layers,this.add(l);const c=new En(Os,Fs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,s,r,o,a,l]=t;for(const c of t)this.remove(c);if(e===Vn)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===Qr)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,u]=this.children,f=e.getRenderTarget(),d=e.getActiveCubeFace(),h=e.getActiveMipmapLevel(),g=e.xr.enabled;e.xr.enabled=!1;const v=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let p=!1;e.isWebGLRenderer===!0?p=e.state.buffers.depth.getReversed():p=e.reversedDepthBuffer,e.setRenderTarget(n,0,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,2,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,3,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=v,e.setRenderTarget(n,5,s),p&&e.autoClear===!1&&e.clearDepth(),e.render(t,u),e.setRenderTarget(f,d,h),e.xr.enabled=g,n.texture.needsPMREMUpdate=!0}}class Cg extends En{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}}class Pg{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=Lg.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function Lg(){this._document.hidden===!1&&this.reset()}const tf=new Mt;class Ig{constructor(e,t,n=0,s=1/0){this.ray=new xp(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new Bu,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):gt("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return tf.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(tf),this}intersectObject(e,t=!0,n=[]){return lu(e,this,n,t),n.sort(nf),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)lu(e[s],this,n,t);return n.sort(nf),n}}function nf(i,e){return i.distance-e.distance}function lu(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){const r=i.children;for(let o=0,a=r.length;o<a;o++)lu(r[o],e,t,!0)}}function sf(i,e,t,n){const s=Dg(n);switch(t){case sp:return i*e;case Nu:return i*e/s.components*s.byteLength;case Uu:return i*e/s.components*s.byteLength;case ds:return i*e*2/s.components*s.byteLength;case Ou:return i*e*2/s.components*s.byteLength;case rp:return i*e*3/s.components*s.byteLength;case ni:return i*e*4/s.components*s.byteLength;case Fu:return i*e*4/s.components*s.byteLength;case Ma:case Sa:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case ya:case wa:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Pc:case Ic:return Math.max(i,16)*Math.max(e,8)/4;case Cc:case Lc:return Math.max(i,8)*Math.max(e,8)/2;case Dc:case Nc:case Oc:case Fc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*8;case Uc:case Aa:case kc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case Bc:return Math.floor((i+3)/4)*Math.floor((e+3)/4)*16;case zc:return Math.floor((i+4)/5)*Math.floor((e+3)/4)*16;case Gc:return Math.floor((i+4)/5)*Math.floor((e+4)/5)*16;case Hc:return Math.floor((i+5)/6)*Math.floor((e+4)/5)*16;case Vc:return Math.floor((i+5)/6)*Math.floor((e+5)/6)*16;case Wc:return Math.floor((i+7)/8)*Math.floor((e+4)/5)*16;case Xc:return Math.floor((i+7)/8)*Math.floor((e+5)/6)*16;case qc:return Math.floor((i+7)/8)*Math.floor((e+7)/8)*16;case Yc:return Math.floor((i+9)/10)*Math.floor((e+4)/5)*16;case $c:return Math.floor((i+9)/10)*Math.floor((e+5)/6)*16;case Kc:return Math.floor((i+9)/10)*Math.floor((e+7)/8)*16;case Zc:return Math.floor((i+9)/10)*Math.floor((e+9)/10)*16;case Jc:return Math.floor((i+11)/12)*Math.floor((e+9)/10)*16;case Qc:return Math.floor((i+11)/12)*Math.floor((e+11)/12)*16;case jc:case eu:case tu:return Math.ceil(i/4)*Math.ceil(e/4)*16;case nu:case iu:return Math.ceil(i/4)*Math.ceil(e/4)*8;case Ra:case su:return Math.ceil(i/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Dg(i){switch(i){case An:case ep:return{byteLength:1,components:1};case Jr:case tp:case fn:return{byteLength:2,components:1};case Iu:case Du:return{byteLength:2,components:4};case si:case Lu:case Hn:return{byteLength:4,components:1};case np:case ip:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${i}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:wu}}));typeof window<"u"&&(window.__THREE__?tt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=wu);function Bp(){let i=null,e=!1,t=null,n=null;function s(r,o){n=i.requestAnimationFrame(s),t(r,o)}return{start:function(){e!==!0&&t!==null&&i!==null&&(n=i.requestAnimationFrame(s),e=!0)},stop:function(){i!==null&&i.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){i=r}}}function Ng(i){const e=new WeakMap;function t(a,l){const c=a.array,u=a.usage,f=c.byteLength,d=i.createBuffer();i.bindBuffer(l,d),i.bufferData(l,c,u),a.onUploadCallback();let h;if(c instanceof Float32Array)h=i.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)h=i.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?h=i.HALF_FLOAT:h=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)h=i.SHORT;else if(c instanceof Uint32Array)h=i.UNSIGNED_INT;else if(c instanceof Int32Array)h=i.INT;else if(c instanceof Int8Array)h=i.BYTE;else if(c instanceof Uint8Array)h=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)h=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:h,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:f}}function n(a,l,c){const u=l.array,f=l.updateRanges;if(i.bindBuffer(c,a),f.length===0)i.bufferSubData(c,0,u);else{f.sort((h,g)=>h.start-g.start);let d=0;for(let h=1;h<f.length;h++){const g=f[d],v=f[h];v.start<=g.start+g.count+1?g.count=Math.max(g.count,v.start+v.count-g.start):(++d,f[d]=v)}f.length=d+1;for(let h=0,g=f.length;h<g;h++){const v=f[h];i.bufferSubData(c,v.start*u.BYTES_PER_ELEMENT,u,v.start,v.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=e.get(a);l&&(i.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=e.get(a);(!u||u.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var Ug=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Og=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Fg=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,kg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Bg=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,zg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Gg=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Hg=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Vg=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Wg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Xg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,qg=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Yg=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,$g=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Kg=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Zg=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Jg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Qg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,jg=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,e_=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,t_=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,n_=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,i_=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,s_=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,r_=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,o_=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,a_=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,l_=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,c_=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,u_="gl_FragColor = linearToOutputTexel( gl_FragColor );",h_=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,f_=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,d_=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,p_=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,m_=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,g_=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,__=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,v_=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,x_=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,M_=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,S_=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,y_=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,w_=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,b_=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,E_=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,T_=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,A_=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,R_=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,C_=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,P_=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,L_=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,I_=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,D_=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,N_=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,U_=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,O_=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,F_=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,k_=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,B_=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,z_=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,G_=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,H_=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,V_=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,W_=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,X_=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,q_=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Y_=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,$_=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,K_=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Z_=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,J_=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Q_=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,j_=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,ev=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,tv=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,nv=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,iv=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,sv=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,rv=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ov=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,av=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,lv=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,cv=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,uv=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,hv=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,fv=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dv=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,pv=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,mv=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,gv=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,_v=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,vv=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,xv=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Mv=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Sv=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,yv=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,wv=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,bv=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ev=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Tv=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Av=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Rv=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Cv=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Pv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Lv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Iv=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Dv=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Nv=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Uv=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ov=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Fv=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,kv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Bv=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zv=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Gv=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Hv=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Vv=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Wv=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Xv=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,qv=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Yv=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,$v=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Kv=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Zv=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Jv=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qv=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,jv=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ex=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,tx=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,nx=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ix=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,sx=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,rx=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ox=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ax=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,lx=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,cx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ux=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,hx=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,fx=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,dx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,lt={alphahash_fragment:Ug,alphahash_pars_fragment:Og,alphamap_fragment:Fg,alphamap_pars_fragment:kg,alphatest_fragment:Bg,alphatest_pars_fragment:zg,aomap_fragment:Gg,aomap_pars_fragment:Hg,batching_pars_vertex:Vg,batching_vertex:Wg,begin_vertex:Xg,beginnormal_vertex:qg,bsdfs:Yg,iridescence_fragment:$g,bumpmap_pars_fragment:Kg,clipping_planes_fragment:Zg,clipping_planes_pars_fragment:Jg,clipping_planes_pars_vertex:Qg,clipping_planes_vertex:jg,color_fragment:e_,color_pars_fragment:t_,color_pars_vertex:n_,color_vertex:i_,common:s_,defaultnormal_vertex:r_,displacementmap_pars_vertex:o_,displacementmap_vertex:a_,emissivemap_fragment:l_,emissivemap_pars_fragment:c_,colorspace_fragment:u_,colorspace_pars_fragment:h_,envmap_fragment:f_,envmap_common_pars_fragment:d_,envmap_pars_fragment:p_,envmap_pars_vertex:m_,envmap_physical_pars_fragment:T_,envmap_vertex:g_,fog_vertex:__,fog_pars_vertex:v_,fog_fragment:x_,fog_pars_fragment:M_,gradientmap_pars_fragment:S_,lightmap_pars_fragment:y_,lights_lambert_fragment:w_,lights_lambert_pars_fragment:b_,lights_pars_begin:E_,lights_toon_fragment:A_,lights_toon_pars_fragment:R_,lights_phong_fragment:C_,lights_phong_pars_fragment:P_,lights_physical_fragment:L_,lights_physical_pars_fragment:I_,lights_fragment_begin:D_,lights_fragment_maps:N_,lights_fragment_end:U_,lightprobes_pars_fragment:O_,logdepthbuf_fragment:F_,logdepthbuf_pars_fragment:k_,logdepthbuf_pars_vertex:B_,logdepthbuf_vertex:z_,map_fragment:G_,map_pars_fragment:H_,map_particle_fragment:V_,map_particle_pars_fragment:W_,metalnessmap_fragment:X_,metalnessmap_pars_fragment:q_,morphinstance_vertex:Y_,morphcolor_vertex:$_,morphnormal_vertex:K_,morphtarget_pars_vertex:Z_,morphtarget_vertex:J_,normal_fragment_begin:Q_,normal_fragment_maps:j_,normal_pars_fragment:ev,normal_pars_vertex:tv,normal_vertex:nv,normalmap_pars_fragment:iv,clearcoat_normal_fragment_begin:sv,clearcoat_normal_fragment_maps:rv,clearcoat_pars_fragment:ov,iridescence_pars_fragment:av,opaque_fragment:lv,packing:cv,premultiplied_alpha_fragment:uv,project_vertex:hv,dithering_fragment:fv,dithering_pars_fragment:dv,roughnessmap_fragment:pv,roughnessmap_pars_fragment:mv,shadowmap_pars_fragment:gv,shadowmap_pars_vertex:_v,shadowmap_vertex:vv,shadowmask_pars_fragment:xv,skinbase_vertex:Mv,skinning_pars_vertex:Sv,skinning_vertex:yv,skinnormal_vertex:wv,specularmap_fragment:bv,specularmap_pars_fragment:Ev,tonemapping_fragment:Tv,tonemapping_pars_fragment:Av,transmission_fragment:Rv,transmission_pars_fragment:Cv,uv_pars_fragment:Pv,uv_pars_vertex:Lv,uv_vertex:Iv,worldpos_vertex:Dv,background_vert:Nv,background_frag:Uv,backgroundCube_vert:Ov,backgroundCube_frag:Fv,cube_vert:kv,cube_frag:Bv,depth_vert:zv,depth_frag:Gv,distance_vert:Hv,distance_frag:Vv,equirect_vert:Wv,equirect_frag:Xv,linedashed_vert:qv,linedashed_frag:Yv,meshbasic_vert:$v,meshbasic_frag:Kv,meshlambert_vert:Zv,meshlambert_frag:Jv,meshmatcap_vert:Qv,meshmatcap_frag:jv,meshnormal_vert:ex,meshnormal_frag:tx,meshphong_vert:nx,meshphong_frag:ix,meshphysical_vert:sx,meshphysical_frag:rx,meshtoon_vert:ox,meshtoon_frag:ax,points_vert:lx,points_frag:cx,shadow_vert:ux,shadow_frag:hx,sprite_vert:fx,sprite_frag:dx},Be={common:{diffuse:{value:new Xe(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new nt},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new nt}},envmap:{envMap:{value:null},envMapRotation:{value:new nt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new nt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new nt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new nt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new nt},normalScale:{value:new me(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new nt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new nt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new nt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new nt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Xe(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Xe(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0},uvTransform:{value:new nt}},sprite:{diffuse:{value:new Xe(16777215)},opacity:{value:1},center:{value:new me(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new nt},alphaMap:{value:null},alphaMapTransform:{value:new nt},alphaTest:{value:0}}},ei={basic:{uniforms:un([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.fog]),vertexShader:lt.meshbasic_vert,fragmentShader:lt.meshbasic_frag},lambert:{uniforms:un([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,Be.lights,{emissive:{value:new Xe(0)},envMapIntensity:{value:1}}]),vertexShader:lt.meshlambert_vert,fragmentShader:lt.meshlambert_frag},phong:{uniforms:un([Be.common,Be.specularmap,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,Be.lights,{emissive:{value:new Xe(0)},specular:{value:new Xe(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:lt.meshphong_vert,fragmentShader:lt.meshphong_frag},standard:{uniforms:un([Be.common,Be.envmap,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.roughnessmap,Be.metalnessmap,Be.fog,Be.lights,{emissive:{value:new Xe(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:lt.meshphysical_vert,fragmentShader:lt.meshphysical_frag},toon:{uniforms:un([Be.common,Be.aomap,Be.lightmap,Be.emissivemap,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.gradientmap,Be.fog,Be.lights,{emissive:{value:new Xe(0)}}]),vertexShader:lt.meshtoon_vert,fragmentShader:lt.meshtoon_frag},matcap:{uniforms:un([Be.common,Be.bumpmap,Be.normalmap,Be.displacementmap,Be.fog,{matcap:{value:null}}]),vertexShader:lt.meshmatcap_vert,fragmentShader:lt.meshmatcap_frag},points:{uniforms:un([Be.points,Be.fog]),vertexShader:lt.points_vert,fragmentShader:lt.points_frag},dashed:{uniforms:un([Be.common,Be.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:lt.linedashed_vert,fragmentShader:lt.linedashed_frag},depth:{uniforms:un([Be.common,Be.displacementmap]),vertexShader:lt.depth_vert,fragmentShader:lt.depth_frag},normal:{uniforms:un([Be.common,Be.bumpmap,Be.normalmap,Be.displacementmap,{opacity:{value:1}}]),vertexShader:lt.meshnormal_vert,fragmentShader:lt.meshnormal_frag},sprite:{uniforms:un([Be.sprite,Be.fog]),vertexShader:lt.sprite_vert,fragmentShader:lt.sprite_frag},background:{uniforms:{uvTransform:{value:new nt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:lt.background_vert,fragmentShader:lt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new nt}},vertexShader:lt.backgroundCube_vert,fragmentShader:lt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:lt.cube_vert,fragmentShader:lt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:lt.equirect_vert,fragmentShader:lt.equirect_frag},distance:{uniforms:un([Be.common,Be.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:lt.distance_vert,fragmentShader:lt.distance_frag},shadow:{uniforms:un([Be.lights,Be.fog,{color:{value:new Xe(0)},opacity:{value:1}}]),vertexShader:lt.shadow_vert,fragmentShader:lt.shadow_frag}};ei.physical={uniforms:un([ei.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new nt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new nt},clearcoatNormalScale:{value:new me(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new nt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new nt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new nt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new nt},sheen:{value:0},sheenColor:{value:new Xe(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new nt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new nt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new nt},transmissionSamplerSize:{value:new me},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new nt},attenuationDistance:{value:0},attenuationColor:{value:new Xe(0)},specularColor:{value:new Xe(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new nt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new nt},anisotropyVector:{value:new me},anisotropyMap:{value:null},anisotropyMapTransform:{value:new nt}}]),vertexShader:lt.meshphysical_vert,fragmentShader:lt.meshphysical_frag};const Yo={r:0,b:0,g:0},px=new Mt,zp=new nt;zp.set(-1,0,0,0,1,0,0,0,1);function mx(i,e,t,n,s,r){const o=new Xe(0);let a=s===!0?0:1,l,c,u=null,f=0,d=null;function h(x){let M=x.isScene===!0?x.background:null;if(M&&M.isTexture){const _=x.backgroundBlurriness>0;M=e.get(M,_)}return M}function g(x){let M=!1;const _=h(x);_===null?p(o,a):_&&_.isColor&&(p(_,1),M=!0);const w=i.xr.getEnvironmentBlendMode();w==="additive"?t.buffers.color.setClear(0,0,0,1,r):w==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(i.autoClear||M)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function v(x,M){const _=h(M);_&&_.isCubeTexture?(c===void 0&&(c=new pe(new Vi(1,1,1),new Cn({name:"BackgroundCubeMaterial",uniforms:rr(ei.backgroundCube.uniforms),vertexShader:ei.backgroundCube.vertexShader,fragmentShader:ei.backgroundCube.fragmentShader,side:hn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(w,b,S){this.matrixWorld.copyPosition(S.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=_,c.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(px.makeRotationFromEuler(M.backgroundRotation)).transpose(),_.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(zp),c.material.toneMapped=ft.getTransfer(_.colorSpace)!==xt,(u!==_||f!==_.version||d!==i.toneMapping)&&(c.material.needsUpdate=!0,u=_,f=_.version,d=i.toneMapping),c.layers.enableAll(),x.unshift(c,c.geometry,c.material,0,0,null)):_&&_.isTexture&&(l===void 0&&(l=new pe(new Ct(2,2),new Cn({name:"BackgroundMaterial",uniforms:rr(ei.background.uniforms),vertexShader:ei.background.vertexShader,fragmentShader:ei.background.fragmentShader,side:fs,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=_,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=ft.getTransfer(_.colorSpace)!==xt,_.matrixAutoUpdate===!0&&_.updateMatrix(),l.material.uniforms.uvTransform.value.copy(_.matrix),(u!==_||f!==_.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,u=_,f=_.version,d=i.toneMapping),l.layers.enableAll(),x.unshift(l,l.geometry,l.material,0,0,null))}function p(x,M){x.getRGB(Yo,Op(i)),t.buffers.color.setClear(Yo.r,Yo.g,Yo.b,M,r)}function m(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(x,M=1){o.set(x),a=M,p(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(x){a=x,p(o,a)},render:g,addToRenderList:v,dispose:m}}function gx(i,e){const t=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=d(null);let r=s,o=!1;function a(I,k,P,A,O){let z=!1;const H=f(I,A,P,k);r!==H&&(r=H,c(r.object)),z=h(I,A,P,O),z&&g(I,A,P,O),O!==null&&e.update(O,i.ELEMENT_ARRAY_BUFFER),(z||o)&&(o=!1,_(I,k,P,A),O!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,e.get(O).buffer))}function l(){return i.createVertexArray()}function c(I){return i.bindVertexArray(I)}function u(I){return i.deleteVertexArray(I)}function f(I,k,P,A){const O=A.wireframe===!0;let z=n[k.id];z===void 0&&(z={},n[k.id]=z);const H=I.isInstancedMesh===!0?I.id:0;let ne=z[H];ne===void 0&&(ne={},z[H]=ne);let q=ne[P.id];q===void 0&&(q={},ne[P.id]=q);let j=q[O];return j===void 0&&(j=d(l()),q[O]=j),j}function d(I){const k=[],P=[],A=[];for(let O=0;O<t;O++)k[O]=0,P[O]=0,A[O]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:k,enabledAttributes:P,attributeDivisors:A,object:I,attributes:{},index:null}}function h(I,k,P,A){const O=r.attributes,z=k.attributes;let H=0;const ne=P.getAttributes();for(const q in ne)if(ne[q].location>=0){const ie=O[q];let _e=z[q];if(_e===void 0&&(q==="instanceMatrix"&&I.instanceMatrix&&(_e=I.instanceMatrix),q==="instanceColor"&&I.instanceColor&&(_e=I.instanceColor)),ie===void 0||ie.attribute!==_e||_e&&ie.data!==_e.data)return!0;H++}return r.attributesNum!==H||r.index!==A}function g(I,k,P,A){const O={},z=k.attributes;let H=0;const ne=P.getAttributes();for(const q in ne)if(ne[q].location>=0){let ie=z[q];ie===void 0&&(q==="instanceMatrix"&&I.instanceMatrix&&(ie=I.instanceMatrix),q==="instanceColor"&&I.instanceColor&&(ie=I.instanceColor));const _e={};_e.attribute=ie,ie&&ie.data&&(_e.data=ie.data),O[q]=_e,H++}r.attributes=O,r.attributesNum=H,r.index=A}function v(){const I=r.newAttributes;for(let k=0,P=I.length;k<P;k++)I[k]=0}function p(I){m(I,0)}function m(I,k){const P=r.newAttributes,A=r.enabledAttributes,O=r.attributeDivisors;P[I]=1,A[I]===0&&(i.enableVertexAttribArray(I),A[I]=1),O[I]!==k&&(i.vertexAttribDivisor(I,k),O[I]=k)}function x(){const I=r.newAttributes,k=r.enabledAttributes;for(let P=0,A=k.length;P<A;P++)k[P]!==I[P]&&(i.disableVertexAttribArray(P),k[P]=0)}function M(I,k,P,A,O,z,H){H===!0?i.vertexAttribIPointer(I,k,P,O,z):i.vertexAttribPointer(I,k,P,A,O,z)}function _(I,k,P,A){v();const O=A.attributes,z=P.getAttributes(),H=k.defaultAttributeValues;for(const ne in z){const q=z[ne];if(q.location>=0){let j=O[ne];if(j===void 0&&(ne==="instanceMatrix"&&I.instanceMatrix&&(j=I.instanceMatrix),ne==="instanceColor"&&I.instanceColor&&(j=I.instanceColor)),j!==void 0){const ie=j.normalized,_e=j.itemSize,Re=e.get(j);if(Re===void 0)continue;const J=Re.buffer,Y=Re.type,se=Re.bytesPerElement,C=Y===i.INT||Y===i.UNSIGNED_INT||j.gpuType===Lu;if(j.isInterleavedBufferAttribute){const F=j.data,$=F.isInterleavedBuffer===!0?F.stride:F.itemSize,Ae=j.offset;if(F.isInstancedInterleavedBuffer||F.isInstancedBufferAttribute){for(let ye=0;ye<q.locationSize;ye++)m(q.location+ye,F.meshPerAttribute);I.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=F.meshPerAttribute*F.count)}else for(let ye=0;ye<q.locationSize;ye++)p(q.location+ye);i.bindBuffer(i.ARRAY_BUFFER,J);for(let ye=0;ye<q.locationSize;ye++)M(q.location+ye,_e/q.locationSize,Y,ie,$*se,(Ae+_e/q.locationSize*ye)*se,C)}else{if(j.isInstancedBufferAttribute){for(let F=0;F<q.locationSize;F++)m(q.location+F,j.meshPerAttribute);I.isInstancedMesh!==!0&&A._maxInstanceCount===void 0&&(A._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let F=0;F<q.locationSize;F++)p(q.location+F);i.bindBuffer(i.ARRAY_BUFFER,J);for(let F=0;F<q.locationSize;F++)M(q.location+F,_e/q.locationSize,Y,ie,_e*se,_e/q.locationSize*F*se,C)}}else if(H!==void 0){const ie=H[ne];if(ie!==void 0)switch(ie.length){case 2:i.vertexAttrib2fv(q.location,ie);break;case 3:i.vertexAttrib3fv(q.location,ie);break;case 4:i.vertexAttrib4fv(q.location,ie);break;default:i.vertexAttrib1fv(q.location,ie)}}}}x()}function w(){L();for(const I in n){const k=n[I];for(const P in k){const A=k[P];for(const O in A){const z=A[O];for(const H in z)u(z[H].object),delete z[H];delete A[O]}}delete n[I]}}function b(I){if(n[I.id]===void 0)return;const k=n[I.id];for(const P in k){const A=k[P];for(const O in A){const z=A[O];for(const H in z)u(z[H].object),delete z[H];delete A[O]}}delete n[I.id]}function S(I){for(const k in n){const P=n[k];for(const A in P){const O=P[A];if(O[I.id]===void 0)continue;const z=O[I.id];for(const H in z)u(z[H].object),delete z[H];delete O[I.id]}}}function y(I){for(const k in n){const P=n[k],A=I.isInstancedMesh===!0?I.id:0,O=P[A];if(O!==void 0){for(const z in O){const H=O[z];for(const ne in H)u(H[ne].object),delete H[ne];delete O[z]}delete P[A],Object.keys(P).length===0&&delete n[k]}}}function L(){T(),o=!0,r!==s&&(r=s,c(r.object))}function T(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:L,resetDefaultState:T,dispose:w,releaseStatesOfGeometry:b,releaseStatesOfObject:y,releaseStatesOfProgram:S,initAttributes:v,enableAttribute:p,disableUnusedAttributes:x}}function _x(i,e,t){let n;function s(l){n=l}function r(l,c){i.drawArrays(n,l,c),t.update(c,n,1)}function o(l,c,u){u!==0&&(i.drawArraysInstanced(n,l,c,u),t.update(c,n,u))}function a(l,c,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,u);let d=0;for(let h=0;h<u;h++)d+=c[h];t.update(d,n,1)}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function vx(i,e,t,n){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){const S=e.get("EXT_texture_filter_anisotropic");s=i.getParameter(S.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(S){return!(S!==ni&&n.convert(S)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(S){const y=S===fn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(S!==An&&S!==Hn&&!y&&n.convert(S)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE))}function l(S){if(S==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";S="mediump"}return S==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const u=l(c);u!==c&&(tt("WebGLRenderer:",c,"not supported, using",u,"instead."),c=u);const f=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=t.logarithmicDepthBuffer===!0&&f===!1;t.reversedDepthBuffer===!0&&f===!1&&tt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&f===!0&&tt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const h=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),g=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),v=i.getParameter(i.MAX_TEXTURE_SIZE),p=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),m=i.getParameter(i.MAX_VERTEX_ATTRIBS),x=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),M=i.getParameter(i.MAX_VARYING_VECTORS),_=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),w=i.getParameter(i.MAX_SAMPLES),b=i.getParameter(i.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:h,maxVertexTextures:g,maxTextureSize:v,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:x,maxVaryings:M,maxFragmentUniforms:_,maxSamples:w,samples:b}}function xx(i){const e=this;let t=null,n=0,s=!1,r=!1;const o=new di,a=new nt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(f,d){const h=f.length!==0||d||n!==0||s;return s=d,n=f.length,h},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(f,d){t=u(f,d,0)},this.setState=function(f,d,h){const g=f.clippingPlanes,v=f.clipIntersection,p=f.clipShadows,m=i.get(f);if(!s||g===null||g.length===0||r&&!p)r?u(null):c();else{const x=r?0:n,M=x*4;let _=m.clippingState||null;l.value=_,_=u(g,d,M,h);for(let w=0;w!==M;++w)_[w]=t[w];m.clippingState=_,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=x}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function u(f,d,h,g){const v=f!==null?f.length:0;let p=null;if(v!==0){if(p=l.value,g!==!0||p===null){const m=h+v*4,x=d.matrixWorldInverse;a.getNormalMatrix(x),(p===null||p.length<m)&&(p=new Float32Array(m));for(let M=0,_=h;M!==v;++M,_+=4)o.copy(f[M]).applyMatrix4(x,a),o.normal.toArray(p,_),p[_+3]=o.constant}l.value=p,l.needsUpdate=!0}return e.numPlanes=v,e.numIntersection=0,p}}class Yu extends dn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},s=[n,n,n,n,n,n];this.texture=new yp(s),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new Vi(5,5,5),r=new Cn({name:"CubemapFromEquirect",uniforms:rr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:hn,blending:cs});r.uniforms.tEquirect.value=t;const o=new pe(s,r),a=t.minFilter;return t.minFilter===Fi&&(t.minFilter=vn),new au(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,s=!0){const r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,s);e.setRenderTarget(r)}}const rf=256,Mx=3,Sx=20,Gp=256,Hp=16,yx=3,wx=new D,bx=new Xe;class ro{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new au(1,10,null),this._boxMesh=new pe(new Vi(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,s=100,r={}){const{size:o=256,position:a=wx}=r,l=this._renderer;this._setSize(o);const c=this._allocateTarget(),u=this._getSourceTarget(!0);t>0&&(u.texture.mipmapsAutoUpdate=!1);const f=l.autoClear,d=l.autoClearColor,h=l.autoClearDepth,g=l.autoClearStencil,v=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,v===null&&(e.background=l.getClearColor(bx));const p=new au(n,s,u);return p.position.copy(a),p.update(l,e),l.autoClear=f,l.autoClearColor=d,l.autoClearDepth=h,l.autoClearStencil=g,e.background=v,t>0&&(u.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=lf(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=af(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(rf,_m(e))}_fromTexture(e,t){e.mapping===er||e.mapping===Zr?this._setSize(e.image.length===0?rf:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);const n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){const e=this._cubeSize,t=of(e,!1,!1),n=Math.log2(e)-Mx;for(let s=0;s<=n;s++)t.texture.mipmaps.push({width:e>>s,height:e>>s});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){const t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=of(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){const s=this._boxMesh,r=this._cubeCamera;s.material=n,r.renderTarget=e,r.activeMipmapLevel=t;const o=e.width>>t;e.viewport.set(0,0,o,o),r.update(this._renderer,s),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===er||e.mapping===Zr?(this._cubemapMaterial===null&&(this._cubemapMaterial=lf()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=af()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Ex(),this._integrationMaterial=Tx());const t=this._cubeSize,n=e.texture.mipmaps.length-1,s=this._ggxMaterial.uniforms;s.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/Hp);for(let o=0;o<=n;o++){const a=ro.lodToRoughness(o,n);if(o>n-yx)r.roughness.value=a,this._renderCube(e,o,this._integrationMaterial);else{const l=a>0?Math.log2(t)+.5*Math.log2(6/(Gp*Math.pow(a,4)))+.5:0;s.roughness.value=a,s.lodBias.value=l,this._renderCube(e,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Ax());const n=this._blurMaterial,s=n.uniforms,r=this._sourceTarget;s.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,s.envMap.value=r.texture,this._renderCube(e,0,n),s.envMap.value=e.texture,this._renderCube(r,0,n)}}function of(i,e,t){return new Yu(i,{minFilter:Fi,generateMipmaps:e,type:fn,colorSpace:Pa,depthBuffer:t})}function go(i,e,t){return new Cn({name:i,uniforms:e,vertexShader:lt.cube_vert,fragmentShader:t,side:hn,blending:cs,depthTest:!1,depthWrite:!1})}function Ex(){return go("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Gp}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Tx(){return go("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Hp}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Ax(){return go("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Sx}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function af(){return go("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function lf(){return go("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Rx(i){let e=new WeakMap,t=new WeakMap,n=null;function s(d,h=!1){return d==null?null:h?o(d):r(d)}function r(d){if(d&&d.isTexture){const h=d.mapping;if(h===sl||h===rl)if(e.has(d)){const g=e.get(d).texture;return a(g,d.mapping)}else{const g=d.image;if(g&&g.height>0){const v=new Yu(g.height);return v.fromEquirectangularTexture(i,d),e.set(d,v),d.addEventListener("dispose",c),a(v.texture,d.mapping)}else return null}}return d}function o(d){if(d&&d.isTexture&&d.isPMREMTexture!==!0){const h=d.mapping,g=h===sl||h===rl,v=h===er||h===Zr;if(g||v){let p=t.get(d);const m=p!==void 0?p.texture.pmremVersion:0;if(d.isRenderTargetTexture&&d.pmremVersion!==m)return n===null&&(n=new ro(i)),p=g?n.fromEquirectangular(d,p):n.fromCubemap(d,p),p.texture.pmremVersion=d.pmremVersion,t.set(d,p),p.texture;if(p!==void 0)return p.texture;{const x=d.image;return g&&x&&x.height>0||v&&x&&l(x)?(n===null&&(n=new ro(i)),p=g?n.fromEquirectangular(d):n.fromCubemap(d),p.texture.pmremVersion=d.pmremVersion,t.set(d,p),d.addEventListener("dispose",u),p.texture):null}}}return d}function a(d,h){return h===sl?d.mapping=er:h===rl&&(d.mapping=Zr),d}function l(d){let h=0;const g=6;for(let v=0;v<g;v++)d[v]!==void 0&&h++;return h===g}function c(d){const h=d.target;h.removeEventListener("dispose",c);const g=e.get(h);g!==void 0&&(e.delete(h),g.dispose())}function u(d){const h=d.target;h.removeEventListener("dispose",u);const g=t.get(h);g!==void 0&&(t.delete(h),g.dispose())}function f(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:s,dispose:f}}function Cx(i){const e={};function t(n){if(e[n]!==void 0)return e[n];const s=i.getExtension(n);return e[n]=s,s}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const s=t(n);return s===null&&Js("WebGLRenderer: "+n+" extension not supported."),s}}}function Px(i,e,t,n){const s={},r=new WeakMap,o=new FinalizationRegistry(g=>delete s[g]);function a(g){l(g.target)}function l(g){g.index!==null&&e.remove(g.index);for(const p in g.attributes)e.remove(g.attributes[p]);g.removeEventListener("dispose",a),delete s[g.id],o.unregister(g);const v=r.get(g);v&&(e.remove(v),r.delete(g)),n.releaseStatesOfGeometry(g),g.isInstancedBufferGeometry===!0&&delete g._maxInstanceCount,t.memory.geometries--}function c(g,v){return s[v.id]!==void 0||(v.addEventListener("dispose",a),s[v.id]=new WeakRef(v),o.register(v,v.id,v),t.memory.geometries++),v}function u(g){const v=g.attributes;for(const p in v)e.update(v[p],i.ARRAY_BUFFER)}function f(g){const v=g.index,p=g.attributes.position;let m=0;if(p===void 0)return;const x=v!==null?v.array.length:p.array.length/3-1,M=p.count>=65535?_p:gp,_=new M(Math.ceil(x/3)*6,1),w=_.array;if(v!==null){const S=v.array;m=v.version;for(let y=0,L=0;y<x;y+=3){const T=S[y+0],I=S[y+1],k=S[y+2];w[L++]=T,w[L++]=I,w[L++]=I,w[L++]=k,w[L++]=k,w[L++]=T}}else{m=p.version;for(let S=0,y=0;S<x;S+=3){const L=S+0,T=S+1,I=S+2;w[y++]=L,w[y++]=T,w[y++]=T,w[y++]=I,w[y++]=I,w[y++]=L}}_.version=m;const b=r.get(g);b&&e.remove(b),r.set(g,_)}function d(g){const v=r.get(g);if(v){const p=g.index;p!==null&&v.version<p.version&&f(g)}else f(g);return r.get(g)}function h(){for(const g in s){const v=s[g].deref();v!==void 0&&l(v)}}return{get:c,update:u,getWireframeAttribute:d,dispose:h}}function Lx(i,e,t){let n;function s(f){n=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function l(f,d){i.drawElements(n,d,r,f*o),t.update(d,n,1)}function c(f,d,h){h!==0&&(i.drawElementsInstanced(n,d,r,f*o,h),t.update(d,n,h))}function u(f,d,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,h);let v=0;for(let p=0;p<h;p++)v+=d[p];t.update(v,n,1)}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=u}function Ix(i){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case i.TRIANGLES:t.triangles+=a*(r/3);break;case i.LINES:t.lines+=a*(r/2);break;case i.LINE_STRIP:t.lines+=a*(r-1);break;case i.LINE_LOOP:t.lines+=a*r;break;case i.POINTS:t.points+=a*r;break;default:gt("WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:n}}function Dx(i,e,t){const n=new WeakMap,s=new Lt;function r(o,a,l){const c=o.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,f=u!==void 0?u.length:0;let d=n.get(a);if(d===void 0||d.count!==f){let L=function(){S.dispose(),n.delete(a),a.removeEventListener("dispose",L)};d!==void 0&&d.texture.dispose();const h=a.morphAttributes.position!==void 0,g=a.morphAttributes.normal!==void 0,v=a.morphAttributes.color!==void 0,p=a.morphAttributes.position||[],m=a.morphAttributes.normal||[],x=a.morphAttributes.color||[];let M=0;h===!0&&(M=1),g===!0&&(M=2),v===!0&&(M=3);let _=a.attributes.position.count*M,w=1;_>e.maxTextureSize&&(w=Math.ceil(_/e.maxTextureSize),_=e.maxTextureSize);const b=new Float32Array(_*w*4*f),S=new dp(b,_,w,f);S.type=Hn,S.needsUpdate=!0;const y=M*4;for(let T=0;T<f;T++){const I=p[T],k=m[T],P=x[T],A=_*w*4*T;for(let O=0;O<I.count;O++){const z=O*y;h===!0&&(s.fromBufferAttribute(I,O),b[A+z+0]=s.x,b[A+z+1]=s.y,b[A+z+2]=s.z,b[A+z+3]=0),g===!0&&(s.fromBufferAttribute(k,O),b[A+z+4]=s.x,b[A+z+5]=s.y,b[A+z+6]=s.z,b[A+z+7]=0),v===!0&&(s.fromBufferAttribute(P,O),b[A+z+8]=s.x,b[A+z+9]=s.y,b[A+z+10]=s.z,b[A+z+11]=P.itemSize===4?s.w:1)}}d={count:f,texture:S,size:new me(_,w)},n.set(a,d),a.addEventListener("dispose",L)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",o.morphTexture,t);else{let h=0;for(let v=0;v<c.length;v++)h+=c[v];const g=a.morphTargetsRelative?1:1-h;l.getUniforms().setValue(i,"morphTargetBaseInfluence",g),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(i,"morphTargetsTextureSize",d.size)}return{update:r}}function Nx(i,e,t,n,s){let r=new WeakMap;function o(c){const u=s.render.frame,f=c.geometry,d=e.get(c,f);if(r.get(d)!==u&&(e.update(d),r.set(d,u)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==u&&(t.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,i.ARRAY_BUFFER),r.set(c,u))),c.isSkinnedMesh){const h=c.skeleton;r.get(h)!==u&&(h.update(),r.set(h,u))}return d}function a(){r=new WeakMap}function l(c){const u=c.target;u.removeEventListener("dispose",l),n.releaseStatesOfObject(u),t.remove(u.instanceMatrix),u.instanceColor!==null&&t.remove(u.instanceColor)}return{update:o,dispose:a}}const Ux={[Eu]:"LINEAR_TONE_MAPPING",[Tu]:"REINHARD_TONE_MAPPING",[Au]:"CINEON_TONE_MAPPING",[Ga]:"ACES_FILMIC_TONE_MAPPING",[Cu]:"AGX_TONE_MAPPING",[Pu]:"NEUTRAL_TONE_MAPPING",[Ru]:"CUSTOM_TONE_MAPPING"};function Ox(i,e,t,n,s,r){const o=new dn(e,t,{type:i,depthBuffer:s,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let a=null,l=null,c=null;const u=new Ht;u.setAttribute("position",new ut([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute("uv",new ut([0,2,0,0,2,0],2));const f=new Fp({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new pe(u,f),h=new qu(-1,1,1,-1,0,1);let g=null,v=null,p=!1,m,x=null,M=[],_=!1;this.setSize=function(w,b){o.setSize(w,b),a!==null&&a.setSize(w,b),l!==null&&l.setSize(w,b);for(let S=0;S<M.length;S++){const y=M[S];y.setSize&&y.setSize(w,b)}},this.setEffects=function(w){M=w,_=M.length>0&&M[0].isRenderPass===!0;const b=o.width,S=o.height;M.length>0&&a===null&&(a=new dn(b,S,{type:fn,depthBuffer:!1,stencilBuffer:!1}),l=new dn(b,S,{type:fn,depthBuffer:!1,stencilBuffer:!1}));const y=s===!0&&M.some(L=>L.needsDepthTexture===!0);y!==(o.depthTexture!==null)&&(y===!0&&c===null&&(c=new ir(b,S),r===!0&&(c.format=ki,c.type=nr)),o.dispose(),o.depthTexture=y?c:null,o.resolveDepthBuffer=y,o.storeMultisampledDepthBuffer=y);for(let L=0;L<M.length;L++){const T=M[L];T.setSize&&T.setSize(b,S),y&&T.needsDepthTexture===!0&&T.setDepthTexture&&T.setDepthTexture(c)}},this.begin=function(w,b){if(p||w.toneMapping===vi&&M.length===0)return!1;if(x=b,b!==null){const S=b.width,y=b.height;(o.width!==S||o.height!==y)&&this.setSize(S,y)}return _===!1&&w.setRenderTarget(o),m=w.toneMapping,w.toneMapping=vi,!0},this.hasRenderPass=function(){return _},this.end=function(w,b){w.toneMapping=m,p=!0;let S=o,y=a;for(let L=0;L<M.length;L++){const T=M[L];T.enabled!==!1&&(T.render(w,y,S,b),T.needsSwap!==!1&&(S=y,y=y===a?l:a))}if(g!==w.outputColorSpace||v!==w.toneMapping){g=w.outputColorSpace,v=w.toneMapping,f.defines={},ft.getTransfer(g)===xt&&(f.defines.SRGB_TRANSFER="");const L=Ux[v];L&&(f.defines[L]=""),f.needsUpdate=!0}f.uniforms.tDiffuse.value=S.texture,w.setRenderTarget(x),w.render(d,h),x=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),u.dispose(),f.dispose()}}const Vp=new an,Wp=new ir(1,1),Xp=new wp(1),qp=new dp,Yp=new wm,$p=new yp,cf=[],uf=[],hf=new Float32Array(16),ff=new Float32Array(9),df=new Float32Array(4);function hr(i,e,t){const n=i[0];if(n<=0||n>0)return i;const s=e*t;let r=cf[s];if(r===void 0&&(r=new Float32Array(s),cf[s]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,i[o].toArray(r,a)}return r}function Vt(i,e){if(i.length!==e.length)return!1;for(let t=0,n=i.length;t<n;t++)if(i[t]!==e[t])return!1;return!0}function Wt(i,e){for(let t=0,n=e.length;t<n;t++)i[t]=e[t]}function $a(i,e){let t=uf[e];t===void 0&&(t=new Int32Array(e),uf[e]=t);for(let n=0;n!==e;++n)t[n]=i.allocateTextureUnit();return t}function Fx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1f(this.addr,e),t[0]=e)}function kx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2fv(this.addr,e),Wt(t,e)}}function Bx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(i.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Vt(t,e))return;i.uniform3fv(this.addr,e),Wt(t,e)}}function zx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4fv(this.addr,e),Wt(t,e)}}function Gx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix2fv(this.addr,!1,e),Wt(t,e)}else{if(Vt(t,n))return;df.set(n),i.uniformMatrix2fv(this.addr,!1,df),Wt(t,n)}}function Hx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix3fv(this.addr,!1,e),Wt(t,e)}else{if(Vt(t,n))return;ff.set(n),i.uniformMatrix3fv(this.addr,!1,ff),Wt(t,n)}}function Vx(i,e){const t=this.cache,n=e.elements;if(n===void 0){if(Vt(t,e))return;i.uniformMatrix4fv(this.addr,!1,e),Wt(t,e)}else{if(Vt(t,n))return;hf.set(n),i.uniformMatrix4fv(this.addr,!1,hf),Wt(t,n)}}function Wx(i,e){const t=this.cache;t[0]!==e&&(i.uniform1i(this.addr,e),t[0]=e)}function Xx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2iv(this.addr,e),Wt(t,e)}}function qx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3iv(this.addr,e),Wt(t,e)}}function Yx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4iv(this.addr,e),Wt(t,e)}}function $x(i,e){const t=this.cache;t[0]!==e&&(i.uniform1ui(this.addr,e),t[0]=e)}function Kx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(i.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Vt(t,e))return;i.uniform2uiv(this.addr,e),Wt(t,e)}}function Zx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(i.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Vt(t,e))return;i.uniform3uiv(this.addr,e),Wt(t,e)}}function Jx(i,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(i.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Vt(t,e))return;i.uniform4uiv(this.addr,e),Wt(t,e)}}function Ka(i){return i.version===0&&(i.compareFunction=lp,i.needsUpdate=!0),i}function Qx(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?r=Ka(Wp):r=Vp,t.setTexture2D(e||r,s)}function jx(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture3D(e||Yp,s)}function eM(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_CUBE_SHADOW?r=Ka(Xp):r=$p,t.setTextureCube(e||r,s)}function tM(i,e,t){const n=this.cache,s=t.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),t.setTexture2DArray(e||qp,s)}function nM(i){switch(i){case 5126:return Fx;case 35664:return kx;case 35665:return Bx;case 35666:return zx;case 35674:return Gx;case 35675:return Hx;case 35676:return Vx;case 5124:case 35670:return Wx;case 35667:case 35671:return Xx;case 35668:case 35672:return qx;case 35669:case 35673:return Yx;case 5125:return $x;case 36294:return Kx;case 36295:return Zx;case 36296:return Jx;case 35678:case 36198:case 36298:case 36306:case 35682:return Qx;case 35679:case 36299:case 36307:return jx;case 35680:case 36300:case 36308:case 36293:return eM;case 36289:case 36303:case 36311:case 36292:return tM}}function iM(i,e){i.uniform1fv(this.addr,e)}function sM(i,e){const t=hr(e,this.size,2);i.uniform2fv(this.addr,t)}function rM(i,e){const t=hr(e,this.size,3);i.uniform3fv(this.addr,t)}function oM(i,e){const t=hr(e,this.size,4);i.uniform4fv(this.addr,t)}function aM(i,e){const t=hr(e,this.size,4);i.uniformMatrix2fv(this.addr,!1,t)}function lM(i,e){const t=hr(e,this.size,9);i.uniformMatrix3fv(this.addr,!1,t)}function cM(i,e){const t=hr(e,this.size,16);i.uniformMatrix4fv(this.addr,!1,t)}function uM(i,e){i.uniform1iv(this.addr,e)}function hM(i,e){i.uniform2iv(this.addr,e)}function fM(i,e){i.uniform3iv(this.addr,e)}function dM(i,e){i.uniform4iv(this.addr,e)}function pM(i,e){i.uniform1uiv(this.addr,e)}function mM(i,e){i.uniform2uiv(this.addr,e)}function gM(i,e){i.uniform3uiv(this.addr,e)}function _M(i,e){i.uniform4uiv(this.addr,e)}function vM(i,e,t){const n=this.cache,s=e.length,r=$a(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Wt(n,r));let o;this.type===i.SAMPLER_2D_SHADOW?o=Ka(Wp):o=Vp;for(let a=0;a!==s;++a)t.setTexture2D(e[a]||o,r[a])}function xM(i,e,t){const n=this.cache,s=e.length,r=$a(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Wt(n,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||Yp,r[o])}function MM(i,e,t){const n=this.cache,s=e.length,r=$a(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Wt(n,r));let o;this.type===i.SAMPLER_CUBE_SHADOW?o=Ka(Xp):o=$p;for(let a=0;a!==s;++a)t.setTextureCube(e[a]||o,r[a])}function SM(i,e,t){const n=this.cache,s=e.length,r=$a(t,s);Vt(n,r)||(i.uniform1iv(this.addr,r),Wt(n,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||qp,r[o])}function yM(i){switch(i){case 5126:return iM;case 35664:return sM;case 35665:return rM;case 35666:return oM;case 35674:return aM;case 35675:return lM;case 35676:return cM;case 5124:case 35670:return uM;case 35667:case 35671:return hM;case 35668:case 35672:return fM;case 35669:case 35673:return dM;case 5125:return pM;case 36294:return mM;case 36295:return gM;case 36296:return _M;case 35678:case 36198:case 36298:case 36306:case 35682:return vM;case 35679:case 36299:case 36307:return xM;case 35680:case 36300:case 36308:case 36293:return MM;case 36289:case 36303:case 36311:case 36292:return SM}}class wM{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=nM(t.type)}}class bM{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=yM(t.type)}}class EM{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const s=this.seq;for(let r=0,o=s.length;r!==o;++r){const a=s[r];a.setValue(e,t[a.id],n)}}}const Ol=/(\w+)(\])?(\[|\.)?/g;function pf(i,e){i.seq.push(e),i.map[e.id]=e}function TM(i,e,t){const n=i.name,s=n.length;for(Ol.lastIndex=0;;){const r=Ol.exec(n),o=Ol.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){pf(t,c===void 0?new wM(a,i,e):new bM(a,i,e));break}else{let f=t.map[a];f===void 0&&(f=new EM(a),pf(t,f)),t=f}}}class ba{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let o=0;o<n;++o){const a=e.getActiveUniform(t,o),l=e.getUniformLocation(t,a.name);TM(a,l,this)}const s=[],r=[];for(const o of this.seq)o.type===e.SAMPLER_2D_SHADOW||o.type===e.SAMPLER_CUBE_SHADOW||o.type===e.SAMPLER_2D_ARRAY_SHADOW?s.push(o):r.push(o);s.length>0&&(this.seq=s.concat(r))}setValue(e,t,n,s){const r=this.map[t];r!==void 0&&r.setValue(e,n,s)}setOptional(e,t,n){const s=t[n];s!==void 0&&this.setValue(e,n,s)}static upload(e,t,n,s){for(let r=0,o=t.length;r!==o;++r){const a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){const n=[];for(let s=0,r=e.length;s!==r;++s){const o=e[s];o.id in t&&n.push(o)}return n}}function mf(i,e,t){const n=i.createShader(e);return i.shaderSource(n,t),i.compileShader(n),n}const AM=37297;let RM=0;function CM(i,e){const t=i.split(`
`),n=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){const a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}const gf=new nt;function PM(i){ft._getMatrix(gf,ft.workingColorSpace,i);const e=`mat3( ${gf.elements.map(t=>t.toFixed(4))} )`;switch(ft.getTransfer(i)){case La:return[e,"LinearTransferOETF"];case xt:return[e,"sRGBTransferOETF"];default:return tt("WebGLProgram: Unsupported color space: ",i),[e,"LinearTransferOETF"]}}function _f(i,e,t){const n=i.getShaderParameter(e,i.COMPILE_STATUS),r=(i.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";const o=/ERROR: 0:(\d+)/.exec(r);if(o){const a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+CM(i.getShaderSource(e),a)}else return r}function LM(i,e){const t=PM(e);return[`vec4 ${i}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const IM={[Eu]:"Linear",[Tu]:"Reinhard",[Au]:"Cineon",[Ga]:"ACESFilmic",[Cu]:"AgX",[Pu]:"Neutral",[Ru]:"Custom"};function DM(i,e){const t=IM[e];return t===void 0?(tt("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+i+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+i+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const $o=new D;function NM(){ft.getLuminanceCoefficients($o);const i=$o.x.toFixed(4),e=$o.y.toFixed(4),t=$o.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function UM(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ur).join(`
`)}function OM(i){const e=[];for(const t in i){const n=i[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function FM(i,e){const t={},n=i.getProgramParameter(e,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){const r=i.getActiveAttrib(e,s),o=r.name;let a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:i.getAttribLocation(e,o),locationSize:a}}return t}function Ur(i){return i!==""}function vf(i,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return i.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function xf(i,e){return i.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const kM=/^[ \t]*#include +<([\w\d./]+)>/gm;function cu(i){return i.replace(kM,BM)}function BM(i,e){const t=lt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return cu(t)}const zM=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Mf(i){return i.replace(zM,GM)}function GM(i,e,t,n){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function Sf(i){let e=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?e+=`
#define HIGH_PRECISION`:i.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}const HM={[xa]:"SHADOWMAP_TYPE_PCF",[Ks]:"SHADOWMAP_TYPE_VSM"};function VM(i){return HM[i.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const WM={[Zr]:"ENVMAP_MODE_REFRACTION"};function XM(i){return i.envMap===!1?"ENVMAP_MODE_REFLECTION":WM[i.envMapMode]||"ENVMAP_MODE_REFLECTION"}const qM={[bu]:"ENVMAP_BLENDING_MULTIPLY",[tm]:"ENVMAP_BLENDING_MIX",[nm]:"ENVMAP_BLENDING_ADD"};function YM(i){return i.envMap===!1?"ENVMAP_BLENDING_NONE":qM[i.combine]||"ENVMAP_BLENDING_NONE"}function $M(i,e,t,n){const s=i.getContext(),r=t.defines;let o=t.vertexShader,a=t.fragmentShader;const l=VM(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",u=XM(t),f=YM(t),d=UM(t),h=OM(r),g=s.createProgram();let v,p,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(v=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,h].filter(Ur).join(`
`),v.length>0&&(v+=`
`),p=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,h].filter(Ur).join(`
`),p.length>0&&(p+=`
`)):(v=[Sf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,h,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ur).join(`
`),p=[Sf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,h,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+u:"",t.envMap?"#define "+f:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==vi?"#define TONE_MAPPING":"",t.toneMapping!==vi?lt.tonemapping_pars_fragment:"",t.toneMapping!==vi?DM("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",lt.colorspace_pars_fragment,LM("linearToOutputTexel",t.outputColorSpace),NM(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ur).join(`
`)),o=cu(o),o=vf(o,t),o=xf(o,t),a=cu(a),a=vf(a,t),a=xf(a,t),o=Mf(o),a=Mf(a),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,v=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+v,p=["#define varying in",t.glslVersion===Sh?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Sh?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);const x=m+v+o,M=m+p+a,_=mf(s,s.VERTEX_SHADER,x),w=mf(s,s.FRAGMENT_SHADER,M);s.attachShader(g,_),s.attachShader(g,w),t.index0AttributeName!==void 0?s.bindAttribLocation(g,0,t.index0AttributeName):t.hasPositionAttribute===!0&&s.bindAttribLocation(g,0,"position"),s.linkProgram(g);function b(T){if(i.debug.checkShaderErrors){const I=s.getProgramInfoLog(g)||"",k=s.getShaderInfoLog(_)||"",P=s.getShaderInfoLog(w)||"",A=I.trim(),O=k.trim(),z=P.trim();let H=!0,ne=!0;if(s.getProgramParameter(g,s.LINK_STATUS)===!1)if(H=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,g,_,w);else{const q=_f(s,_,"vertex"),j=_f(s,w,"fragment");gt("WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(g,s.VALIDATE_STATUS)+`

Material Name: `+T.name+`
Material Type: `+T.type+`

Program Info Log: `+A+`
`+q+`
`+j)}else A!==""?tt("WebGLProgram: Program Info Log:",A):(O===""||z==="")&&(ne=!1);ne&&(T.diagnostics={runnable:H,programLog:A,vertexShader:{log:O,prefix:v},fragmentShader:{log:z,prefix:p}})}s.deleteShader(_),s.deleteShader(w),S=new ba(s,g),y=FM(s,g)}let S;this.getUniforms=function(){return S===void 0&&b(this),S};let y;this.getAttributes=function(){return y===void 0&&b(this),y};let L=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return L===!1&&(L=s.getProgramParameter(g,AM)),L},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(g),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=RM++,this.cacheKey=e,this.usedTimes=1,this.program=g,this.vertexShader=_,this.fragmentShader=w,this}let KM=0;class ZM{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){const s=this._getShaderCacheForMaterial(e);return s.has(t)===!1&&(s.add(t),t.usedTimes++),s.has(n)===!1&&(s.add(n),n.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new JM(e),t.set(e,n)),n}}class JM{constructor(e){this.id=KM++,this.code=e,this.usedTimes=0}}function QM(i){return i===ds||i===Aa||i===Ra}function jM(i,e,t,n,s,r){const o=new Bu,a=new ZM,l=new Set,c=[],u=new Map,f=n.logarithmicDepthBuffer,d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function h(S){return l.add(S),S===0?"uv":`uv${S}`}function g(S,y,L,T,I,k){const P=T.fog,A=I.geometry,O=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?T.environment:null,z=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap,H=e.get(S.envMap||O,z),ne=d[S.type];let q=n.precision;S.precision!==null&&(q=n.getMaxPrecision(S.precision),q!==S.precision&&tt("WebGLProgram.getParameters:",S.precision,"not supported, using",q,"instead."));const j=A.morphAttributes.position||A.morphAttributes.normal||A.morphAttributes.color,ie=j!==void 0?j.length:0;let _e=0;A.morphAttributes.position!==void 0&&(_e=1),A.morphAttributes.normal!==void 0&&(_e=2),A.morphAttributes.color!==void 0&&(_e=3);let Re,J,Y,se;if(ne){const ke=ei[ne];Re=ke.vertexShader,J=ke.fragmentShader}else{Re=S.vertexShader,J=S.fragmentShader;const ke=a.getVertexShaderStage(S),St=a.getFragmentShaderStage(S);a.update(S,ke,St),Y=ke.id,se=St.id}const C=i.getRenderTarget(),F=i.state.buffers.depth.getReversed(),$=I.isInstancedMesh===!0,Ae=I.isBatchedMesh===!0,ye=!!S.map,Ve=!!S.matcap,Fe=!!H,oe=Fe&&H.isPMREMTexture===!0,Me=!!S.aoMap,ve=!!S.lightMap,Oe=!!S.bumpMap&&S.wireframe===!1,Ee=!!S.normalMap,ae=!!S.displacementMap,ue=!!S.emissiveMap,ze=!!S.metalnessMap,qe=!!S.roughnessMap,st=S.anisotropy>0,W=S.clearcoat>0,bt=S.diffuseRoughness>0,rt=S.dispersion>0,ee=S.retroreflectivity>0,he=S.iridescence>0,Qe=S.sheen>0,He=S.transmission>0,et=st&&!!S.anisotropyMap,U=W&&!!S.clearcoatMap,E=W&&!!S.clearcoatNormalMap,K=W&&!!S.clearcoatRoughnessMap,xe=bt&&!!S.diffuseRoughnessMap,fe=he&&!!S.iridescenceMap,Ce=he&&!!S.iridescenceThicknessMap,Ne=Qe&&!!S.sheenColorMap,le=Qe&&!!S.sheenRoughnessMap,ce=!!S.specularMap,Le=!!S.specularColorMap,B=!!S.specularIntensityMap,de=He&&!!S.transmissionMap,re=He&&!!S.thicknessMap,Ie=!!S.gradientMap,Te=!!S.alphaMap,Pe=S.alphaTest>0,Je=!!S.alphaHash,at=!!S.extensions;let we=vi;S.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(we=i.toneMapping);const je=oe?H.isCompressedCubeTexture?H.image[0].mipmaps:H.mipmaps:null,ot={shaderID:ne,shaderType:S.type,shaderName:S.name,vertexShader:Re,fragmentShader:J,defines:S.defines,customVertexShaderID:Y,customFragmentShaderID:se,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:q,batching:Ae,batchingColor:Ae&&I._colorsTexture!==null,instancing:$,instancingColor:$&&I.instanceColor!==null,instancingMorph:$&&I.morphTexture!==null,outputColorSpace:C===null?i.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:ft.workingColorSpace,alphaToCoverage:!!S.alphaToCoverage,map:ye,matcap:Ve,envMap:Fe,envMapMode:Fe&&H.mapping,envMapPMREM:oe,envMapMaxLod:oe?je.length-1:null,envMapSize:oe?je[0].width:null,aoMap:Me,lightMap:ve,bumpMap:Oe,normalMap:Ee,displacementMap:ae,emissiveMap:ue,normalMapObjectSpace:Ee&&S.normalMapType===rm,normalMapTangentSpace:Ee&&S.normalMapType===Ca,packedNormalMap:Ee&&S.normalMapType===Ca&&QM(S.normalMap.format),metalnessMap:ze,roughnessMap:qe,anisotropy:st,anisotropyMap:et,clearcoat:W,clearcoatMap:U,clearcoatNormalMap:E,clearcoatRoughnessMap:K,diffuseRoughness:bt,diffuseRoughnessMap:xe,dispersion:rt,retroreflection:ee,iridescence:he,iridescenceMap:fe,iridescenceThicknessMap:Ce,sheen:Qe,sheenColorMap:Ne,sheenRoughnessMap:le,specularMap:ce,specularColorMap:Le,specularIntensityMap:B,transmission:He,transmissionMap:de,thicknessMap:re,gradientMap:Ie,opaque:S.transparent===!1&&S.blending===Gr&&S.alphaToCoverage===!1,alphaMap:Te,alphaTest:Pe,alphaHash:Je,combine:S.combine,mapUv:ye&&h(S.map.channel),aoMapUv:Me&&h(S.aoMap.channel),lightMapUv:ve&&h(S.lightMap.channel),bumpMapUv:Oe&&h(S.bumpMap.channel),normalMapUv:Ee&&h(S.normalMap.channel),displacementMapUv:ae&&h(S.displacementMap.channel),emissiveMapUv:ue&&h(S.emissiveMap.channel),metalnessMapUv:ze&&h(S.metalnessMap.channel),roughnessMapUv:qe&&h(S.roughnessMap.channel),anisotropyMapUv:et&&h(S.anisotropyMap.channel),clearcoatMapUv:U&&h(S.clearcoatMap.channel),clearcoatNormalMapUv:E&&h(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:K&&h(S.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:xe&&h(S.diffuseRoughnessMap.channel),iridescenceMapUv:fe&&h(S.iridescenceMap.channel),iridescenceThicknessMapUv:Ce&&h(S.iridescenceThicknessMap.channel),sheenColorMapUv:Ne&&h(S.sheenColorMap.channel),sheenRoughnessMapUv:le&&h(S.sheenRoughnessMap.channel),specularMapUv:ce&&h(S.specularMap.channel),specularColorMapUv:Le&&h(S.specularColorMap.channel),specularIntensityMapUv:B&&h(S.specularIntensityMap.channel),transmissionMapUv:de&&h(S.transmissionMap.channel),thicknessMapUv:re&&h(S.thicknessMap.channel),alphaMapUv:Te&&h(S.alphaMap.channel),vertexTangents:!!A.attributes.tangent&&(Ee||st),vertexNormals:!!A.attributes.normal,vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!A.attributes.color&&A.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!A.attributes.uv&&(ye||Te),fog:!!P,useFog:S.fog===!0,fogExp2:!!P&&P.isFogExp2,flatShading:S.wireframe===!1&&(S.flatShading===!0||A.attributes.normal===void 0&&Ee===!1&&(S.isMeshLambertMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isMeshPhysicalMaterial)),sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:f,reversedDepthBuffer:F,skinning:I.isSkinnedMesh===!0,hasPositionAttribute:A.attributes.position!==void 0,morphTargets:A.morphAttributes.position!==void 0,morphNormals:A.morphAttributes.normal!==void 0,morphColors:A.morphAttributes.color!==void 0,morphTargetsCount:ie,morphTextureStride:_e,numSunLights:y.sun.length,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numSunLightShadows:y.sunShadowMap.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numLightProbeGrids:k.filter(ke=>ke.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:S.dithering,shadowMapEnabled:i.shadowMap.enabled&&L.length>0,shadowMapType:i.shadowMap.type,toneMapping:we,decodeVideoTexture:ye&&S.map.isVideoTexture===!0&&ft.getTransfer(S.map.colorSpace)===xt,decodeVideoTextureEmissive:ue&&S.emissiveMap.isVideoTexture===!0&&ft.getTransfer(S.emissiveMap.colorSpace)===xt,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===_n,flipSided:S.side===hn,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:at&&S.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(at&&S.extensions.multiDraw===!0||Ae)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return ot.vertexUv1s=l.has(1),ot.vertexUv2s=l.has(2),ot.vertexUv3s=l.has(3),l.clear(),ot}function v(S){const y=[];if(S.shaderID?y.push(S.shaderID):(y.push(S.customVertexShaderID),y.push(S.customFragmentShaderID)),S.defines!==void 0)for(const L in S.defines)y.push(L),y.push(S.defines[L]);return S.isRawShaderMaterial===!1&&(p(y,S),m(y,S),y.push(i.outputColorSpace)),y.push(S.customProgramCacheKey),y.join()}function p(S,y){S.push(y.precision),S.push(y.outputColorSpace),S.push(y.envMapMode),S.push(y.envMapPMREM),S.push(y.envMapMaxLod),S.push(y.envMapSize),S.push(y.mapUv),S.push(y.alphaMapUv),S.push(y.lightMapUv),S.push(y.aoMapUv),S.push(y.bumpMapUv),S.push(y.normalMapUv),S.push(y.displacementMapUv),S.push(y.emissiveMapUv),S.push(y.metalnessMapUv),S.push(y.roughnessMapUv),S.push(y.anisotropyMapUv),S.push(y.clearcoatMapUv),S.push(y.clearcoatNormalMapUv),S.push(y.clearcoatRoughnessMapUv),S.push(y.diffuseRoughnessMapUv),S.push(y.iridescenceMapUv),S.push(y.iridescenceThicknessMapUv),S.push(y.sheenColorMapUv),S.push(y.sheenRoughnessMapUv),S.push(y.specularMapUv),S.push(y.specularColorMapUv),S.push(y.specularIntensityMapUv),S.push(y.transmissionMapUv),S.push(y.thicknessMapUv),S.push(y.combine),S.push(y.fogExp2),S.push(y.sizeAttenuation),S.push(y.morphTargetsCount),S.push(y.numSunLights),S.push(y.numDirLights),S.push(y.numPointLights),S.push(y.numSpotLights),S.push(y.numSpotLightMaps),S.push(y.numHemiLights),S.push(y.numRectAreaLights),S.push(y.numSunLightShadows),S.push(y.numDirLightShadows),S.push(y.numPointLightShadows),S.push(y.numSpotLightShadows),S.push(y.numSpotLightShadowsWithMaps),S.push(y.numLightProbes),S.push(y.numLightProbeGrids),S.push(y.shadowMapType),S.push(y.toneMapping),S.push(y.numClippingPlanes),S.push(y.numClipIntersection),S.push(y.depthPacking)}function m(S,y){o.disableAll(),y.instancing&&o.enable(0),y.instancingColor&&o.enable(1),y.instancingMorph&&o.enable(2),y.matcap&&o.enable(3),y.envMap&&o.enable(4),y.normalMapObjectSpace&&o.enable(5),y.normalMapTangentSpace&&o.enable(6),y.clearcoat&&o.enable(7),y.iridescence&&o.enable(8),y.alphaTest&&o.enable(9),y.vertexColors&&o.enable(10),y.vertexAlphas&&o.enable(11),y.vertexUv1s&&o.enable(12),y.vertexUv2s&&o.enable(13),y.vertexUv3s&&o.enable(14),y.vertexTangents&&o.enable(15),y.anisotropy&&o.enable(16),y.alphaHash&&o.enable(17),y.batching&&o.enable(18),y.dispersion&&o.enable(19),y.retroreflection&&o.enable(24),y.diffuseRoughness&&o.enable(25),y.batchingColor&&o.enable(20),y.gradientMap&&o.enable(21),y.packedNormalMap&&o.enable(22),y.vertexNormals&&o.enable(23),S.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reversedDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),y.numLightProbeGrids>0&&o.enable(22),y.hasPositionAttribute&&o.enable(23),S.push(o.mask)}function x(S){const y=d[S.type];let L;if(y){const T=ei[y];L=so.clone(T.uniforms)}else L=S.uniforms;return L}function M(S,y){let L=u.get(y);return L!==void 0?++L.usedTimes:(L=new $M(i,y,S,s),c.push(L),u.set(y,L)),L}function _(S){if(--S.usedTimes===0){const y=c.indexOf(S);c[y]=c[c.length-1],c.pop(),u.delete(S.cacheKey),S.destroy()}}function w(S){a.remove(S)}function b(){a.dispose()}return{getParameters:g,getProgramCacheKey:v,getUniforms:x,acquireProgram:M,releaseProgram:_,releaseShaderCache:w,programs:c,dispose:b}}function eS(){let i=new WeakMap;function e(o){return i.has(o)}function t(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,l){i.get(o)[a]=l}function r(){i=new WeakMap}return{has:e,get:t,remove:n,update:s,dispose:r}}function tS(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.material.id!==e.material.id?i.material.id-e.material.id:i.materialVariant!==e.materialVariant?i.materialVariant-e.materialVariant:i.z!==e.z?i.z-e.z:i.id-e.id}function yf(i,e){return i.groupOrder!==e.groupOrder?i.groupOrder-e.groupOrder:i.renderOrder!==e.renderOrder?i.renderOrder-e.renderOrder:i.z!==e.z?e.z-i.z:i.id-e.id}function wf(){const i=[];let e=0;const t=[],n=[],s=[];function r(){e=0,t.length=0,n.length=0,s.length=0}function o(d){let h=0;return d.isInstancedMesh&&(h+=2),d.isSkinnedMesh&&(h+=1),h}function a(d,h,g,v,p,m){let x=i[e];return x===void 0?(x={id:d.id,object:d,geometry:h,material:g,materialVariant:o(d),groupOrder:v,renderOrder:d.renderOrder,z:p,group:m},i[e]=x):(x.id=d.id,x.object=d,x.geometry=h,x.material=g,x.materialVariant=o(d),x.groupOrder=v,x.renderOrder=d.renderOrder,x.z=p,x.group=m),e++,x}function l(d,h,g,v,p,m,x){x.reversedDepth===!0&&(p=-p);const M=a(d,h,g,v,p,m);g.transmission>0?n.push(M):g.transparent===!0?s.push(M):t.push(M)}function c(d,h,g,v,p,m){const x=a(d,h,g,v,p,m);g.transmission>0?n.unshift(x):g.transparent===!0?s.unshift(x):t.unshift(x)}function u(d,h){t.length>1&&t.sort(d||tS),n.length>1&&n.sort(h||yf),s.length>1&&s.sort(h||yf)}function f(){for(let d=e,h=i.length;d<h;d++){const g=i[d];if(g.id===null)break;g.id=null,g.object=null,g.geometry=null,g.material=null,g.group=null}}return{opaque:t,transmissive:n,transparent:s,init:r,push:l,unshift:c,finish:f,sort:u}}function nS(){let i=new WeakMap;function e(n,s){const r=i.get(n);let o;return r===void 0?(o=new wf,i.set(n,[o])):s>=r.length?(o=new wf,r.push(o)):o=r[s],o}function t(){i=new WeakMap}return{get:e,dispose:t}}function iS(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new D,color:new Xe};break;case"SpotLight":t={position:new D,direction:new D,color:new Xe,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new D,color:new Xe,distance:0,decay:0};break;case"HemisphereLight":t={direction:new D,skyColor:new Xe,groundColor:new Xe};break;case"RectAreaLight":t={color:new Xe,position:new D,halfWidth:new D,halfHeight:new D};break}return i[e.id]=t,t}}}function sS(){const i={};return{get:function(e){if(i[e.id]!==void 0)return i[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new me};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new me};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new me,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[e.id]=t,t}}}let rS=0;function oS(i,e){return(e.castShadow?2:0)-(i.castShadow?2:0)+(e.map?1:0)-(i.map?1:0)}function aS(i){const e=new iS,t=sS(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new D);const s=new D,r=new Mt,o=new Mt;function a(c){let u=0,f=0,d=0;for(let k=0;k<9;k++)n.probe[k].set(0,0,0);let h=0,g=0,v=0,p=0,m=0,x=0,M=0,_=0,w=0,b=0,S=0,y=0,L=0,T=0;c.sort(oS);for(let k=0,P=c.length;k<P;k++){const A=c[k],O=A.color,z=A.intensity,H=A.distance;let ne=null;if(A.shadow&&A.shadow.map&&(A.shadow.map.texture.format===ds?ne=A.shadow.map.texture:ne=A.shadow.map.depthTexture||A.shadow.map.texture),A.isAmbientLight)u+=O.r*z,f+=O.g*z,d+=O.b*z;else if(A.isLightProbe){for(let q=0;q<9;q++)n.probe[q].addScaledVector(A.sh.coefficients[q],z);T++}else if(A.isSunLight){const q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){const j=A.shadow,ie=t.get(A);ie.shadowIntensity=j.intensity,ie.shadowBias=j.bias,ie.shadowNormalBias=j.normalBias,ie.shadowRadius=j.radius,ie.shadowMapSize.copy(j.mapSize).multiply(j.getFrameExtents()),n.sunShadow[g]=ie,n.sunShadowMap[g]=ne;const _e=j.getViewportCount();for(let Re=0;Re<_e;Re++)n.sunShadowMatrix[v+Re]=j.getMatrix(Re),n.sunShadowCascade[v+Re]=j._cascadeData[Re];v+=_e,g++}n.sun[h]=q,h++}else if(A.isDirectionalLight){const q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),A.castShadow){const j=A.shadow,ie=t.get(A);ie.shadowIntensity=j.intensity,ie.shadowBias=j.bias,ie.shadowNormalBias=j.normalBias,ie.shadowRadius=j.radius,ie.shadowMapSize=j.mapSize,n.directionalShadow[p]=ie,n.directionalShadowMap[p]=ne,n.directionalShadowMatrix[p]=A.shadow.matrix,w++}n.directional[p]=q,p++}else if(A.isSpotLight){const q=e.get(A);q.position.setFromMatrixPosition(A.matrixWorld),q.color.copy(O).multiplyScalar(z),q.distance=H,q.coneCos=Math.cos(A.angle),q.penumbraCos=Math.cos(A.angle*(1-A.penumbra)),q.decay=A.decay,n.spot[x]=q;const j=A.shadow;if(A.map&&(n.spotLightMap[y]=A.map,y++,j.updateMatrices(A),A.castShadow&&L++),n.spotLightMatrix[x]=j.matrix,A.castShadow){const ie=t.get(A);ie.shadowIntensity=j.intensity,ie.shadowBias=j.bias,ie.shadowNormalBias=j.normalBias,ie.shadowRadius=j.radius,ie.shadowMapSize=j.mapSize,n.spotShadow[x]=ie,n.spotShadowMap[x]=ne,S++}x++}else if(A.isRectAreaLight){const q=e.get(A);q.color.copy(O).multiplyScalar(z),q.halfWidth.set(A.width*.5,0,0),q.halfHeight.set(0,A.height*.5,0),n.rectArea[M]=q,M++}else if(A.isPointLight){const q=e.get(A);if(q.color.copy(A.color).multiplyScalar(A.intensity),q.distance=A.distance,q.decay=A.decay,A.castShadow){const j=A.shadow,ie=t.get(A);ie.shadowIntensity=j.intensity,ie.shadowBias=j.bias,ie.shadowNormalBias=j.normalBias,ie.shadowRadius=j.radius,ie.shadowMapSize=j.mapSize,ie.shadowCameraNear=j.camera.near,ie.shadowCameraFar=j.camera.far,n.pointShadow[m]=ie,n.pointShadowMap[m]=ne,n.pointShadowMatrix[m]=A.shadow.matrix,b++}n.point[m]=q,m++}else if(A.isHemisphereLight){const q=e.get(A);q.skyColor.copy(A.color).multiplyScalar(z),q.groundColor.copy(A.groundColor).multiplyScalar(z),n.hemi[_]=q,_++}}M>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Be.LTC_FLOAT_1,n.rectAreaLTC2=Be.LTC_FLOAT_2):(n.rectAreaLTC1=Be.LTC_HALF_1,n.rectAreaLTC2=Be.LTC_HALF_2)),n.ambient[0]=u,n.ambient[1]=f,n.ambient[2]=d;const I=n.hash;(I.sunLength!==h||I.directionalLength!==p||I.pointLength!==m||I.spotLength!==x||I.rectAreaLength!==M||I.hemiLength!==_||I.numSunShadows!==g||I.numDirectionalShadows!==w||I.numPointShadows!==b||I.numSpotShadows!==S||I.numSpotMaps!==y||I.numLightProbes!==T)&&(n.sun.length=h,n.directional.length=p,n.spot.length=x,n.rectArea.length=M,n.point.length=m,n.hemi.length=_,n.sunShadow.length=g,n.sunShadowMap.length=g,n.sunShadowMatrix.length=v,n.sunShadowCascade.length=v,n.directionalShadow.length=w,n.directionalShadowMap.length=w,n.directionalShadowMatrix.length=w,n.pointShadow.length=b,n.pointShadowMap.length=b,n.pointShadowMatrix.length=b,n.spotShadow.length=S,n.spotShadowMap.length=S,n.spotLightMatrix.length=S+y-L,n.spotLightMap.length=y,n.numSpotLightShadowsWithMaps=L,n.numLightProbes=T,I.sunLength=h,I.directionalLength=p,I.pointLength=m,I.spotLength=x,I.rectAreaLength=M,I.hemiLength=_,I.numSunShadows=g,I.numDirectionalShadows=w,I.numPointShadows=b,I.numSpotShadows=S,I.numSpotMaps=y,I.numLightProbes=T,n.version=rS++)}function l(c,u){let f=0,d=0,h=0,g=0,v=0,p=0;const m=u.matrixWorldInverse;for(let x=0,M=c.length;x<M;x++){const _=c[x];if(_.isSunLight){const w=n.sun[f];w.direction.setFromMatrixPosition(_.matrixWorld),w.direction.transformDirection(m),f++}else if(_.isDirectionalLight){const w=n.directional[d];w.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(m),d++}else if(_.isSpotLight){const w=n.spot[g];w.position.setFromMatrixPosition(_.matrixWorld),w.position.applyMatrix4(m),w.direction.setFromMatrixPosition(_.matrixWorld),s.setFromMatrixPosition(_.target.matrixWorld),w.direction.sub(s),w.direction.transformDirection(m),g++}else if(_.isRectAreaLight){const w=n.rectArea[v];w.position.setFromMatrixPosition(_.matrixWorld),w.position.applyMatrix4(m),o.identity(),r.copy(_.matrixWorld),r.premultiply(m),o.extractRotation(r),w.halfWidth.set(_.width*.5,0,0),w.halfHeight.set(0,_.height*.5,0),w.halfWidth.applyMatrix4(o),w.halfHeight.applyMatrix4(o),v++}else if(_.isPointLight){const w=n.point[h];w.position.setFromMatrixPosition(_.matrixWorld),w.position.applyMatrix4(m),h++}else if(_.isHemisphereLight){const w=n.hemi[p];w.direction.setFromMatrixPosition(_.matrixWorld),w.direction.transformDirection(m),p++}}}return{setup:a,setupView:l,state:n}}function bf(i){const e=new aS(i),t=[],n=[],s=[];function r(f){u.camera=f,t.length=0,n.length=0,s.length=0}function o(f){f.isLightProbeGrid?s.push(f):t.push(f)}function a(f){n.push(f)}function l(){e.setup(t),s.sort((f,d)=>f.priority-d.priority||f.id-d.id)}function c(f){e.setupView(t,f)}const u={lightsArray:t,shadowsArray:n,lightProbeGridArray:s,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:u,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function lS(i){let e=new WeakMap;function t(s,r=0){const o=e.get(s);let a;return o===void 0?(a=new bf(i),e.set(s,[a])):r>=o.length?(a=new bf(i),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}const cS=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,uS=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,hS=[new D(1,0,0),new D(-1,0,0),new D(0,1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1)],fS=[new D(0,-1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1),new D(0,-1,0),new D(0,-1,0)],Ef=new Mt,br=new D,Fl=new D;function dS(i,e,t){let n=new jr;const s=new me,r=new me,o=new Lt,a=new yg,l=new wg,c={},u=t.maxTextureSize,f={[fs]:hn,[hn]:fs,[_n]:_n},d=new Cn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new me},radius:{value:4}},vertexShader:cS,fragmentShader:uS}),h=d.clone();h.defines.HORIZONTAL_PASS=1;const g=new Ht;g.setAttribute("position",new ii(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const v=new pe(g,d),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=xa;let m=this.type;this.render=function(b,S,y){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||b.length===0)return;this.type===O0&&(tt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=xa);const L=i.getRenderTarget(),T=i.getActiveCubeFace(),I=i.getActiveMipmapLevel(),k=i.state;k.setBlending(cs),k.buffers.depth.getReversed()===!0?k.buffers.color.setClear(0,0,0,0):k.buffers.color.setClear(1,1,1,1),k.buffers.depth.setTest(!0),k.setScissorTest(!1);const P=m!==this.type;P&&S.traverse(function(A){A.material&&(Array.isArray(A.material)?A.material.forEach(O=>O.needsUpdate=!0):A.material.needsUpdate=!0)});for(let A=0,O=b.length;A<O;A++){const z=b[A],H=z.shadow;if(H===void 0){tt("WebGLShadowMap:",z,"has no shadow.");continue}if(H.autoUpdate===!1&&H.needsUpdate===!1)continue;s.copy(H.mapSize);const ne=H.getFrameExtents();s.multiply(ne),r.copy(H.mapSize),(s.x>u||s.y>u)&&(s.x>u&&(r.x=Math.floor(u/ne.x),s.x=r.x*ne.x,H.mapSize.x=r.x),s.y>u&&(r.y=Math.floor(u/ne.y),s.y=r.y*ne.y,H.mapSize.y=r.y));const q=i.state.buffers.depth.getReversed();if(H.camera._reversedDepth=q,H.map===null||P===!0){if(H.map!==null&&(H.map.depthTexture!==null&&(H.map.depthTexture.dispose(),H.map.depthTexture=null),H.map.dispose()),this.type===Ks){if(z.isPointLight){tt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}H.map=new dn(s.x,s.y,{format:ds,type:fn,minFilter:vn,magFilter:vn,generateMipmaps:!1}),H.map.texture.name=z.name+".shadowMap",H.map.depthTexture=new ir(s.x,s.y,Hn),H.map.depthTexture.name=z.name+".shadowMapDepth",H.map.depthTexture.format=zi,H.map.depthTexture.compareFunction=null,H.map.depthTexture.minFilter=tn,H.map.depthTexture.magFilter=tn}else z.isPointLight?(H.map=new Yu(s.x),H.map.depthTexture=new wp(s.x,si)):(H.map=new dn(s.x,s.y),H.map.depthTexture=new ir(s.x,s.y,si)),H.map.depthTexture.name=z.name+".shadowMap",H.map.depthTexture.format=zi,this.type===xa?(H.map.depthTexture.compareFunction=q?ap:op,H.map.depthTexture.minFilter=vn,H.map.depthTexture.magFilter=vn):(H.map.depthTexture.compareFunction=null,H.map.depthTexture.minFilter=tn,H.map.depthTexture.magFilter=tn);H.camera.updateProjectionMatrix()}H.map.isWebGLCubeRenderTarget!==!0&&(H.map.width!==s.x||H.map.height!==s.y)&&H.map.setSize(s.x,s.y);const j=H.map.isWebGLCubeRenderTarget?6:H.getViewportCount();z.isPointLight!==!0&&H.updateMatrices(z,y);const ie=(H.camera.layers.mask&4294967294)!==0?H.camera.layers:y.layers;for(let _e=0;_e<j;_e++){const Re=H.getCamera(_e);if(z.isPointLight){const J=H.camera,Y=H.matrix,se=z.distance||J.far;se!==J.far&&(J.far=se,J.updateProjectionMatrix()),br.setFromMatrixPosition(z.matrixWorld),J.position.copy(br),Fl.copy(J.position),Fl.add(hS[_e]),J.up.copy(fS[_e]),J.lookAt(Fl),J.updateMatrixWorld(),Y.makeTranslation(-br.x,-br.y,-br.z),Ef.multiplyMatrices(J.projectionMatrix,J.matrixWorldInverse),H._frustum.setFromProjectionMatrix(Ef,J.coordinateSystem,J.reversedDepth)}if(H.map.isWebGLCubeRenderTarget)i.setRenderTarget(H.map,_e),i.clear();else{_e===0&&(i.setRenderTarget(H.map),i.clear());const J=H.getViewport(_e);o.set(r.x*J.x,r.y*J.y,r.x*J.z,r.y*J.w),k.viewport(o)}n=H.getFrustum(_e),_(S,y,Re,z,ie,this.type)}H.isPointLightShadow!==!0&&this.type===Ks&&x(H,y),H.needsUpdate=!1}m=this.type,p.needsUpdate=!1,i.setRenderTarget(L,T,I)};function x(b,S){const y=e.update(v);d.defines.VSM_SAMPLES!==b.blurSamples&&(d.defines.VSM_SAMPLES=b.blurSamples,h.defines.VSM_SAMPLES=b.blurSamples,d.needsUpdate=!0,h.needsUpdate=!0),b.mapPass===null?b.mapPass=new dn(s.x,s.y,{format:ds,type:fn}):(b.mapPass.width!==b.map.width||b.mapPass.height!==b.map.height)&&b.mapPass.setSize(b.map.width,b.map.height),d.uniforms.shadow_pass.value=b.map.depthTexture,d.uniforms.resolution.value.set(b.map.width,b.map.height),d.uniforms.radius.value=b.radius,i.setRenderTarget(b.mapPass),i.clear(),i.renderBufferDirect(S,null,y,d,v,null),h.uniforms.shadow_pass.value=b.mapPass.texture,h.uniforms.resolution.value.set(b.map.width,b.map.height),h.uniforms.radius.value=b.radius,i.setRenderTarget(b.map),i.clear(),i.renderBufferDirect(S,null,y,h,v,null)}function M(b,S,y,L){let T=null;const I=y.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(I!==void 0)T=I;else if(T=y.isPointLight===!0?l:a,i.localClippingEnabled&&S.clipShadows===!0&&Array.isArray(S.clippingPlanes)&&S.clippingPlanes.length!==0||S.displacementMap&&S.displacementScale!==0||S.alphaMap&&S.alphaTest>0||S.map&&S.alphaTest>0||S.alphaToCoverage===!0){const k=T.uuid,P=S.uuid;let A=c[k];A===void 0&&(A={},c[k]=A);let O=A[P];O===void 0&&(O=T.clone(),A[P]=O,S.addEventListener("dispose",w)),T=O}if(T.visible=S.visible,T.wireframe=S.wireframe,L===Ks?T.side=S.shadowSide!==null?S.shadowSide:S.side:T.side=S.shadowSide!==null?S.shadowSide:f[S.side],T.alphaMap=S.alphaMap,T.alphaTest=S.alphaToCoverage===!0?.5:S.alphaTest,T.map=S.map,T.clipShadows=S.clipShadows,T.clippingPlanes=S.clippingPlanes,T.clipIntersection=S.clipIntersection,T.displacementMap=S.displacementMap,T.displacementScale=S.displacementScale,T.displacementBias=S.displacementBias,T.wireframeLinewidth=S.wireframeLinewidth,T.linewidth=S.linewidth,y.isPointLight===!0&&T.isMeshDistanceMaterial===!0){const k=i.properties.get(T);k.light=y}return T}function _(b,S,y,L,T,I){if(b.visible===!1)return;if(b.layers.test(T)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&I===Ks)&&(!b.frustumCulled||b.intersectsFrustum(n))){b.modelViewMatrix.multiplyMatrices(y.matrixWorldInverse,b.matrixWorld);const A=e.update(b),O=b.material;if(Array.isArray(O)){const z=A.groups;for(let H=0,ne=z.length;H<ne;H++){const q=z[H],j=O[q.materialIndex];if(j&&j.visible){const ie=M(b,j,L,I);b.onBeforeShadow(i,b,S,y,A,ie,q),i.renderBufferDirect(y,null,A,ie,b,q),b.onAfterShadow(i,b,S,y,A,ie,q)}}}else if(O.visible){const z=M(b,O,L,I);b.onBeforeShadow(i,b,S,y,A,z,null),i.renderBufferDirect(y,null,A,z,b,null),b.onAfterShadow(i,b,S,y,A,z,null)}}const P=b.children;for(let A=0,O=P.length;A<O;A++)_(P[A],S,y,L,T,I)}function w(b){b.target.removeEventListener("dispose",w);for(const y in c){const L=c[y],T=b.target.uuid;T in L&&(L[T].dispose(),delete L[T])}}}function pS(i,e){function t(){let B=!1;const de=new Lt;let re=null;const Ie=new Lt(0,0,0,0);return{setMask:function(Te){re!==Te&&!B&&(i.colorMask(Te,Te,Te,Te),re=Te)},setLocked:function(Te){B=Te},setClear:function(Te,Pe,Je,at,we){we===!0&&(Te*=at,Pe*=at,Je*=at),de.set(Te,Pe,Je,at),Ie.equals(de)===!1&&(i.clearColor(Te,Pe,Je,at),Ie.copy(de))},reset:function(){B=!1,re=null,Ie.set(-1,0,0,0)}}}function n(){let B=!1,de=!1,re=null,Ie=null,Te=null;return{setReversed:function(Pe){if(de!==Pe){const Je=e.get("EXT_clip_control");Pe?Je.clipControlEXT(Je.LOWER_LEFT_EXT,Je.ZERO_TO_ONE_EXT):Je.clipControlEXT(Je.LOWER_LEFT_EXT,Je.NEGATIVE_ONE_TO_ONE_EXT),de=Pe;const at=Te;Te=null,this.setClear(at)}},getReversed:function(){return de},setTest:function(Pe){Pe?F(i.DEPTH_TEST):$(i.DEPTH_TEST)},setMask:function(Pe){re!==Pe&&!B&&(i.depthMask(Pe),re=Pe)},setFunc:function(Pe){if(de&&(Pe=mm[Pe]),Ie!==Pe){switch(Pe){case Sc:i.depthFunc(i.NEVER);break;case yc:i.depthFunc(i.ALWAYS);break;case wc:i.depthFunc(i.LESS);break;case Kr:i.depthFunc(i.LEQUAL);break;case bc:i.depthFunc(i.EQUAL);break;case Ec:i.depthFunc(i.GEQUAL);break;case Tc:i.depthFunc(i.GREATER);break;case Ac:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}Ie=Pe}},setLocked:function(Pe){B=Pe},setClear:function(Pe){Te!==Pe&&(Te=Pe,de&&(Pe=1-Pe),i.clearDepth(Pe))},reset:function(){B=!1,re=null,Ie=null,Te=null,de=!1}}}function s(){let B=!1,de=null,re=null,Ie=null,Te=null,Pe=null,Je=null,at=null,we=null;return{setTest:function(je){B||(je?F(i.STENCIL_TEST):$(i.STENCIL_TEST))},setMask:function(je){de!==je&&!B&&(i.stencilMask(je),de=je)},setFunc:function(je,ot,ke){(re!==je||Ie!==ot||Te!==ke)&&(i.stencilFunc(je,ot,ke),re=je,Ie=ot,Te=ke)},setOp:function(je,ot,ke){(Pe!==je||Je!==ot||at!==ke)&&(i.stencilOp(je,ot,ke),Pe=je,Je=ot,at=ke)},setLocked:function(je){B=je},setClear:function(je){we!==je&&(i.clearStencil(je),we=je)},reset:function(){B=!1,de=null,re=null,Ie=null,Te=null,Pe=null,Je=null,at=null,we=null}}}const r=new t,o=new n,a=new s;let l={};const c=new WeakMap;let u={},f={},d={},h=new WeakMap,g=[],v=null,p=!1,m=null,x=null,M=null,_=null,w=null,b=null,S=null,y=new Xe(0,0,0),L=0,T=!1,I=null,k=null,P=null,A=null,O=null;const z=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let H=!1,ne=0;const q=i.getParameter(i.VERSION);q.indexOf("WebGL")!==-1?(ne=parseFloat(/^WebGL (\d)/.exec(q)[1]),H=ne>=1):q.indexOf("OpenGL ES")!==-1&&(ne=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),H=ne>=2);let j=null,ie={};const _e=i.getParameter(i.SCISSOR_BOX),Re=i.getParameter(i.VIEWPORT),J=new Lt().fromArray(_e),Y=new Lt().fromArray(Re);function se(B,de,re,Ie){const Te=new Uint8Array(4),Pe=i.createTexture();i.bindTexture(B,Pe),i.texParameteri(B,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(B,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Je=0;Je<re;Je++)B===i.TEXTURE_3D||B===i.TEXTURE_2D_ARRAY?i.texImage3D(de,0,i.RGBA,1,1,Ie,0,i.RGBA,i.UNSIGNED_BYTE,Te):i.texImage2D(de+Je,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,Te);return Pe}const C={};C[i.TEXTURE_2D]=se(i.TEXTURE_2D,i.TEXTURE_2D,1),C[i.TEXTURE_CUBE_MAP]=se(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),C[i.TEXTURE_2D_ARRAY]=se(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),C[i.TEXTURE_3D]=se(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),F(i.DEPTH_TEST),o.setFunc(Kr),Oe(!1),Ee(vh),F(i.CULL_FACE),Me(cs);function F(B){u[B]!==!0&&(i.enable(B),u[B]=!0)}function $(B){u[B]!==!1&&(i.disable(B),u[B]=!1)}function Ae(B,de){return d[B]!==de?(i.bindFramebuffer(B,de),d[B]=de,B===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=de),B===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=de),!0):!1}function ye(B,de){let re=g,Ie=!1;if(B){re=h.get(de),re===void 0&&(re=[],h.set(de,re));const Te=B.textures;if(re.length!==Te.length||re[0]!==i.COLOR_ATTACHMENT0){for(let Pe=0,Je=Te.length;Pe<Je;Pe++)re[Pe]=i.COLOR_ATTACHMENT0+Pe;re.length=Te.length,Ie=!0}}else re[0]!==i.BACK&&(re[0]=i.BACK,Ie=!0);Ie&&i.drawBuffers(re)}function Ve(B){return v!==B?(i.useProgram(B),v=B,!0):!1}const Fe={[$s]:i.FUNC_ADD,[k0]:i.FUNC_SUBTRACT,[B0]:i.FUNC_REVERSE_SUBTRACT};Fe[z0]=i.MIN,Fe[G0]=i.MAX;const oe={[H0]:i.ZERO,[V0]:i.ONE,[W0]:i.SRC_COLOR,[Jd]:i.SRC_ALPHA,[Z0]:i.SRC_ALPHA_SATURATE,[$0]:i.DST_COLOR,[q0]:i.DST_ALPHA,[X0]:i.ONE_MINUS_SRC_COLOR,[Qd]:i.ONE_MINUS_SRC_ALPHA,[K0]:i.ONE_MINUS_DST_COLOR,[Y0]:i.ONE_MINUS_DST_ALPHA,[J0]:i.CONSTANT_COLOR,[Q0]:i.ONE_MINUS_CONSTANT_COLOR,[j0]:i.CONSTANT_ALPHA,[em]:i.ONE_MINUS_CONSTANT_ALPHA};function Me(B,de,re,Ie,Te,Pe,Je,at,we,je){if(B===cs){p===!0&&($(i.BLEND),p=!1);return}if(p===!1&&(F(i.BLEND),p=!0),B!==F0){if(B!==m||je!==T){if((x!==$s||w!==$s)&&(i.blendEquation(i.FUNC_ADD),x=$s,w=$s),je)switch(B){case Gr:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Xn:i.blendFunc(i.ONE,i.ONE);break;case xh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Mh:i.blendFuncSeparate(i.DST_COLOR,i.ONE_MINUS_SRC_ALPHA,i.ZERO,i.ONE);break;default:gt("WebGLState: Invalid blending: ",B);break}else switch(B){case Gr:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Xn:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE,i.ONE,i.ONE);break;case xh:gt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Mh:gt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:gt("WebGLState: Invalid blending: ",B);break}M=null,_=null,b=null,S=null,y.set(0,0,0),L=0,m=B,T=je}return}Te=Te||de,Pe=Pe||re,Je=Je||Ie,(de!==x||Te!==w)&&(i.blendEquationSeparate(Fe[de],Fe[Te]),x=de,w=Te),(re!==M||Ie!==_||Pe!==b||Je!==S)&&(i.blendFuncSeparate(oe[re],oe[Ie],oe[Pe],oe[Je]),M=re,_=Ie,b=Pe,S=Je),(at.equals(y)===!1||we!==L)&&(i.blendColor(at.r,at.g,at.b,we),y.copy(at),L=we),m=B,T=!1}function ve(B,de){B.side===_n?$(i.CULL_FACE):F(i.CULL_FACE);let re=B.side===hn;de&&(re=!re),Oe(re),B.blending===Gr&&B.transparent===!1?Me(cs):Me(B.blending,B.blendEquation,B.blendSrc,B.blendDst,B.blendEquationAlpha,B.blendSrcAlpha,B.blendDstAlpha,B.blendColor,B.blendAlpha,B.premultipliedAlpha),o.setFunc(B.depthFunc),o.setTest(B.depthTest),o.setMask(B.depthWrite),r.setMask(B.colorWrite);const Ie=B.stencilWrite;a.setTest(Ie),Ie&&(a.setMask(B.stencilWriteMask),a.setFunc(B.stencilFunc,B.stencilRef,B.stencilFuncMask),a.setOp(B.stencilFail,B.stencilZFail,B.stencilZPass)),ue(B.polygonOffset,B.polygonOffsetFactor,B.polygonOffsetUnits),B.alphaToCoverage===!0?F(i.SAMPLE_ALPHA_TO_COVERAGE):$(i.SAMPLE_ALPHA_TO_COVERAGE)}function Oe(B){I!==B&&(B?i.frontFace(i.CW):i.frontFace(i.CCW),I=B)}function Ee(B){B!==N0?(F(i.CULL_FACE),B!==k&&(B===vh?i.cullFace(i.BACK):B===U0?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):$(i.CULL_FACE),k=B}function ae(B){B!==P&&(H&&i.lineWidth(B),P=B)}function ue(B,de,re){B?(F(i.POLYGON_OFFSET_FILL),(A!==de||O!==re)&&(A=de,O=re,o.getReversed()&&(de=-de,re=-re),i.polygonOffset(de,re))):$(i.POLYGON_OFFSET_FILL)}function ze(B){B?F(i.SCISSOR_TEST):$(i.SCISSOR_TEST)}function qe(B){B===void 0&&(B=i.TEXTURE0+z-1),j!==B&&(i.activeTexture(B),j=B)}function st(B,de,re){re===void 0&&(j===null?re=i.TEXTURE0+z-1:re=j);let Ie=ie[re];Ie===void 0&&(Ie={type:void 0,texture:void 0},ie[re]=Ie),(Ie.type!==B||Ie.texture!==de)&&(j!==re&&(i.activeTexture(re),j=re),i.bindTexture(B,de||C[B]),Ie.type=B,Ie.texture=de)}function W(){const B=ie[j];B!==void 0&&B.type!==void 0&&(i.bindTexture(B.type,null),B.type=void 0,B.texture=void 0)}function bt(){try{i.compressedTexImage2D(...arguments)}catch(B){gt("WebGLState:",B)}}function rt(){try{i.compressedTexImage3D(...arguments)}catch(B){gt("WebGLState:",B)}}function ee(){try{i.texSubImage2D(...arguments)}catch(B){gt("WebGLState:",B)}}function he(){try{i.texSubImage3D(...arguments)}catch(B){gt("WebGLState:",B)}}function Qe(){try{i.compressedTexSubImage2D(...arguments)}catch(B){gt("WebGLState:",B)}}function He(){try{i.compressedTexSubImage3D(...arguments)}catch(B){gt("WebGLState:",B)}}function et(){try{i.texStorage2D(...arguments)}catch(B){gt("WebGLState:",B)}}function U(){try{i.texStorage3D(...arguments)}catch(B){gt("WebGLState:",B)}}function E(){try{i.texImage2D(...arguments)}catch(B){gt("WebGLState:",B)}}function K(){try{i.texImage3D(...arguments)}catch(B){gt("WebGLState:",B)}}function xe(B){return f[B]!==void 0?f[B]:i.getParameter(B)}function fe(B,de){f[B]!==de&&(i.pixelStorei(B,de),f[B]=de)}function Ce(B){J.equals(B)===!1&&(i.scissor(B.x,B.y,B.z,B.w),J.copy(B))}function Ne(B){Y.equals(B)===!1&&(i.viewport(B.x,B.y,B.z,B.w),Y.copy(B))}function le(B,de){let re=c.get(de);re===void 0&&(re=new WeakMap,c.set(de,re));let Ie=re.get(B);Ie===void 0&&(Ie=i.getUniformBlockIndex(de,B.name),i.uniformBlockBinding(de,Ie,Ie),re.set(B,Ie))}function ce(B,de,re){const Te=c.get(de).get(B);l[Te]!==re&&(i.bindBufferBase(i.UNIFORM_BUFFER,Te,re),l[Te]=re)}function Le(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),o.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),i.pixelStorei(i.PACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_ALIGNMENT,4),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,i.BROWSER_DEFAULT_WEBGL),i.pixelStorei(i.PACK_ROW_LENGTH,0),i.pixelStorei(i.PACK_SKIP_PIXELS,0),i.pixelStorei(i.PACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_ROW_LENGTH,0),i.pixelStorei(i.UNPACK_IMAGE_HEIGHT,0),i.pixelStorei(i.UNPACK_SKIP_PIXELS,0),i.pixelStorei(i.UNPACK_SKIP_ROWS,0),i.pixelStorei(i.UNPACK_SKIP_IMAGES,0),u={},f={},j=null,ie={},d={},l={},h=new WeakMap,g=[],v=null,p=!1,m=null,x=null,M=null,_=null,w=null,b=null,S=null,y=new Xe(0,0,0),L=0,T=!1,I=null,k=null,P=null,A=null,O=null,J.set(0,0,i.canvas.width,i.canvas.height),Y.set(0,0,i.canvas.width,i.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:F,disable:$,bindFramebuffer:Ae,drawBuffers:ye,useProgram:Ve,setBlending:Me,setMaterial:ve,setFlipSided:Oe,setCullFace:Ee,setLineWidth:ae,setPolygonOffset:ue,setScissorTest:ze,activeTexture:qe,bindTexture:st,unbindTexture:W,compressedTexImage2D:bt,compressedTexImage3D:rt,texImage2D:E,texImage3D:K,pixelStorei:fe,getParameter:xe,updateUBOMapping:le,uniformBlockBinding:ce,texStorage2D:et,texStorage3D:U,texSubImage2D:ee,texSubImage3D:he,compressedTexSubImage2D:Qe,compressedTexSubImage3D:He,scissor:Ce,viewport:Ne,reset:Le}}function mS(i,e,t,n,s,r,o){const a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new me,u=new WeakMap,f=new Set;let d;const h=new WeakMap,g=new Set,v=new FinalizationRegistry(U=>g.delete(U));let p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(U,E){return p?new OffscreenCanvas(U,E):Ia("canvas")}function x(U,E,K){let xe=1;const fe=et(U);if((fe.width>K||fe.height>K)&&(xe=K/Math.max(fe.width,fe.height)),xe<1)if(typeof HTMLImageElement<"u"&&U instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&U instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&U instanceof ImageBitmap||typeof VideoFrame<"u"&&U instanceof VideoFrame){const Ce=Math.floor(xe*fe.width),Ne=Math.floor(xe*fe.height);d===void 0&&(d=m(Ce,Ne));const le=E?m(Ce,Ne):d;return le.width=Ce,le.height=Ne,le.getContext("2d").drawImage(U,0,0,Ce,Ne),tt("WebGLRenderer: Texture has been resized from ("+fe.width+"x"+fe.height+") to ("+Ce+"x"+Ne+")."),le}else return"data"in U&&tt("WebGLRenderer: Image in DataTexture is too big ("+fe.width+"x"+fe.height+")."),U;return U}function M(U){return U.generateMipmaps}function _(U){i.generateMipmap(U)}function w(U){return U.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:U.isWebGL3DRenderTarget?i.TEXTURE_3D:U.isWebGLArrayRenderTarget||U.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function b(U,E,K,xe,fe,Ce=!1){if(U!==null){if(i[U]!==void 0)return i[U];tt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+U+"'")}let Ne;xe&&(Ne=e.get("EXT_texture_norm16"),Ne||tt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let le=E;if(E===i.RED&&(K===i.FLOAT&&(le=i.R32F),K===i.HALF_FLOAT&&(le=i.R16F),K===i.UNSIGNED_BYTE&&(le=i.R8),K===i.UNSIGNED_SHORT&&Ne&&(le=Ne.R16_EXT),K===i.SHORT&&Ne&&(le=Ne.R16_SNORM_EXT)),E===i.RED_INTEGER&&(K===i.UNSIGNED_BYTE&&(le=i.R8UI),K===i.UNSIGNED_SHORT&&(le=i.R16UI),K===i.UNSIGNED_INT&&(le=i.R32UI),K===i.BYTE&&(le=i.R8I),K===i.SHORT&&(le=i.R16I),K===i.INT&&(le=i.R32I)),E===i.RG&&(K===i.FLOAT&&(le=i.RG32F),K===i.HALF_FLOAT&&(le=i.RG16F),K===i.UNSIGNED_BYTE&&(le=i.RG8),K===i.UNSIGNED_SHORT&&Ne&&(le=Ne.RG16_EXT),K===i.SHORT&&Ne&&(le=Ne.RG16_SNORM_EXT)),E===i.RG_INTEGER&&(K===i.UNSIGNED_BYTE&&(le=i.RG8UI),K===i.UNSIGNED_SHORT&&(le=i.RG16UI),K===i.UNSIGNED_INT&&(le=i.RG32UI),K===i.BYTE&&(le=i.RG8I),K===i.SHORT&&(le=i.RG16I),K===i.INT&&(le=i.RG32I)),E===i.RGB_INTEGER&&(K===i.UNSIGNED_BYTE&&(le=i.RGB8UI),K===i.UNSIGNED_SHORT&&(le=i.RGB16UI),K===i.UNSIGNED_INT&&(le=i.RGB32UI),K===i.BYTE&&(le=i.RGB8I),K===i.SHORT&&(le=i.RGB16I),K===i.INT&&(le=i.RGB32I)),E===i.RGBA_INTEGER&&(K===i.UNSIGNED_BYTE&&(le=i.RGBA8UI),K===i.UNSIGNED_SHORT&&(le=i.RGBA16UI),K===i.UNSIGNED_INT&&(le=i.RGBA32UI),K===i.BYTE&&(le=i.RGBA8I),K===i.SHORT&&(le=i.RGBA16I),K===i.INT&&(le=i.RGBA32I)),E===i.RGB&&(K===i.UNSIGNED_SHORT&&Ne&&(le=Ne.RGB16_EXT),K===i.SHORT&&Ne&&(le=Ne.RGB16_SNORM_EXT),K===i.UNSIGNED_INT_5_9_9_9_REV&&(le=i.RGB9_E5),K===i.UNSIGNED_INT_10F_11F_11F_REV&&(le=i.R11F_G11F_B10F)),E===i.RGBA){const ce=Ce?La:ft.getTransfer(fe);K===i.FLOAT&&(le=i.RGBA32F),K===i.HALF_FLOAT&&(le=i.RGBA16F),K===i.UNSIGNED_BYTE&&(le=ce===xt?i.SRGB8_ALPHA8:i.RGBA8),K===i.UNSIGNED_SHORT&&Ne&&(le=Ne.RGBA16_EXT),K===i.SHORT&&Ne&&(le=Ne.RGBA16_SNORM_EXT),K===i.UNSIGNED_SHORT_4_4_4_4&&(le=i.RGBA4),K===i.UNSIGNED_SHORT_5_5_5_1&&(le=i.RGB5_A1)}return(le===i.R16F||le===i.R32F||le===i.RG16F||le===i.RG32F||le===i.RGBA16F||le===i.RGBA32F)&&e.get("EXT_color_buffer_float"),le}function S(U,E){let K;return U?E===null||E===si||E===nr?K=i.DEPTH24_STENCIL8:E===Hn?K=i.DEPTH32F_STENCIL8:E===Jr&&(K=i.DEPTH24_STENCIL8,tt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):E===null||E===si||E===nr?K=i.DEPTH_COMPONENT24:E===Hn?K=i.DEPTH_COMPONENT32F:E===Jr&&(K=i.DEPTH_COMPONENT16),K}function y(U,E){return M(U)===!0||U.isFramebufferTexture&&U.minFilter!==tn&&U.minFilter!==vn?Math.log2(Math.max(E.width,E.height))+1:U.mipmaps.length>0?U.mipmaps.length:U.isCompressedTexture&&Array.isArray(U.image)?E.mipmaps.length:1}function L(U){const E=new WeakRef(U);n.get(U).__ref=E,g.add(E),v.register(U,E,E)}function T(U){const E=n.get(U).__ref;E!==void 0&&(g.delete(E),v.unregister(E))}function I(U){P(U.target)}function k(U){A(U.target)}function P(U){U.removeEventListener("dispose",I),T(U),z(U),U.isVideoTexture&&u.delete(U),U.isHTMLTexture&&f.delete(U)}function A(U){U.removeEventListener("dispose",k),T(U),ne(U)}function O(){for(const U of g){const E=U.deref();E!==void 0&&(E.isRenderTarget===!0?A(E):P(E))}g.clear(),f.clear()}function z(U){const E=n.get(U);if(E.__webglInit===void 0)return;const K=U.source,xe=h.get(K);if(xe){const fe=xe[E.__cacheKey];fe.usedTimes--,fe.usedTimes===0&&H(U),Object.keys(xe).length===0&&h.delete(K)}n.remove(U)}function H(U){const E=n.get(U);i.deleteTexture(E.__webglTexture);const K=U.source,xe=h.get(K);delete xe[E.__cacheKey],o.memory.textures--}function ne(U){const E=n.get(U);E.__depthDisposeCallback&&E.__depthDisposeCallback();const K=U.depthTexture;if(K&&K.renderTarget===U&&P(K),U.isWebGLCubeRenderTarget)for(let fe=0;fe<6;fe++){if(Array.isArray(E.__webglFramebuffer[fe]))for(let Ce=0;Ce<E.__webglFramebuffer[fe].length;Ce++)i.deleteFramebuffer(E.__webglFramebuffer[fe][Ce]);else i.deleteFramebuffer(E.__webglFramebuffer[fe]);E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer[fe])}else{if(Array.isArray(E.__webglFramebuffer))for(let fe=0;fe<E.__webglFramebuffer.length;fe++)i.deleteFramebuffer(E.__webglFramebuffer[fe]);else i.deleteFramebuffer(E.__webglFramebuffer);if(E.__webglDepthbuffer&&i.deleteRenderbuffer(E.__webglDepthbuffer),E.__webglMultisampledFramebuffer&&i.deleteFramebuffer(E.__webglMultisampledFramebuffer),E.__webglColorRenderbuffer)for(let fe=0;fe<E.__webglColorRenderbuffer.length;fe++)E.__webglColorRenderbuffer[fe]&&i.deleteRenderbuffer(E.__webglColorRenderbuffer[fe]);E.__webglDepthRenderbuffer&&i.deleteRenderbuffer(E.__webglDepthRenderbuffer)}const xe=U.textures;for(let fe=0,Ce=xe.length;fe<Ce;fe++){const Ne=n.get(xe[fe]);Ne.__webglTexture&&(i.deleteTexture(Ne.__webglTexture),o.memory.textures--),n.remove(xe[fe])}n.remove(U)}let q=0;function j(){q=0}function ie(){return q}function _e(U){q=U}function Re(){const U=q;return U>=s.maxTextures&&tt("WebGLTextures: Trying to use "+(U+1)+" texture units while this GPU supports only "+s.maxTextures),q+=1,U}function J(U){const E=[];return E.push(U.wrapS),E.push(U.wrapT),E.push(U.wrapR||0),E.push(U.magFilter),E.push(U.minFilter),E.push(U.anisotropy),E.push(U.internalFormat),E.push(U.format),E.push(U.type),E.push(U.generateMipmaps),E.push(U.mipmapsAutoUpdate),E.push(U.premultiplyAlpha),E.push(U.flipY),E.push(U.unpackAlignment),E.push(U.colorSpace),E.join()}function Y(U,E){const K=n.get(U);if(U.isVideoTexture&&Qe(U),U.isRenderTargetTexture===!1&&U.isExternalTexture!==!0&&U.version>0&&K.__version!==U.version){const xe=U.image;if(xe===null)tt("WebGLRenderer: Texture marked for update but no image data found.");else if(xe.complete===!1)tt("WebGLRenderer: Texture marked for update but image is incomplete");else{ve(K,U,E);return}}else U.isExternalTexture&&(K.__webglTexture=U.sourceTexture?U.sourceTexture:null);t.bindTexture(i.TEXTURE_2D,K.__webglTexture,i.TEXTURE0+E)}function se(U,E){const K=n.get(U);if(U.isRenderTargetTexture===!1&&U.version>0&&K.__version!==U.version){ve(K,U,E);return}else U.isExternalTexture&&(K.__webglTexture=U.sourceTexture?U.sourceTexture:null);t.bindTexture(i.TEXTURE_2D_ARRAY,K.__webglTexture,i.TEXTURE0+E)}function C(U,E){const K=n.get(U);if(U.isRenderTargetTexture===!1&&U.version>0&&K.__version!==U.version){ve(K,U,E);return}t.bindTexture(i.TEXTURE_3D,K.__webglTexture,i.TEXTURE0+E)}function F(U,E){const K=n.get(U);if(U.version>0&&K.__version!==U.version){Oe(K,U,E);return}t.bindTexture(i.TEXTURE_CUBE_MAP,K.__webglTexture,i.TEXTURE0+E)}const $={[tr]:i.REPEAT,[ti]:i.CLAMP_TO_EDGE,[Rc]:i.MIRRORED_REPEAT},Ae={[tn]:i.NEAREST,[im]:i.NEAREST_MIPMAP_NEAREST,[So]:i.NEAREST_MIPMAP_LINEAR,[vn]:i.LINEAR,[ol]:i.LINEAR_MIPMAP_NEAREST,[Fi]:i.LINEAR_MIPMAP_LINEAR},ye={[am]:i.NEVER,[lp]:i.ALWAYS,[lm]:i.LESS,[op]:i.LEQUAL,[cm]:i.EQUAL,[ap]:i.GEQUAL,[um]:i.GREATER,[hm]:i.NOTEQUAL};function Ve(U,E){if(E.type===Hn&&e.has("OES_texture_float_linear")===!1&&(E.magFilter===vn||E.magFilter===ol||E.magFilter===So||E.magFilter===Fi||E.minFilter===vn||E.minFilter===ol||E.minFilter===So||E.minFilter===Fi)&&tt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(U,i.TEXTURE_WRAP_S,$[E.wrapS]),i.texParameteri(U,i.TEXTURE_WRAP_T,$[E.wrapT]),(U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY)&&i.texParameteri(U,i.TEXTURE_WRAP_R,$[E.wrapR]),i.texParameteri(U,i.TEXTURE_MAG_FILTER,Ae[E.magFilter]),i.texParameteri(U,i.TEXTURE_MIN_FILTER,Ae[E.minFilter]),E.compareFunction&&(i.texParameteri(U,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(U,i.TEXTURE_COMPARE_FUNC,ye[E.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(E.magFilter===tn||E.minFilter!==So&&E.minFilter!==Fi||E.type===Hn&&e.has("OES_texture_float_linear")===!1)return;if(E.anisotropy>1||n.get(E).__currentAnisotropy){const K=e.get("EXT_texture_filter_anisotropic");i.texParameterf(U,K.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(E.anisotropy,s.getMaxAnisotropy())),n.get(E).__currentAnisotropy=E.anisotropy}}}function Fe(U,E){let K=!1;U.__webglInit===void 0&&(U.__webglInit=!0,E.addEventListener("dispose",I),L(E));const xe=E.source;let fe=h.get(xe);fe===void 0&&(fe={},h.set(xe,fe));const Ce=J(E);if(Ce!==U.__cacheKey){fe[Ce]===void 0&&(fe[Ce]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,K=!0),fe[Ce].usedTimes++;const Ne=fe[U.__cacheKey];Ne!==void 0&&(fe[U.__cacheKey].usedTimes--,Ne.usedTimes===0&&H(E)),U.__cacheKey=Ce,U.__webglTexture=fe[Ce].texture}return K}function oe(U,E,K){return Math.floor(Math.floor(U/K)/E)}function Me(U,E,K,xe){const Ce=U.updateRanges;if(Ce.length===0)t.texSubImage2D(i.TEXTURE_2D,0,0,0,E.width,E.height,K,xe,E.data);else{Ce.sort((B,de)=>B.start-de.start);let Ne=0;for(let B=1;B<Ce.length;B++){const de=Ce[Ne],re=Ce[B],Ie=de.start+de.count,Te=oe(re.start,E.width,4),Pe=oe(de.start,E.width,4);re.start<=Ie+1&&Te===Pe&&oe(re.start+re.count-1,E.width,4)===Te?de.count=Math.max(de.count,re.start+re.count-de.start):(++Ne,Ce[Ne]=re)}Ce.length=Ne+1;const le=t.getParameter(i.UNPACK_ROW_LENGTH),ce=t.getParameter(i.UNPACK_SKIP_PIXELS),Le=t.getParameter(i.UNPACK_SKIP_ROWS);t.pixelStorei(i.UNPACK_ROW_LENGTH,E.width);for(let B=0,de=Ce.length;B<de;B++){const re=Ce[B],Ie=Math.floor(re.start/4),Te=Math.ceil(re.count/4),Pe=Ie%E.width,Je=Math.floor(Ie/E.width),at=Te,we=1;t.pixelStorei(i.UNPACK_SKIP_PIXELS,Pe),t.pixelStorei(i.UNPACK_SKIP_ROWS,Je),t.texSubImage2D(i.TEXTURE_2D,0,Pe,Je,at,we,K,xe,E.data)}U.clearUpdateRanges(),t.pixelStorei(i.UNPACK_ROW_LENGTH,le),t.pixelStorei(i.UNPACK_SKIP_PIXELS,ce),t.pixelStorei(i.UNPACK_SKIP_ROWS,Le)}}function ve(U,E,K){let xe=i.TEXTURE_2D;(E.isDataArrayTexture||E.isCompressedArrayTexture)&&(xe=i.TEXTURE_2D_ARRAY),E.isData3DTexture&&(xe=i.TEXTURE_3D);const fe=Fe(U,E),Ce=E.source;t.bindTexture(xe,U.__webglTexture,i.TEXTURE0+K);const Ne=n.get(Ce);if(Ce.version!==Ne.__version||fe===!0){if(t.activeTexture(i.TEXTURE0+K),(typeof ImageBitmap<"u"&&E.image instanceof ImageBitmap)===!1){const we=ft.getPrimaries(ft.workingColorSpace),je=E.colorSpace===Oi?null:ft.getPrimaries(E.colorSpace),ot=E.colorSpace===Oi||we===je?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ot)}t.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment);let ce=x(E.image,!1,s.maxTextureSize);ce=He(E,ce);const Le=r.convert(E.format,E.colorSpace),B=r.convert(E.type);let de=b(E.internalFormat,Le,B,E.normalized,E.colorSpace,E.isVideoTexture);Ve(xe,E);let re;const Ie=E.mipmaps,Te=E.isVideoTexture!==!0,Pe=Ne.__version===void 0||fe===!0,Je=Ce.dataReady,at=y(E,ce);if(E.isDepthTexture)de=S(E.format===ki,E.type),Pe&&(Te?t.texStorage2D(i.TEXTURE_2D,1,de,ce.width,ce.height):t.texImage2D(i.TEXTURE_2D,0,de,ce.width,ce.height,0,Le,B,null));else if(E.isDataTexture)if(Ie.length>0){Te&&Pe&&t.texStorage2D(i.TEXTURE_2D,at,de,Ie[0].width,Ie[0].height);for(let we=0,je=Ie.length;we<je;we++)re=Ie[we],Te?Je&&t.texSubImage2D(i.TEXTURE_2D,we,0,0,re.width,re.height,Le,B,re.data):t.texImage2D(i.TEXTURE_2D,we,de,re.width,re.height,0,Le,B,re.data);E.generateMipmaps=!1}else Te?(Pe&&t.texStorage2D(i.TEXTURE_2D,at,de,ce.width,ce.height),Je&&Me(E,ce,Le,B)):t.texImage2D(i.TEXTURE_2D,0,de,ce.width,ce.height,0,Le,B,ce.data);else if(E.isCompressedTexture)if(E.isCompressedArrayTexture){Te&&Pe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,at,de,Ie[0].width,Ie[0].height,ce.depth);for(let we=0,je=Ie.length;we<je;we++)if(re=Ie[we],E.format!==ni)if(Le!==null)if(Te){if(Je)if(E.layerUpdates.size>0){const ot=sf(re.width,re.height,E.format,E.type);for(const ke of E.layerUpdates){const St=re.data.subarray(ke*ot/re.data.BYTES_PER_ELEMENT,(ke+1)*ot/re.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,we,0,0,ke,re.width,re.height,1,Le,St)}}else t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,we,0,0,0,re.width,re.height,ce.depth,Le,re.data)}else t.compressedTexImage3D(i.TEXTURE_2D_ARRAY,we,de,re.width,re.height,ce.depth,0,re.data,0,0);else tt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Te?Je&&t.texSubImage3D(i.TEXTURE_2D_ARRAY,we,0,0,0,re.width,re.height,ce.depth,Le,B,re.data):t.texImage3D(i.TEXTURE_2D_ARRAY,we,de,re.width,re.height,ce.depth,0,Le,B,re.data);E.layerUpdates.size>0&&E.clearLayerUpdates()}else{Te&&Pe&&t.texStorage2D(i.TEXTURE_2D,at,de,Ie[0].width,Ie[0].height);for(let we=0,je=Ie.length;we<je;we++)re=Ie[we],E.format!==ni?Le!==null?Te?Je&&t.compressedTexSubImage2D(i.TEXTURE_2D,we,0,0,re.width,re.height,Le,re.data):t.compressedTexImage2D(i.TEXTURE_2D,we,de,re.width,re.height,0,re.data):tt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Te?Je&&t.texSubImage2D(i.TEXTURE_2D,we,0,0,re.width,re.height,Le,B,re.data):t.texImage2D(i.TEXTURE_2D,we,de,re.width,re.height,0,Le,B,re.data)}else if(E.isDataArrayTexture)if(Te){if(Pe&&t.texStorage3D(i.TEXTURE_2D_ARRAY,at,de,ce.width,ce.height,ce.depth),Je)if(E.layerUpdates.size>0){const we=sf(ce.width,ce.height,E.format,E.type);for(const je of E.layerUpdates){const ot=ce.data.subarray(je*we/ce.data.BYTES_PER_ELEMENT,(je+1)*we/ce.data.BYTES_PER_ELEMENT);t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,je,ce.width,ce.height,1,Le,B,ot)}E.clearLayerUpdates()}else t.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,ce.width,ce.height,ce.depth,Le,B,ce.data)}else t.texImage3D(i.TEXTURE_2D_ARRAY,0,de,ce.width,ce.height,ce.depth,0,Le,B,ce.data);else if(E.isData3DTexture)Te?(Pe&&t.texStorage3D(i.TEXTURE_3D,at,de,ce.width,ce.height,ce.depth),Je&&t.texSubImage3D(i.TEXTURE_3D,0,0,0,0,ce.width,ce.height,ce.depth,Le,B,ce.data)):t.texImage3D(i.TEXTURE_3D,0,de,ce.width,ce.height,ce.depth,0,Le,B,ce.data);else if(E.isFramebufferTexture){if(Pe)if(Te)t.texStorage2D(i.TEXTURE_2D,at,de,ce.width,ce.height);else{let we=ce.width,je=ce.height;for(let ot=0;ot<at;ot++)t.texImage2D(i.TEXTURE_2D,ot,de,we,je,0,Le,B,null),we>>=1,je>>=1}}else if(E.isHTMLTexture){if("texElementImage2D"in i){const we=i.canvas;if(we.hasAttribute("layoutsubtree")||we.setAttribute("layoutsubtree","true"),ce.parentNode!==we){we.appendChild(ce),f.add(E),we.onpaint=je=>{const ot=je.changedElements;for(const ke of f)ot.includes(ke.image)&&(ke.needsUpdate=!0)},we.requestPaint();return}if(i.texElementImage2D.length===3)i.texElementImage2D(i.TEXTURE_2D,i.RGBA8,ce);else{const ot=i.RGBA,ke=i.RGBA,St=i.UNSIGNED_BYTE;i.texElementImage2D(i.TEXTURE_2D,0,ot,ke,St,ce)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}}else if(Ie.length>0){if(Te&&Pe){const we=et(Ie[0]);t.texStorage2D(i.TEXTURE_2D,at,de,we.width,we.height)}for(let we=0,je=Ie.length;we<je;we++)re=Ie[we],Te?Je&&t.texSubImage2D(i.TEXTURE_2D,we,0,0,Le,B,re):t.texImage2D(i.TEXTURE_2D,we,de,Le,B,re);E.generateMipmaps=!1}else if(Te){if(Pe){const we=et(ce);t.texStorage2D(i.TEXTURE_2D,at,de,we.width,we.height)}Je&&t.texSubImage2D(i.TEXTURE_2D,0,0,0,Le,B,ce)}else t.texImage2D(i.TEXTURE_2D,0,de,Le,B,ce);M(E)&&E.mipmapsAutoUpdate===!0&&_(xe),Ne.__version=Ce.version,E.onUpdate&&E.onUpdate(E)}U.__version=E.version}function Oe(U,E,K){if(E.image.length!==6)return;const xe=Fe(U,E),fe=E.source;t.bindTexture(i.TEXTURE_CUBE_MAP,U.__webglTexture,i.TEXTURE0+K);const Ce=n.get(fe);if(fe.version!==Ce.__version||xe===!0){t.activeTexture(i.TEXTURE0+K);const Ne=ft.getPrimaries(ft.workingColorSpace),le=E.colorSpace===Oi?null:ft.getPrimaries(E.colorSpace),ce=E.colorSpace===Oi||Ne===le?i.NONE:i.BROWSER_DEFAULT_WEBGL;t.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,E.flipY),t.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,E.premultiplyAlpha),t.pixelStorei(i.UNPACK_ALIGNMENT,E.unpackAlignment),t.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,ce);const Le=E.isCompressedTexture||E.image[0].isCompressedTexture,B=E.image[0]&&E.image[0].isDataTexture,de=[];for(let ke=0;ke<6;ke++)!Le&&!B?de[ke]=x(E.image[ke],!0,s.maxCubemapSize):de[ke]=B?E.image[ke].image:E.image[ke],de[ke]=He(E,de[ke]);const re=de[0],Ie=r.convert(E.format,E.colorSpace),Te=r.convert(E.type);let Pe=b(E.internalFormat,Ie,Te,E.normalized,E.colorSpace);const Je=E.isVideoTexture!==!0,at=Ce.__version===void 0||xe===!0,we=fe.dataReady;let je=y(E,re);Ve(i.TEXTURE_CUBE_MAP,E);let ot;if(E.isDepthTexture){if(Pe=S(E.format===ki,E.type),at)if(Je)t.texStorage2D(i.TEXTURE_CUBE_MAP,1,Pe,re.width,re.height);else for(let ke=0;ke<6;ke++)t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,Pe,re.width,re.height,0,Ie,Te,null)}else if(Le){Je&&at&&t.texStorage2D(i.TEXTURE_CUBE_MAP,je,Pe,re.width,re.height);for(let ke=0;ke<6;ke++){ot=de[ke].mipmaps;for(let St=0;St<ot.length;St++){const Xt=ot[St];E.format!==ni?Ie!==null?Je?we&&t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St,0,0,Xt.width,Xt.height,Ie,Xt.data):t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St,Pe,Xt.width,Xt.height,0,Xt.data):tt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Je?we&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St,0,0,Xt.width,Xt.height,Ie,Te,Xt.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St,Pe,Xt.width,Xt.height,0,Ie,Te,Xt.data)}}}else{if(ot=E.mipmaps,Je&&at){ot.length>0&&je++;const ke=et(de[0]);t.texStorage2D(i.TEXTURE_CUBE_MAP,je,Pe,ke.width,ke.height)}for(let ke=0;ke<6;ke++)if(B){Je?we&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,0,0,de[ke].width,de[ke].height,Ie,Te,de[ke].data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,Pe,de[ke].width,de[ke].height,0,Ie,Te,de[ke].data);for(let St=0;St<ot.length;St++){const wi=ot[St].image[ke].image;Je?we&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St+1,0,0,wi.width,wi.height,Ie,Te,wi.data):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St+1,Pe,wi.width,wi.height,0,Ie,Te,wi.data)}}else{Je?we&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,0,0,Ie,Te,de[ke]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,0,Pe,Ie,Te,de[ke]);for(let St=0;St<ot.length;St++){const Xt=ot[St];Je?we&&t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St+1,0,0,Ie,Te,Xt.image[ke]):t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+ke,St+1,Pe,Ie,Te,Xt.image[ke])}}}M(E)&&E.mipmapsAutoUpdate===!0&&_(i.TEXTURE_CUBE_MAP),Ce.__version=fe.version,E.onUpdate&&E.onUpdate(E)}U.__version=E.version}function Ee(U,E,K,xe,fe,Ce){const Ne=r.convert(K.format,K.colorSpace),le=r.convert(K.type),ce=b(K.internalFormat,Ne,le,K.normalized,K.colorSpace),Le=n.get(E),B=n.get(K);if(B.__renderTarget=E,!Le.__hasExternalTextures){const de=Math.max(1,E.width>>Ce),re=Math.max(1,E.height>>Ce);fe===i.TEXTURE_3D||fe===i.TEXTURE_2D_ARRAY?t.texImage3D(fe,Ce,ce,de,re,E.depth,0,Ne,le,null):t.texImage2D(fe,Ce,ce,de,re,0,Ne,le,null)}t.bindFramebuffer(i.FRAMEBUFFER,U),he(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,xe,fe,B.__webglTexture,0,ee(E)):(fe===i.TEXTURE_2D||fe>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&fe<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,xe,fe,B.__webglTexture,Ce),t.bindFramebuffer(i.FRAMEBUFFER,null)}function ae(U,E,K){if(i.bindRenderbuffer(i.RENDERBUFFER,U),E.depthBuffer){const xe=E.depthTexture,fe=xe&&xe.isDepthTexture?xe.type:null,Ce=S(E.stencilBuffer,fe),Ne=E.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;he(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ee(E),Ce,E.width,E.height):K?i.renderbufferStorageMultisample(i.RENDERBUFFER,ee(E),Ce,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,Ce,E.width,E.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Ne,i.RENDERBUFFER,U)}else{const xe=E.textures;for(let fe=0;fe<xe.length;fe++){const Ce=xe[fe],Ne=r.convert(Ce.format,Ce.colorSpace),le=r.convert(Ce.type),ce=b(Ce.internalFormat,Ne,le,Ce.normalized,Ce.colorSpace);he(E)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ee(E),ce,E.width,E.height):K?i.renderbufferStorageMultisample(i.RENDERBUFFER,ee(E),ce,E.width,E.height):i.renderbufferStorage(i.RENDERBUFFER,ce,E.width,E.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function ue(U,E,K){const xe=E.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(i.FRAMEBUFFER,U),!(E.depthTexture&&E.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const fe=n.get(E.depthTexture);fe.__renderTarget=E;const Ce=xe?E.depthTexture.image[0]:E.depthTexture.image;(!fe.__webglTexture||Ce.width!==E.width||Ce.height!==E.height)&&(Ce.width=E.width,Ce.height=E.height,E.depthTexture.needsUpdate=!0),xe?F(E.depthTexture,0):Y(E.depthTexture,0);const Ne=fe.__webglTexture,le=ee(E),ce=xe?i.TEXTURE_CUBE_MAP_POSITIVE_X+K:i.TEXTURE_2D,Le=E.depthTexture.format===ki?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;if(E.depthTexture.format===zi)he(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Le,ce,Ne,0,le):i.framebufferTexture2D(i.FRAMEBUFFER,Le,ce,Ne,0);else if(E.depthTexture.format===ki)he(E)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Le,ce,Ne,0,le):i.framebufferTexture2D(i.FRAMEBUFFER,Le,ce,Ne,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function ze(U){const E=n.get(U),K=U.isWebGLCubeRenderTarget===!0;if(E.__boundDepthTexture!==U.depthTexture){const xe=U.depthTexture;if(E.__depthDisposeCallback&&E.__depthDisposeCallback(),xe){const fe=()=>{delete E.__boundDepthTexture,delete E.__depthDisposeCallback,xe.removeEventListener("dispose",fe)};xe.addEventListener("dispose",fe),E.__depthDisposeCallback=fe}E.__boundDepthTexture=xe}if(U.depthTexture&&!E.__autoAllocateDepthBuffer)if(K)for(let xe=0;xe<6;xe++)ue(E.__webglFramebuffer[xe],U,xe);else U.texture.mipmaps.length>0?ue(E.__webglFramebuffer[0],U,0):ue(E.__webglFramebuffer,U,0);else if(K){E.__webglDepthbuffer=[];for(let xe=0;xe<6;xe++)if(t.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer[xe]),E.__webglDepthbuffer[xe]===void 0)E.__webglDepthbuffer[xe]=i.createRenderbuffer(),ae(E.__webglDepthbuffer[xe],U,!1);else{const fe=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Ce=E.__webglDepthbuffer[xe];i.bindRenderbuffer(i.RENDERBUFFER,Ce),i.framebufferRenderbuffer(i.FRAMEBUFFER,fe,i.RENDERBUFFER,Ce)}}else if(U.texture.mipmaps.length>0?t.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer[0]):t.bindFramebuffer(i.FRAMEBUFFER,E.__webglFramebuffer),E.__webglDepthbuffer===void 0)E.__webglDepthbuffer=i.createRenderbuffer(),ae(E.__webglDepthbuffer,U,!1);else{const fe=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Ce=E.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Ce),i.framebufferRenderbuffer(i.FRAMEBUFFER,fe,i.RENDERBUFFER,Ce)}t.bindFramebuffer(i.FRAMEBUFFER,null)}function qe(U,E,K){const xe=n.get(U);E!==void 0&&Ee(xe.__webglFramebuffer,U,U.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),K!==void 0&&ze(U)}function st(U){const E=U.texture,K=n.get(U),xe=n.get(E);U.addEventListener("dispose",k),L(U);const fe=U.textures,Ce=U.isWebGLCubeRenderTarget===!0,Ne=fe.length>1;if(Ne||(xe.__webglTexture===void 0&&(xe.__webglTexture=i.createTexture()),xe.__version=E.version,o.memory.textures++),Ce){K.__webglFramebuffer=[];for(let le=0;le<6;le++)if(E.mipmaps.length>0){K.__webglFramebuffer[le]=[];for(let ce=0;ce<E.mipmaps.length;ce++)K.__webglFramebuffer[le][ce]=i.createFramebuffer()}else K.__webglFramebuffer[le]=i.createFramebuffer()}else{if(E.mipmaps.length>0){K.__webglFramebuffer=[];for(let le=0;le<E.mipmaps.length;le++)K.__webglFramebuffer[le]=i.createFramebuffer()}else K.__webglFramebuffer=i.createFramebuffer();if(Ne)for(let le=0,ce=fe.length;le<ce;le++){const Le=n.get(fe[le]);Le.__webglTexture===void 0&&(Le.__webglTexture=i.createTexture(),o.memory.textures++)}if(U.samples>0&&he(U)===!1){K.__webglMultisampledFramebuffer=i.createFramebuffer(),K.__webglColorRenderbuffer=[],t.bindFramebuffer(i.FRAMEBUFFER,K.__webglMultisampledFramebuffer);for(let le=0;le<fe.length;le++){const ce=fe[le];K.__webglColorRenderbuffer[le]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,K.__webglColorRenderbuffer[le]);const Le=r.convert(ce.format,ce.colorSpace),B=r.convert(ce.type),de=b(ce.internalFormat,Le,B,ce.normalized,ce.colorSpace,U.isXRRenderTarget===!0),re=ee(U);i.renderbufferStorageMultisample(i.RENDERBUFFER,re,de,U.width,U.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+le,i.RENDERBUFFER,K.__webglColorRenderbuffer[le])}i.bindRenderbuffer(i.RENDERBUFFER,null),U.depthBuffer&&(K.__webglDepthRenderbuffer=i.createRenderbuffer(),ae(K.__webglDepthRenderbuffer,U,!0)),t.bindFramebuffer(i.FRAMEBUFFER,null)}}if(Ce){t.bindTexture(i.TEXTURE_CUBE_MAP,xe.__webglTexture),Ve(i.TEXTURE_CUBE_MAP,E);for(let le=0;le<6;le++)if(E.mipmaps.length>0)for(let ce=0;ce<E.mipmaps.length;ce++)Ee(K.__webglFramebuffer[le][ce],U,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+le,ce);else Ee(K.__webglFramebuffer[le],U,E,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+le,0);M(E)?_(i.TEXTURE_CUBE_MAP):E.mipmaps.length>0&&i.texParameteri(i.TEXTURE_CUBE_MAP,i.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),t.unbindTexture()}else if(Ne){for(let le=0,ce=fe.length;le<ce;le++){const Le=fe[le],B=n.get(Le);let de=i.TEXTURE_2D;(U.isWebGL3DRenderTarget||U.isWebGLArrayRenderTarget)&&(de=U.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(de,B.__webglTexture),Ve(de,Le),Ee(K.__webglFramebuffer,U,Le,i.COLOR_ATTACHMENT0+le,de,0),M(Le)&&_(de)}t.unbindTexture()}else{let le=i.TEXTURE_2D;if((U.isWebGL3DRenderTarget||U.isWebGLArrayRenderTarget)&&(le=U.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),t.bindTexture(le,xe.__webglTexture),Ve(le,E),E.mipmaps.length>0)for(let ce=0;ce<E.mipmaps.length;ce++)Ee(K.__webglFramebuffer[ce],U,E,i.COLOR_ATTACHMENT0,le,ce);else Ee(K.__webglFramebuffer,U,E,i.COLOR_ATTACHMENT0,le,0);M(E)?_(le):E.mipmaps.length>0&&i.texParameteri(le,i.TEXTURE_MAX_LEVEL,E.mipmaps.length-1),t.unbindTexture()}U.depthBuffer&&ze(U)}function W(U){const E=U.textures;for(let K=0,xe=E.length;K<xe;K++){const fe=E[K];if(M(fe)&&fe.mipmapsAutoUpdate===!0){const Ce=w(U),Ne=n.get(fe).__webglTexture;t.bindTexture(Ce,Ne),_(Ce),t.unbindTexture()}}}const bt=[];function rt(U){if(U.samples>0){if(he(U)===!1){const E=U.textures,K=U.width,xe=U.height;let fe=i.COLOR_BUFFER_BIT;const Ce=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Ne=n.get(U),le=E.length>1;if(le)for(let Le=0;Le<E.length;Le++)t.bindFramebuffer(i.FRAMEBUFFER,Ne.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Le,i.RENDERBUFFER,null),t.bindFramebuffer(i.FRAMEBUFFER,Ne.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Le,i.TEXTURE_2D,null,0);t.bindFramebuffer(i.READ_FRAMEBUFFER,Ne.__webglMultisampledFramebuffer),U.texture.mipmaps.length>0?t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ne.__webglFramebuffer[0]):t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ne.__webglFramebuffer);for(let Le=0;Le<E.length;Le++){if(U.resolveDepthBuffer&&(U.depthBuffer&&(fe|=i.DEPTH_BUFFER_BIT),U.stencilBuffer&&U.resolveStencilBuffer&&(fe|=i.STENCIL_BUFFER_BIT)),le){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Ne.__webglColorRenderbuffer[Le]);const B=n.get(E[Le]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,B,0)}i.blitFramebuffer(0,0,K,xe,0,0,K,xe,fe,i.NEAREST),l===!0&&(bt.length=0,bt.push(i.COLOR_ATTACHMENT0+Le),U.depthBuffer&&U.storeMultisampledDepthBuffer===!1&&bt.push(Ce),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,bt))}if(t.bindFramebuffer(i.READ_FRAMEBUFFER,null),t.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),le)for(let Le=0;Le<E.length;Le++){t.bindFramebuffer(i.FRAMEBUFFER,Ne.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+Le,i.RENDERBUFFER,Ne.__webglColorRenderbuffer[Le]);const B=n.get(E[Le]).__webglTexture;t.bindFramebuffer(i.FRAMEBUFFER,Ne.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+Le,i.TEXTURE_2D,B,0)}t.bindFramebuffer(i.DRAW_FRAMEBUFFER,Ne.__webglMultisampledFramebuffer)}else if(U.depthBuffer&&U.storeMultisampledDepthBuffer===!1&&l){const E=U.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[E])}}}function ee(U){return Math.min(s.maxSamples,U.samples)}function he(U){const E=n.get(U);return U.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&E.__useRenderToTexture!==!1}function Qe(U){const E=o.render.frame;u.get(U)!==E&&(u.set(U,E),U.update())}function He(U,E){const K=U.colorSpace,xe=U.format,fe=U.type;return U.isCompressedTexture===!0||U.isVideoTexture===!0||K!==Pa&&K!==Oi&&(ft.getTransfer(K)===xt?(xe!==ni||fe!==An)&&tt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):gt("WebGLTextures: Unsupported texture color space:",K)),E}function et(U){return typeof HTMLImageElement<"u"&&U instanceof HTMLImageElement?(c.width=U.naturalWidth||U.width,c.height=U.naturalHeight||U.height):typeof VideoFrame<"u"&&U instanceof VideoFrame?(c.width=U.displayWidth,c.height=U.displayHeight):(c.width=U.width,c.height=U.height),c}this.allocateTextureUnit=Re,this.resetTextureUnits=j,this.getTextureUnits=ie,this.setTextureUnits=_e,this.setTexture2D=Y,this.setTexture2DArray=se,this.setTexture3D=C,this.setTextureCube=F,this.rebindTextures=qe,this.setupRenderTarget=st,this.updateRenderTargetMipmap=W,this.updateMultisampleRenderTarget=rt,this.setupDepthRenderbuffer=ze,this.setupFrameBufferTexture=Ee,this.useMultisampledRTT=he,this.dispose=O}function gS(i,e){function t(n,s=Oi){let r;const o=ft.getTransfer(s);if(n===An)return i.UNSIGNED_BYTE;if(n===Iu)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Du)return i.UNSIGNED_SHORT_5_5_5_1;if(n===np)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===ip)return i.UNSIGNED_INT_10F_11F_11F_REV;if(n===ep)return i.BYTE;if(n===tp)return i.SHORT;if(n===Jr)return i.UNSIGNED_SHORT;if(n===Lu)return i.INT;if(n===si)return i.UNSIGNED_INT;if(n===Hn)return i.FLOAT;if(n===fn)return i.HALF_FLOAT;if(n===sp)return i.ALPHA;if(n===rp)return i.RGB;if(n===ni)return i.RGBA;if(n===zi)return i.DEPTH_COMPONENT;if(n===ki)return i.DEPTH_STENCIL;if(n===Nu)return i.RED;if(n===Uu)return i.RED_INTEGER;if(n===ds)return i.RG;if(n===Ou)return i.RG_INTEGER;if(n===Fu)return i.RGBA_INTEGER;if(n===Ma||n===Sa||n===ya||n===wa)if(o===xt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Ma)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Sa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===ya)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===wa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Ma)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Sa)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===ya)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===wa)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Cc||n===Pc||n===Lc||n===Ic)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Cc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Pc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Lc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Ic)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Dc||n===Nc||n===Uc||n===Oc||n===Fc||n===Aa||n===kc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Dc||n===Nc)return o===xt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Uc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Oc)return r.COMPRESSED_R11_EAC;if(n===Fc)return r.COMPRESSED_SIGNED_R11_EAC;if(n===Aa)return r.COMPRESSED_RG11_EAC;if(n===kc)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Bc||n===zc||n===Gc||n===Hc||n===Vc||n===Wc||n===Xc||n===qc||n===Yc||n===$c||n===Kc||n===Zc||n===Jc||n===Qc)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Bc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===zc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Gc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Hc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Vc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Wc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Xc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===qc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Yc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===$c)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Kc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Zc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Jc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Qc)return o===xt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===jc||n===eu||n===tu)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===jc)return o===xt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===eu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===tu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===nu||n===iu||n===Ra||n===su)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===nu)return r.COMPRESSED_RED_RGTC1_EXT;if(n===iu)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ra)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===su)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===nr?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:t}}const _S=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,vS=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class xS{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new bp(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new Cn({vertexShader:_S,fragmentShader:vS,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new pe(new Ct(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class MS extends _s{constructor(e,t){super();const n=this;let s=null,r=1,o=null,a="local-floor",l=1,c=null,u=null,f=null,d=null,h=null,g=null;const v=typeof XRWebGLBinding<"u",p=new xS,m={},x=t.getContextAttributes();let M=null,_=null;const w=[],b=[],S=new me;let y=null,L=null;const T=new En;T.viewport=new Lt;const I=new En;I.viewport=new Lt;const k=[T,I],P=new Cg;let A=null,O=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(J){let Y=w[J];return Y===void 0&&(Y=new ml,w[J]=Y),Y.getTargetRaySpace()},this.getControllerGrip=function(J){let Y=w[J];return Y===void 0&&(Y=new ml,w[J]=Y),Y.getGripSpace()},this.getHand=function(J){let Y=w[J];return Y===void 0&&(Y=new ml,w[J]=Y),Y.getHandSpace()};function z(J){const Y=b.indexOf(J.inputSource);if(Y===-1)return;const se=w[Y];se!==void 0&&(se.update(J.inputSource,J.frame,c||o),se.dispatchEvent({type:J.type,data:J.inputSource}))}function H(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",H),s.removeEventListener("inputsourceschange",ne);for(let J=0;J<w.length;J++){const Y=b[J];Y!==null&&(b[J]=null,w[J].disconnect(Y))}A=null,O=null,p.reset();for(const J in m)delete m[J];if(e.setRenderTarget(M),h=null,d=null,f=null,s=null,_=null,Re.stop(),n.isPresenting=!1,e.setPixelRatio(y),e.setSize(S.width,S.height,!1),L!==null){const J=L.camera;J.fov=L.fov,J.zoom=L.zoom,J.updateProjectionMatrix(),L=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(J){r=J,n.isPresenting===!0&&tt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(J){a=J,n.isPresenting===!0&&tt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(J){c=J},this.getBaseLayer=function(){return d!==null?d:h},this.getBinding=function(){return f===null&&v&&(f=new XRWebGLBinding(s,t)),f},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(J){if(s=J,s!==null){if(M=e.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",H),s.addEventListener("inputsourceschange",ne),x.xrCompatible!==!0&&await t.makeXRCompatible(),y=e.getPixelRatio(),e.getSize(S),v&&"createProjectionLayer"in XRWebGLBinding.prototype){let se=null,C=null,F=null;x.depth&&(F=x.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,se=x.stencil?ki:zi,C=x.stencil?nr:si);const $={colorFormat:t.RGBA8,depthFormat:F,scaleFactor:r};f=this.getBinding(),d=f.createProjectionLayer($),s.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),_=new dn(d.textureWidth,d.textureHeight,{format:ni,type:An,depthTexture:new ir(d.textureWidth,d.textureHeight,C,void 0,void 0,void 0,void 0,void 0,void 0,se),stencilBuffer:x.stencil,colorSpace:e.outputColorSpace,samples:x.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{const se={antialias:x.antialias,alpha:!0,depth:x.depth,stencil:x.stencil,framebufferScaleFactor:r};h=new XRWebGLLayer(s,t,se),s.updateRenderState({baseLayer:h}),e.setPixelRatio(1),e.setSize(h.framebufferWidth,h.framebufferHeight,!1),_=new dn(h.framebufferWidth,h.framebufferHeight,{format:ni,type:An,colorSpace:e.outputColorSpace,stencilBuffer:x.stencil,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),Re.setContext(s),Re.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function ne(J){for(let Y=0;Y<J.removed.length;Y++){const se=J.removed[Y],C=b.indexOf(se);C>=0&&(b[C]=null,w[C].disconnect(se))}for(let Y=0;Y<J.added.length;Y++){const se=J.added[Y];let C=b.indexOf(se);if(C===-1){for(let $=0;$<w.length;$++)if($>=b.length){b.push(se),C=$;break}else if(b[$]===null){b[$]=se,C=$;break}if(C===-1)break}const F=w[C];F&&F.connect(se)}}function q(J,Y){Y===null?J.matrixWorld.copy(J.matrix):J.matrixWorld.multiplyMatrices(Y.matrixWorld,J.matrix),J.matrixWorldInverse.copy(J.matrixWorld).invert()}this.updateCamera=function(J){if(s===null)return;let Y=J.near,se=J.far;p.texture!==null&&(p.depthNear>0&&(Y=p.depthNear),p.depthFar>0&&(se=p.depthFar)),P.near=I.near=T.near=Y,P.far=I.far=T.far=se,(A!==P.near||O!==P.far)&&(s.updateRenderState({depthNear:P.near,depthFar:P.far}),A=P.near,O=P.far),P.layers.mask=J.layers.mask|6,T.layers.mask=P.layers.mask&-5,I.layers.mask=P.layers.mask&-3;const C=J.parent,F=P.cameras;q(P,C);for(let $=0;$<F.length;$++)q(F[$],C);P.projectionMatrix.copy(T.projectionMatrix),P.projectionMatrixInverse.copy(T.projectionMatrixInverse),L===null&&J.isPerspectiveCamera&&(L={camera:J,fov:J.fov,zoom:J.zoom}),j(J,P,C)};function j(J,Y,se){se===null?J.matrix.copy(Y.matrixWorld):(J.matrix.copy(se.matrixWorld),J.matrix.invert(),J.matrix.multiply(Y.matrixWorld)),J.matrix.decompose(J.position,J.quaternion,J.scale),J.updateMatrixWorld(!0),J.projectionMatrix.copy(Y.projectionMatrix),J.projectionMatrixInverse.copy(Y.projectionMatrixInverse),J.isPerspectiveCamera&&(J.fov=Na*2*Math.atan(1/J.projectionMatrix.elements[5]),J.zoom=1)}this.getCamera=function(){return P},this.getFoveation=function(){if(!(d===null&&h===null))return l},this.setFoveation=function(J){l=J,d!==null&&(d.fixedFoveation=J),h!==null&&h.fixedFoveation!==void 0&&(h.fixedFoveation=J)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(P)},this.getCameraTexture=function(J){return m[J]};let ie=null;function _e(J,Y){if(u=Y.getViewerPose(c||o),g=Y,u!==null){const se=u.views;h!==null&&(e.setRenderTargetFramebuffer(_,h.framebuffer),e.setRenderTarget(_));let C=!1;se.length!==P.cameras.length&&(P.cameras.length=0,C=!0);for(let ye=0;ye<se.length;ye++){const Ve=se[ye];let Fe=null;if(h!==null)Fe=h.getViewport(Ve);else{const Me=f.getViewSubImage(d,Ve);Fe=Me.viewport,ye===0&&(e.setRenderTargetTextures(_,Me.colorTexture,Me.depthStencilTexture),e.setRenderTarget(_))}let oe=k[ye];oe===void 0&&(oe=new En,oe.layers.enable(ye),oe.viewport=new Lt,k[ye]=oe),oe.matrix.fromArray(Ve.transform.matrix),oe.matrix.decompose(oe.position,oe.quaternion,oe.scale),oe.projectionMatrix.fromArray(Ve.projectionMatrix),oe.projectionMatrixInverse.copy(oe.projectionMatrix).invert(),oe.viewport.set(Fe.x,Fe.y,Fe.width,Fe.height),ye===0&&(P.matrix.copy(oe.matrix),P.matrix.decompose(P.position,P.quaternion,P.scale)),C===!0&&P.cameras.push(oe)}const F=s.enabledFeatures;if(F&&F.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&v){f=n.getBinding();const ye=f.getDepthInformation(se[0]);ye&&ye.isValid&&ye.texture&&p.init(ye,s.renderState)}if(F&&F.includes("camera-access")&&v){e.state.unbindTexture(),f=n.getBinding();for(let ye=0;ye<se.length;ye++){const Ve=se[ye].camera;if(Ve){let Fe=m[Ve];Fe||(Fe=new bp,m[Ve]=Fe);const oe=f.getCameraImage(Ve);Fe.sourceTexture=oe}}}}for(let se=0;se<w.length;se++){const C=b[se],F=w[se];C!==null&&F!==void 0&&F.update(C,Y,c||o)}ie&&ie(J,Y),Y.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:Y}),g=null}const Re=new Bp;Re.setAnimationLoop(_e),this.setAnimationLoop=function(J){ie=J},this.dispose=function(){}}}const SS=new Mt,Kp=new nt;Kp.set(-1,0,0,0,1,0,0,0,1);function yS(i,e){function t(p,m){p.matrixAutoUpdate===!0&&p.updateMatrix(),m.value.copy(p.matrix)}function n(p,m){m.color.getRGB(p.fogColor.value,Op(i)),m.isFog?(p.fogNear.value=m.near,p.fogFar.value=m.far):m.isFogExp2&&(p.fogDensity.value=m.density)}function s(p,m,x,M,_){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?r(p,m):m.isMeshLambertMaterial?(r(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(r(p,m),f(p,m)):m.isMeshPhongMaterial?(r(p,m),u(p,m),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(r(p,m),d(p,m),m.isMeshPhysicalMaterial&&h(p,m,_)):m.isMeshMatcapMaterial?(r(p,m),g(p,m)):m.isMeshDepthMaterial?r(p,m):m.isMeshDistanceMaterial?(r(p,m),v(p,m)):m.isMeshNormalMaterial?r(p,m):m.isLineBasicMaterial?(o(p,m),m.isLineDashedMaterial&&a(p,m)):m.isPointsMaterial?l(p,m,x,M):m.isSpriteMaterial?c(p,m):m.isShadowMaterial?(p.color.value.copy(m.color),p.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function r(p,m){p.opacity.value=m.opacity,m.color&&p.diffuse.value.copy(m.color),m.emissive&&p.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(p.map.value=m.map,t(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,t(m.alphaMap,p.alphaMapTransform)),m.bumpMap&&(p.bumpMap.value=m.bumpMap,t(m.bumpMap,p.bumpMapTransform),p.bumpScale.value=m.bumpScale,m.side===hn&&(p.bumpScale.value*=-1)),m.normalMap&&(p.normalMap.value=m.normalMap,t(m.normalMap,p.normalMapTransform),p.normalScale.value.copy(m.normalScale),m.side===hn&&p.normalScale.value.negate()),m.displacementMap&&(p.displacementMap.value=m.displacementMap,t(m.displacementMap,p.displacementMapTransform),p.displacementScale.value=m.displacementScale,p.displacementBias.value=m.displacementBias),m.emissiveMap&&(p.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,p.emissiveMapTransform)),m.specularMap&&(p.specularMap.value=m.specularMap,t(m.specularMap,p.specularMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest);const x=e.get(m),M=x.envMap,_=x.envMapRotation;M&&(p.envMap.value=M,p.envMapRotation.value.setFromMatrix4(SS.makeRotationFromEuler(_)).transpose(),M.isCubeTexture&&M.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(Kp),p.reflectivity.value=m.reflectivity,p.ior.value=m.ior,p.refractionRatio.value=m.refractionRatio),m.lightMap&&(p.lightMap.value=m.lightMap,p.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,p.lightMapTransform)),m.aoMap&&(p.aoMap.value=m.aoMap,p.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,p.aoMapTransform))}function o(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,m.map&&(p.map.value=m.map,t(m.map,p.mapTransform))}function a(p,m){p.dashSize.value=m.dashSize,p.totalSize.value=m.dashSize+m.gapSize,p.scale.value=m.scale}function l(p,m,x,M){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.size.value=m.size*x,p.scale.value=M*.5,m.map&&(p.map.value=m.map,t(m.map,p.uvTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,t(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function c(p,m){p.diffuse.value.copy(m.color),p.opacity.value=m.opacity,p.rotation.value=m.rotation,m.map&&(p.map.value=m.map,t(m.map,p.mapTransform)),m.alphaMap&&(p.alphaMap.value=m.alphaMap,t(m.alphaMap,p.alphaMapTransform)),m.alphaTest>0&&(p.alphaTest.value=m.alphaTest)}function u(p,m){p.specular.value.copy(m.specular),p.shininess.value=Math.max(m.shininess,1e-4)}function f(p,m){m.gradientMap&&(p.gradientMap.value=m.gradientMap)}function d(p,m){p.metalness.value=m.metalness,m.metalnessMap&&(p.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,p.metalnessMapTransform)),p.roughness.value=m.roughness,m.roughnessMap&&(p.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,p.roughnessMapTransform)),m.envMap&&(p.envMapIntensity.value=m.envMapIntensity)}function h(p,m,x){p.ior.value=m.ior,m.diffuseRoughness>0&&(p.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),m.sheen>0&&(p.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),p.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(p.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,p.sheenColorMapTransform)),m.sheenRoughnessMap&&(p.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,p.sheenRoughnessMapTransform))),m.clearcoat>0&&(p.clearcoat.value=m.clearcoat,p.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(p.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,p.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(p.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===hn&&p.clearcoatNormalScale.value.negate())),m.dispersion>0&&(p.dispersion.value=m.dispersion),m.retroreflectivity>0&&(p.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(p.iridescence.value=m.iridescence,p.iridescenceIOR.value=m.iridescenceIOR,p.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(p.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,p.iridescenceMapTransform)),m.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),m.transmission>0&&(p.transmission.value=m.transmission,p.transmissionSamplerMap.value=x.texture,p.transmissionSamplerSize.value.set(x.width,x.height),m.transmissionMap&&(p.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,p.transmissionMapTransform)),p.thickness.value=m.thickness,m.thicknessMap&&(p.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=m.attenuationDistance,p.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(p.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(p.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=m.specularIntensity,p.specularColor.value.copy(m.specularColor),m.specularColorMap&&(p.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,p.specularColorMapTransform)),m.specularIntensityMap&&(p.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,m){m.matcap&&(p.matcap.value=m.matcap)}function v(p,m){const x=e.get(m).light;p.referencePosition.value.setFromMatrixPosition(x.matrixWorld),p.nearDistance.value=x.shadow.camera.near,p.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function wS(i,e,t,n){let s={},r={};function o(x,M){const _=M.program;n.uniformBlockBinding(x,_,s[x.id])}function a(x,M){let _=s[x.id];_===void 0&&(g(x),_=l(x),s[x.id]=_,x.addEventListener("dispose",p));const w=M.program;n.updateUBOMapping(x,w);const b=e.render.frame;r[x.id]!==b&&(c(x),r[x.id]=b)}function l(x){const M=i.createBuffer(),_=x.__size,w=x.usage;return i.bindBuffer(i.UNIFORM_BUFFER,M),i.bufferData(i.UNIFORM_BUFFER,_,w),i.bindBuffer(i.UNIFORM_BUFFER,null),M}function c(x){const M=s[x.id],_=x.uniforms,w=x.__cache;i.bindBuffer(i.UNIFORM_BUFFER,M);for(let b=0,S=_.length;b<S;b++){const y=_[b];if(Array.isArray(y))for(let L=0,T=y.length;L<T;L++)u(y[L],b,L,w);else u(y,b,0,w)}i.bindBuffer(i.UNIFORM_BUFFER,null)}function u(x,M,_,w){if(d(x,M,_,w)===!0){const b=x.__offset,S=x.value;if(Array.isArray(S)){let y=0;for(let L=0;L<S.length;L++){const T=S[L],I=v(T,!0);f(T,x.__data,y),y+=I.storage/Float32Array.BYTES_PER_ELEMENT}}else f(S,x.__data,0);i.bufferSubData(i.UNIFORM_BUFFER,b,x.__data)}}function f(x,M,_){typeof x=="number"||typeof x=="boolean"?M[_]=x:x.isMatrix3?(M[_]=x.elements[0],M[_+1]=x.elements[1],M[_+2]=x.elements[2],M[_+3]=0,M[_+4]=x.elements[3],M[_+5]=x.elements[4],M[_+6]=x.elements[5],M[_+7]=0,M[_+8]=x.elements[6],M[_+9]=x.elements[7],M[_+10]=x.elements[8],M[_+11]=0):ArrayBuffer.isView(x)?M.set(x.subarray(0,M.length-_),_):x.toArray(M,_)}function d(x,M,_,w){const b=x.value,S=M+"_"+_;if(Array.isArray(b)){w[S]===void 0&&(w[S]=[]);const y=w[S];let L=!1;for(let T=0;T<b.length;T++)h(b[T],y,T)===!0&&(L=!0);return L}return h(b,w,S)}function h(x,M,_){if(M[_]===void 0)return typeof x=="number"||typeof x=="boolean"?M[_]=x:ArrayBuffer.isView(x)?M[_]=x.slice():M[_]=x.clone(),!0;{const w=M[_];if(typeof x=="number"||typeof x=="boolean"){if(w!==x)return M[_]=x,!0}else{if(ArrayBuffer.isView(x))return!0;if(w.equals(x)===!1)return w.copy(x),!0}}return!1}function g(x){const M=x.uniforms;let _=0;const w=16;for(let S=0,y=M.length;S<y;S++){const L=Array.isArray(M[S])?M[S]:[M[S]];for(let T=0,I=L.length;T<I;T++){const k=L[T],P=Array.isArray(k.value)?k.value:[k.value],A=Array.isArray(M[S])||Array.isArray(k.value);let O=_;for(let H=0,ne=P.length;H<ne;H++){const q=P[H],j=v(q,A),ie=_%w,_e=ie%j.boundary,Re=ie+_e;_+=_e,Re!==0&&w-Re<j.storage&&(_+=w-Re),H===0&&(O=_),_+=j.storage}const z=k.type==="int"?Int32Array:k.type==="uint"?Uint32Array:Float32Array;k.__data=new z((_-O)/Float32Array.BYTES_PER_ELEMENT),k.__offset=O}}const b=_%w;return b>0&&(_+=w-b),x.__size=_,x.__cache={},this}function v(x,M){const _={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(_.boundary=4,_.storage=4):x.isVector2?(_.boundary=8,_.storage=8):x.isVector3||x.isColor?(_.boundary=16,_.storage=12):x.isVector4?(_.boundary=16,_.storage=16):x.isMatrix3?(_.boundary=16,_.storage=48):x.isMatrix4?(_.boundary=16,_.storage=64):x.isTexture?tt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(x)?(_.boundary=16,_.storage=x.byteLength):tt("WebGLRenderer: Unsupported uniform value type.",x),M===!0&&(_.boundary=16,_.storage=Math.ceil(_.storage/16)*16),_}function p(x){const M=x.target;M.removeEventListener("dispose",p),i.deleteBuffer(s[M.id]),delete s[M.id],delete r[M.id]}function m(){for(const x in s)i.deleteBuffer(s[x]);s={},r={}}return{bind:o,update:a,dispose:m}}const bS=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Jn=null;function ES(){return Jn===null&&(Jn=new Mp(bS,16,16,ds,fn),Jn.name="DFG_LUT",Jn.minFilter=vn,Jn.magFilter=vn,Jn.wrapS=ti,Jn.wrapT=ti,Jn.generateMipmaps=!1,Jn.needsUpdate=!0),Jn}class TS{constructor(e={}){const{canvas:t=dm(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:d=!1,outputBufferType:h=An}=e;this.isWebGLRenderer=!0;let g;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");g=n.getContextAttributes().alpha}else g=o;const v=h,p=new Set([Fu,Ou,Uu]),m=new Set([An,si,Jr,nr,Iu,Du]),x=new Uint32Array(4),M=new Int32Array(4),_={textures:[],min:[],max:[],resolution:[]};let w=null,b=null;const S=[],y=[];let L=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=vi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const T=this;let I=!1,k=null,P=null,A=null,O=null;this._outputColorSpace=gn;let z=0,H=0,ne=null,q=-1,j=null;const ie=new Lt,_e=new Lt;let Re=null;const J=new Xe(0);let Y=0,se=t.width,C=t.height,F=1,$=null,Ae=null;const ye=new Lt(0,0,se,C),Ve=new Lt(0,0,se,C);let Fe=!1;const oe=new jr,Me=new zu;let ve=!1,Oe=!1;const Ee=new Mt,ae=new D,ue=new Lt,ze={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let qe=!1;function st(){return ne===null?F:1}let W=n;function bt(R,X){return t.getContext(R,X)}let rt,ee,he,Qe,He,et,U,E,K,xe,fe,Ce,Ne,le,ce,Le,B,de,re,Ie,Te,Pe,Je;try{const R={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:u,failIfMajorPerformanceCaveat:f};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${wu}`),t.addEventListener("webglcontextlost",je,!1),t.addEventListener("webglcontextrestored",ot,!1),t.addEventListener("webglcontextcreationerror",ke,!1),W===null){const X="webgl2";if(W=bt(X,R),W===null)throw bt(X)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}at()}catch(R){throw t.removeEventListener("webglcontextlost",je,!1),t.removeEventListener("webglcontextrestored",ot,!1),t.removeEventListener("webglcontextcreationerror",ke,!1),gt("WebGLRenderer: "+R.message),R}function at(){rt=new Cx(W),rt.init(),Te=new gS(W,rt),ee=new vx(W,rt,e,Te),he=new pS(W,rt),ee.reversedDepthBuffer&&d&&he.buffers.depth.setReversed(!0),P=W.createFramebuffer(),A=W.createFramebuffer(),O=W.createFramebuffer(),Qe=new Ix(W),He=new eS,et=new mS(W,rt,he,He,ee,Te,Qe),U=new Rx(T),E=new Ng(W),Pe=new gx(W,E),K=new Px(W,E,Qe,Pe),xe=new Nx(W,K,E,Pe,Qe),de=new Dx(W,ee,et),ce=new xx(He),fe=new jM(T,U,rt,ee,Pe,ce),Ce=new yS(T,He),Ne=new nS,le=new lS(rt),B=new mx(T,U,he,xe,g,l),Le=new dS(T,xe,ee),Je=new wS(W,Qe,ee,he),re=new _x(W,rt,Qe),Ie=new Lx(W,rt,Qe),Qe.programs=fe.programs,T.capabilities=ee,T.extensions=rt,T.properties=He,T.renderLists=Ne,T.shadowMap=Le,T.state=he,T.info=Qe}v!==An&&(L=new Ox(v,t.width,t.height,a,s,r));const we=new MS(T,W);this.xr=we,this.getContext=function(){return W},this.getContextAttributes=function(){return W.getContextAttributes()},this.forceContextLoss=function(){const R=rt.get("WEBGL_lose_context");R&&R.loseContext()},this.forceContextRestore=function(){const R=rt.get("WEBGL_lose_context");R&&R.restoreContext()},this.getPixelRatio=function(){return F},this.setPixelRatio=function(R){R!==void 0&&(F=R,this.setSize(se,C,!1))},this.getSize=function(R){return R.set(se,C)},this.setSize=function(R,X,te=!0){if(we.isPresenting){tt("WebGLRenderer: Can't change size while VR device is presenting.");return}se=R,C=X,t.width=Math.floor(R*F),t.height=Math.floor(X*F),te===!0&&(t.style.width=R+"px",t.style.height=X+"px"),L!==null&&L.setSize(t.width,t.height),this.setViewport(0,0,R,X)},this.getDrawingBufferSize=function(R){return R.set(se*F,C*F).floor()},this.setDrawingBufferSize=function(R,X,te){se=R,C=X,F=te,t.width=Math.floor(R*te),t.height=Math.floor(X*te),this.setViewport(0,0,R,X)},this.setEffects=function(R){if(v===An){gt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(R){for(let X=0;X<R.length;X++)if(R[X].isOutputPass===!0){tt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(R||[])},this.getCurrentViewport=function(R){return R.copy(ie)},this.getViewport=function(R){return R.copy(ye)},this.setViewport=function(R,X,te,Z){R.isVector4?ye.set(R.x,R.y,R.z,R.w):ye.set(R,X,te,Z),he.viewport(ie.copy(ye).multiplyScalar(st()).round())},this.getScissor=function(R){return R.copy(Ve)},this.setScissor=function(R,X,te,Z){R.isVector4?Ve.set(R.x,R.y,R.z,R.w):Ve.set(R,X,te,Z),he.scissor(_e.copy(Ve).multiplyScalar(st()).round())},this.getScissorTest=function(){return Fe},this.setScissorTest=function(R){he.setScissorTest(Fe=R)},this.setOpaqueSort=function(R){$=R},this.setTransparentSort=function(R){Ae=R},this.getClearColor=function(R){return R.copy(B.getClearColor())},this.setClearColor=function(){B.setClearColor(...arguments)},this.getClearAlpha=function(){return B.getClearAlpha()},this.setClearAlpha=function(){B.setClearAlpha(...arguments)},this.clear=function(R=!0,X=!0,te=!0){let Z=0;if(R){let Q=!1;if(ne!==null){const Ue=ne.texture.format;Q=p.has(Ue)}if(Q){const Ue=ne.texture.type,Ye=m.has(Ue),De=B.getClearColor(),Ge=B.getClearAlpha(),Ze=De.r,it=De.g,dt=De.b;Ye?(x[0]=Ze,x[1]=it,x[2]=dt,x[3]=Ge,W.clearBufferuiv(W.COLOR,0,x)):(M[0]=Ze,M[1]=it,M[2]=dt,M[3]=Ge,W.clearBufferiv(W.COLOR,0,M))}else Z|=W.COLOR_BUFFER_BIT}X&&(Z|=W.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),te&&(Z|=W.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),Z!==0&&W.clear(Z)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(R){R.setRenderer(this),k=R},this.dispose=function(){t.removeEventListener("webglcontextlost",je,!1),t.removeEventListener("webglcontextrestored",ot,!1),t.removeEventListener("webglcontextcreationerror",ke,!1),B.dispose(),Ne.dispose(),le.dispose(),et.dispose(),He.dispose(),U.dispose(),xe.dispose(),K.dispose(),Pe.dispose(),Je.dispose(),fe.dispose(),we.dispose(),we.removeEventListener("sessionstart",rh),we.removeEventListener("sessionend",oh),Wi.stop()};function je(R){R.preventDefault(),Da("WebGLRenderer: Context Lost."),I=!0}function ot(){Da("WebGLRenderer: Context Restored."),I=!1;const R=Qe.autoReset,X=Le.enabled,te=Le.autoUpdate,Z=Le.needsUpdate,Q=Le.type;at(),Qe.autoReset=R,Le.enabled=X,Le.autoUpdate=te,Le.needsUpdate=Z,Le.type=Q}function ke(R){gt("WebGLRenderer: A WebGL context could not be created. Reason: ",R.statusMessage)}function St(R){const X=R.target;X.removeEventListener("dispose",St),Xt(X)}function Xt(R){wi(R),He.remove(R)}function wi(R){const X=He.get(R).programs;X!==void 0&&(X.forEach(function(te){fe.releaseProgram(te)}),R.isShaderMaterial&&fe.releaseShaderCache(R))}this.renderBufferDirect=function(R,X,te,Z,Q,Ue){X===null&&(X=ze);const Ye=Q.isMesh&&Q.matrixWorld.determinantAffine()<0,De=S0(R,X,te,Z,Q);he.setMaterial(Z,Ye);let Ge=te.index,Ze=1;if(Z.wireframe===!0){if(Ge=K.getWireframeAttribute(te),Ge===void 0)return;Ze=2}const it=te.drawRange,dt=te.attributes.position;let $e=it.start*Ze,pt=(it.start+it.count)*Ze;Ue!==null&&($e=Math.max($e,Ue.start*Ze),pt=Math.min(pt,(Ue.start+Ue.count)*Ze)),Ge!==null?($e=Math.max($e,0),pt=Math.min(pt,Ge.count)):dt!=null&&($e=Math.max($e,0),pt=Math.min(pt,dt.count));const Ft=pt-$e;if(Ft<0||Ft===1/0)return;Pe.setup(Q,Z,De,te,Ge);let Tt,Et=re;if(Ge!==null&&(Tt=E.get(Ge),Et=Ie,Et.setIndex(Tt)),Q.isMesh)Z.wireframe===!0?(he.setLineWidth(Z.wireframeLinewidth*st()),Et.setMode(W.LINES)):Et.setMode(W.TRIANGLES);else if(Q.isLine){let nn=Z.linewidth;nn===void 0&&(nn=1),he.setLineWidth(nn*st()),Q.isLineSegments?Et.setMode(W.LINES):Q.isLineLoop?Et.setMode(W.LINE_LOOP):Et.setMode(W.LINE_STRIP)}else Q.isPoints?Et.setMode(W.POINTS):Q.isSprite&&Et.setMode(W.TRIANGLES);if(Q.isBatchedMesh)if(rt.get("WEBGL_multi_draw"))Et.renderMultiDraw(Q._multiDrawStarts,Q._multiDrawCounts,Q._multiDrawCount);else{const nn=Q._multiDrawStarts,Ke=Q._multiDrawCounts,ln=Q._multiDrawCount,vt=Ge?E.get(Ge).bytesPerElement:1,Xi=He.get(Z).currentProgram.getUniforms();for(let sn=0;sn<ln;sn++)Xi.setValue(W,"_gl_DrawID",sn),Et.render(nn[sn]/vt,Ke[sn])}else if(Q.isInstancedMesh)Et.renderInstances($e,Ft,Q.count);else if(te.isInstancedBufferGeometry){const nn=te._maxInstanceCount!==void 0?te._maxInstanceCount:1/0,Ke=Math.min(te.instanceCount,nn);Et.renderInstances($e,Ft,Ke)}else Et.render($e,Ft)};function sh(R,X,te,Z){k!==null&&R.isNodeMaterial&&k.setObject(Z,R),ve===!0&&ce.setState(R,te,!1),R.transparent===!0&&R.side===_n&&R.forceSinglePass===!1?(R.side=hn,R.needsUpdate=!0,dr(R,X,Z),R.side=fs,R.needsUpdate=!0,dr(R,X,Z),R.side=_n):dr(R,X,Z)}this.compile=function(R,X,te=null){te===null&&(te=R),k!==null&&k.renderStart(R,X,te),b=le.get(te),b.init(X),y.push(b),te.traverseVisible(function(Q){Q.isLight&&Q.layers.test(X.layers)&&(b.pushLight(Q),Q.castShadow&&b.pushShadow(Q))}),R!==te&&R.traverseVisible(function(Q){Q.isLight&&Q.layers.test(X.layers)&&(b.pushLight(Q),Q.castShadow&&b.pushShadow(Q))}),b.setupLights(),k!==null&&k.updateLights(b.state.lightsArray),Oe=this.localClippingEnabled,ve=ce.init(this.clippingPlanes,Oe),ve===!0&&ce.setGlobalState(this.clippingPlanes,X),k!==null&&Le.render(b.state.shadowsArray,te,X);const Z=new Set;return R.traverse(function(Q){if(!(Q.isMesh||Q.isPoints||Q.isLine||Q.isSprite))return;const Ue=Q.material;if(Ue)if(Array.isArray(Ue))for(let Ye=0;Ye<Ue.length;Ye++){const De=Ue[Ye];sh(De,te,X,Q),Z.add(De)}else sh(Ue,te,X,Q),Z.add(Ue)}),b=y.pop(),k!==null&&k.renderEnd(),Z},this.compileAsync=function(R,X,te=null){const Z=this.compile(R,X,te);return new Promise(Q=>{function Ue(){if(Z.forEach(function(Ye){const Ge=He.get(Ye).currentProgram;(Ge===void 0||Ge.isReady())&&Z.delete(Ye)}),Z.size===0){Q(R);return}setTimeout(Ue,10)}rt.get("KHR_parallel_shader_compile")!==null?Ue():setTimeout(Ue,10)})};let Qa=null;function x0(R){Qa&&Qa(R)}function rh(){Wi.stop()}function oh(){Wi.start()}const Wi=new Bp;Wi.setAnimationLoop(x0),typeof self<"u"&&Wi.setContext(self),this.setAnimationLoop=function(R){Qa=R,we.setAnimationLoop(R),R===null?Wi.stop():Wi.start()},we.addEventListener("sessionstart",rh),we.addEventListener("sessionend",oh),this.render=function(R,X){if(X!==void 0&&X.isCamera!==!0){gt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;k!==null&&k.renderStart(R,X);const te=we.enabled===!0&&we.isPresenting===!0,Z=L!==null&&(ne===null||te)&&L.begin(T,ne);if(R.matrixWorldAutoUpdate===!0&&R.updateMatrixWorld(),X.parent===null&&X.matrixWorldAutoUpdate===!0&&X.updateMatrixWorld(),we.enabled===!0&&we.isPresenting===!0&&(L===null||L.isCompositing()===!1)&&(we.cameraAutoUpdate===!0&&we.updateCamera(X),X=we.getCamera()),R.isScene===!0&&R.onBeforeRender(T,R,X,ne),b=le.get(R,y.length),b.init(X),b.state.textureUnits=et.getTextureUnits(),y.push(b),Ee.multiplyMatrices(X.projectionMatrix,X.matrixWorldInverse),X.isArrayCamera?Me.setFromArrayCamera(X):oe.setFromProjectionMatrix(Ee,Vn,X.reversedDepth),Oe=this.localClippingEnabled,ve=ce.init(this.clippingPlanes,Oe),w=Ne.get(R,S.length),w.init(),S.push(w),this.info.render.frame++,we.enabled===!0&&we.isPresenting===!0){const Ye=T.xr.getDepthSensingMesh();Ye!==null&&ja(Ye,X,-1/0,T.sortObjects)}ja(R,X,0,T.sortObjects),w.finish(),k!==null&&k.updateLights(b.state.lightsArray),T.sortObjects===!0&&w.sort($,Ae),qe=we.enabled===!1||we.isPresenting===!1||we.hasDepthSensing()===!1,qe&&B.addToRenderList(w,R),this.info.autoReset===!0&&this.info.reset(),ve===!0&&ce.beginShadows();const Q=b.state.shadowsArray;if(Le.render(Q,R,X),ve===!0&&ce.endShadows(),(Z&&L.hasRenderPass())===!1){const Ye=w.opaque,De=w.transmissive;if(b.setupLights(),X.isArrayCamera){const Ge=X.cameras;if(De.length>0)for(let Ze=0,it=Ge.length;Ze<it;Ze++){const dt=Ge[Ze];lh(Ye,De,R,dt)}qe&&B.render(R);for(let Ze=0,it=Ge.length;Ze<it;Ze++){const dt=Ge[Ze];ah(w,R,dt,dt.viewport)}}else De.length>0&&lh(Ye,De,R,X),qe&&B.render(R),ah(w,R,X)}ne!==null&&H===0&&(et.updateMultisampleRenderTarget(ne),et.updateRenderTargetMipmap(ne)),Z&&L.end(T),R.isScene===!0&&R.onAfterRender(T,R,X),Pe.resetDefaultState(),q=-1,j=null,y.pop(),y.length>0?(b=y[y.length-1],et.setTextureUnits(b.state.textureUnits),ve===!0&&ce.setGlobalState(T.clippingPlanes,b.state.camera)):b=null,S.pop(),S.length>0?w=S[S.length-1]:w=null,k!==null&&k.renderEnd()};function ja(R,X,te,Z){if(R.visible===!1)return;if(R.layers.test(X.layers)){if(R.isGroup)te=R.renderOrder;else if(R.isLOD)R.autoUpdate===!0&&R.update(X);else if(R.isLight)b.pushLight(R),R.castShadow&&b.pushShadow(R);else if(R.isSprite){const Ye=X.isArrayCamera?Me:oe;if(!R.frustumCulled||R.intersectsFrustum(Ye)){Z&&ue.setFromMatrixPosition(R.matrixWorld).applyMatrix4(Ee);const De=xe.update(R),Ge=R.material;Ge.visible&&w.push(R,De,Ge,te,ue.z,null,X)}}else if(R.isMesh||R.isLine||R.isPoints){const Ye=X.isArrayCamera?Me:oe;if(!R.frustumCulled||R.intersectsFrustum(Ye)){const De=xe.update(R),Ge=R.material;if(Z&&(R.boundingSphere!==void 0?(R.boundingSphere===null&&R.computeBoundingSphere(),ue.copy(R.boundingSphere.center)):(De.boundingSphere===null&&De.computeBoundingSphere(),ue.copy(De.boundingSphere.center)),ue.applyMatrix4(R.matrixWorld).applyMatrix4(Ee)),Array.isArray(Ge)){const Ze=De.groups;for(let it=0,dt=Ze.length;it<dt;it++){const $e=Ze[it],pt=Ge[$e.materialIndex];pt&&pt.visible&&w.push(R,De,pt,te,ue.z,$e,X)}}else Ge.visible&&w.push(R,De,Ge,te,ue.z,null,X)}}}const Ue=R.children;for(let Ye=0,De=Ue.length;Ye<De;Ye++)ja(Ue[Ye],X,te,Z)}function ah(R,X,te,Z){const{opaque:Q,transmissive:Ue,transparent:Ye}=R;b.setupLightsView(te),ve===!0&&ce.setGlobalState(T.clippingPlanes,te),Z&&he.viewport(ie.copy(Z)),Q.length>0&&_o(Q,X,te),Ue.length>0&&_o(Ue,X,te),Ye.length>0&&_o(Ye,X,te),he.buffers.depth.setTest(!0),he.buffers.depth.setMask(!0),he.buffers.color.setMask(!0),he.setPolygonOffset(!1)}function lh(R,X,te,Z){if((te.isScene===!0?te.overrideMaterial:null)!==null)return;if(b.state.transmissionRenderTarget[Z.id]===void 0){const $e=rt.has("EXT_color_buffer_half_float")||rt.has("EXT_color_buffer_float");b.state.transmissionRenderTarget[Z.id]=new dn(1,1,{generateMipmaps:!0,type:$e?fn:An,minFilter:Fi,samples:Math.max(4,ee.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ft.workingColorSpace})}const Ue=b.state.transmissionRenderTarget[Z.id],Ye=Z.viewport||ie;Ue.setSize(Ye.z*T.transmissionResolutionScale,Ye.w*T.transmissionResolutionScale);const De=T.getRenderTarget(),Ge=T.getActiveCubeFace(),Ze=T.getActiveMipmapLevel();T.setRenderTarget(Ue),T.getClearColor(J),Y=T.getClearAlpha(),Y<1&&T.setClearColor(16777215,.5),T.clear(),qe&&B.render(te);const it=T.toneMapping;T.toneMapping=vi;const dt=Z.viewport;if(Z.viewport!==void 0&&(Z.viewport=void 0),b.setupLightsView(Z),ve===!0&&ce.setGlobalState(T.clippingPlanes,Z),_o(R,te,Z),et.updateMultisampleRenderTarget(Ue),et.updateRenderTargetMipmap(Ue),rt.has("WEBGL_multisampled_render_to_texture")===!1){let $e=!1;for(let pt=0,Ft=X.length;pt<Ft;pt++){const Tt=X[pt],{object:Et,geometry:nn,material:Ke,group:ln}=Tt;if(Ke.side===_n&&Et.layers.test(Z.layers)){const vt=Ke.side;Ke.side=hn,Ke.needsUpdate=!0,ch(Et,te,Z,nn,Ke,ln),Ke.side=vt,Ke.needsUpdate=!0,$e=!0}}$e===!0&&(et.updateMultisampleRenderTarget(Ue),et.updateRenderTargetMipmap(Ue))}T.setRenderTarget(De,Ge,Ze),T.setClearColor(J,Y),dt!==void 0&&(Z.viewport=dt),T.toneMapping=it}function _o(R,X,te){const Z=X.isScene===!0?X.overrideMaterial:null;for(let Q=0,Ue=R.length;Q<Ue;Q++){const Ye=R[Q],{object:De,geometry:Ge,group:Ze}=Ye;let it=Ye.material;it.allowOverride===!0&&Z!==null&&(it=Z),De.layers.test(te.layers)&&ch(De,X,te,Ge,it,Ze)}}function ch(R,X,te,Z,Q,Ue){k!==null&&Q.isNodeMaterial&&k.setObject(R,Q),R.onBeforeRender(T,X,te,Z,Q,Ue),R.modelViewMatrix.multiplyMatrices(te.matrixWorldInverse,R.matrixWorld),R.normalMatrix.getNormalMatrix(R.modelViewMatrix),Q.onBeforeRender(T,X,te,Z,R,Ue),Q.transparent===!0&&Q.side===_n&&Q.forceSinglePass===!1?(Q.side=hn,Q.needsUpdate=!0,T.renderBufferDirect(te,X,Z,Q,R,Ue),Q.side=fs,Q.needsUpdate=!0,T.renderBufferDirect(te,X,Z,Q,R,Ue),Q.side=_n):T.renderBufferDirect(te,X,Z,Q,R,Ue),R.onAfterRender(T,X,te,Z,Q,Ue)}function uh(R){let X=0;for(const te of R)te.texture!==null&&X++;return X}function dr(R,X,te){X.isScene!==!0&&(X=ze);const Z=He.get(R),Q=b.state.lights,Ue=b.state.shadowsArray,Ye=Q.state.version,De=fe.getParameters(R,Q.state,Ue,X,te,b.state.lightProbeGridArray),Ge=fe.getProgramCacheKey(De);let Ze=Z.programs;Z.environment=R.isMeshStandardMaterial||R.isMeshLambertMaterial||R.isMeshPhongMaterial?X.environment:null,Z.fog=X.fog;const it=R.isMeshStandardMaterial||R.isMeshLambertMaterial&&!R.envMap||R.isMeshPhongMaterial&&!R.envMap;Z.envMap=U.get(R.envMap||Z.environment,it),Z.envMapRotation=Z.environment!==null&&R.envMap===null?X.environmentRotation:R.envMapRotation,Ze===void 0&&(R.addEventListener("dispose",St),Ze=new Map,Z.programs=Ze,Z.programVariants=new Map);let dt=Ze.get(Ge);if(dt!==void 0){if(Z.currentProgram===dt&&Z.lightsStateVersion===Ye)return fh(R,De),dt}else De.uniforms=fe.getUniforms(R),k!==null&&R.isNodeMaterial&&k.build(R,te,De),R.onBeforeCompile(De,T),dt=fe.acquireProgram(De,Ge),Ze.set(Ge,dt),Z.uniforms=De.uniforms;const $e=Z.uniforms;return(!R.isShaderMaterial&&!R.isRawShaderMaterial||R.clipping===!0)&&($e.clippingPlanes=ce.uniform),fh(R,De),Z.needsLights=w0(R),Z.lightsStateVersion=Ye,Z.needsLights&&($e.ambientLightColor.value=Q.state.ambient,$e.lightProbe.value=Q.state.probe,$e.sunLights.value=Q.state.sun,$e.sunLightShadows.value=Q.state.sunShadow,$e.directionalLights.value=Q.state.directional,$e.directionalLightShadows.value=Q.state.directionalShadow,$e.spotLights.value=Q.state.spot,$e.spotLightShadows.value=Q.state.spotShadow,$e.rectAreaLights.value=Q.state.rectArea,$e.ltc_1.value=Q.state.rectAreaLTC1,$e.ltc_2.value=Q.state.rectAreaLTC2,$e.pointLights.value=Q.state.point,$e.pointLightShadows.value=Q.state.pointShadow,$e.hemisphereLights.value=Q.state.hemi,$e.sunShadowMatrix.value=Q.state.sunShadowMatrix,$e.sunShadowCascade.value=Q.state.sunShadowCascade,$e.directionalShadowMatrix.value=Q.state.directionalShadowMatrix,$e.spotLightMatrix.value=Q.state.spotLightMatrix,$e.spotLightMap.value=Q.state.spotLightMap,$e.pointShadowMatrix.value=Q.state.pointShadowMatrix),Z.numLightProbeGrids=uh(b.state.lightProbeGridArray),Z.currentProgram=dt,Z.uniformsList=null,dt}function M0(R,X,te,Z,Q){const Ue=He.get(R),Ye=Ue.currentProgram.id+","+Z+","+Q;let De=Ue.programVariants.get(Ye);return De===void 0?(De=dr(R,X,te),Ue.programVariants.set(Ye,De)):(Ue.currentProgram=De,Ue.uniformsList=null,Ue.outputColorSpace=Z,Ue.toneMapping=Q),De}function hh(R){if(R.uniformsList===null){const X=R.currentProgram.getUniforms();R.uniformsList=ba.seqWithValue(X.seq,R.uniforms)}return R.uniformsList}function fh(R,X){const te=He.get(R);te.outputColorSpace=X.outputColorSpace,te.batching=X.batching,te.batchingColor=X.batchingColor,te.instancing=X.instancing,te.instancingColor=X.instancingColor,te.instancingMorph=X.instancingMorph,te.skinning=X.skinning,te.morphTargets=X.morphTargets,te.morphNormals=X.morphNormals,te.morphColors=X.morphColors,te.morphTargetsCount=X.morphTargetsCount,te.numClippingPlanes=X.numClippingPlanes,te.numIntersection=X.numClipIntersection,te.vertexAlphas=X.vertexAlphas,te.vertexTangents=X.vertexTangents,te.toneMapping=X.toneMapping}function S0(R,X,te,Z,Q){X.isScene!==!0&&(X=ze),et.resetTextureUnits();const Ue=X.fog,Ye=Z.isMeshStandardMaterial||Z.isMeshLambertMaterial||Z.isMeshPhongMaterial?X.environment:null,De=ne===null?T.outputColorSpace:ne.isXRRenderTarget===!0?ne.texture.colorSpace:ft.workingColorSpace,Ge=Z.isMeshStandardMaterial||Z.isMeshLambertMaterial&&!Z.envMap||Z.isMeshPhongMaterial&&!Z.envMap,Ze=U.get(Z.envMap||Ye,Ge),it=Z.vertexColors===!0&&!!te.attributes.color&&te.attributes.color.itemSize===4,dt=!!te.attributes.tangent&&(!!Z.normalMap||Z.anisotropy>0),$e=!!te.morphAttributes.position,pt=!!te.morphAttributes.normal,Ft=!!te.morphAttributes.color;let Tt=vi;Z.toneMapped&&(ne===null||ne.isXRRenderTarget===!0)&&(Tt=T.toneMapping);const Et=te.morphAttributes.position||te.morphAttributes.normal||te.morphAttributes.color,nn=Et!==void 0?Et.length:0,Ke=He.get(Z),ln=b.state.lights;if(ve===!0&&(Oe===!0||R!==j)){const Pt=R===j&&Z.id===q;ce.setState(Z,R,Pt)}let vt=!1,Xi=!1;Z.version===Ke.__version?Ke.needsLights&&Ke.lightsStateVersion!==ln.state.version||Q.isBatchedMesh&&Ke.batching===!1||!Q.isBatchedMesh&&Ke.batching===!0||Q.isBatchedMesh&&Ke.batchingColor===!0&&Q._colorsTexture===null||Q.isBatchedMesh&&Ke.batchingColor===!1&&Q._colorsTexture!==null||Q.isInstancedMesh&&Ke.instancing===!1||!Q.isInstancedMesh&&Ke.instancing===!0||Q.isSkinnedMesh&&Ke.skinning===!1||!Q.isSkinnedMesh&&Ke.skinning===!0||Q.isInstancedMesh&&Ke.instancingColor===!0&&Q.instanceColor===null||Q.isInstancedMesh&&Ke.instancingColor===!1&&Q.instanceColor!==null||Q.isInstancedMesh&&Ke.instancingMorph===!0&&Q.morphTexture===null||Q.isInstancedMesh&&Ke.instancingMorph===!1&&Q.morphTexture!==null||Ke.envMap!==Ze||Z.fog===!0&&Ke.fog!==Ue||Ke.numClippingPlanes!==void 0&&(Ke.numClippingPlanes!==ce.numPlanes||Ke.numIntersection!==ce.numIntersection)||Ke.vertexAlphas!==it||Ke.vertexTangents!==dt||Ke.morphTargets!==$e||Ke.morphNormals!==pt||Ke.morphColors!==Ft||Ke.morphTargetsCount!==nn||Ke.numLightProbeGrids!==uh(b.state.lightProbeGridArray)?vt=!0:(Ke.outputColorSpace!==De||Ke.toneMapping!==Tt)&&(Xi=!0):(vt=!0,Ke.__version=Z.version);let sn=Ke.currentProgram;(vt===!0||Xi===!0)&&(sn=Xi===!0?M0(Z,X,Q,De,Tt):dr(Z,X,Q),k&&Z.isNodeMaterial&&k.onUpdateProgram(Z,sn,Ke));let vo=!1,bi=!1,qi=!1;const _t=sn.getUniforms(),jt=Ke.uniforms;if(he.useProgram(sn.program)&&(vo=!0,bi=!0,qi=!0),Z.id!==q&&(q=Z.id,bi=!0),vo||j!==R){he.buffers.depth.getReversed()&&R.reversedDepth!==!0&&(R._reversedDepth=!0,R.updateProjectionMatrix()),_t.setValue(W,"projectionMatrix",R.projectionMatrix),_t.setValue(W,"viewMatrix",R.matrixWorldInverse);const qt=_t.map.cameraPosition;qt!==void 0&&qt.setValue(W,ae.setFromMatrixPosition(R.matrixWorld)),ee.logarithmicDepthBuffer&&_t.setValue(W,"logDepthBufFC",2/(Math.log(R.far+1)/Math.LN2)),(Z.isMeshPhongMaterial||Z.isMeshToonMaterial||Z.isMeshLambertMaterial||Z.isMeshBasicMaterial||Z.isMeshStandardMaterial||Z.isShaderMaterial)&&_t.setValue(W,"isOrthographic",R.isOrthographicCamera===!0),j!==R&&(j=R,bi=!0,qi=!0)}if(Ke.needsLights&&(ln.state.sunShadowMap.length>0&&_t.setValue(W,"sunShadowMap",ln.state.sunShadowMap,et),ln.state.directionalShadowMap.length>0&&_t.setValue(W,"directionalShadowMap",ln.state.directionalShadowMap,et),ln.state.spotShadowMap.length>0&&_t.setValue(W,"spotShadowMap",ln.state.spotShadowMap,et),ln.state.pointShadowMap.length>0&&_t.setValue(W,"pointShadowMap",ln.state.pointShadowMap,et)),Q.isSkinnedMesh){_t.setOptional(W,Q,"bindMatrix"),_t.setOptional(W,Q,"bindMatrixInverse");const Pt=Q.skeleton;Pt&&(Pt.boneTexture===null&&Pt.computeBoneTexture(),_t.setValue(W,"boneTexture",Pt.boneTexture,et))}Q.isBatchedMesh&&(_t.setOptional(W,Q,"batchingTexture"),_t.setValue(W,"batchingTexture",Q._matricesTexture,et),_t.setOptional(W,Q,"batchingIdTexture"),_t.setValue(W,"batchingIdTexture",Q._indirectTexture,et),_t.setOptional(W,Q,"batchingColorTexture"),Q._colorsTexture!==null&&_t.setValue(W,"batchingColorTexture",Q._colorsTexture,et));const On=te.morphAttributes;if((On.position!==void 0||On.normal!==void 0||On.color!==void 0)&&de.update(Q,te,sn),(bi||Ke.receiveShadow!==Q.receiveShadow)&&(Ke.receiveShadow=Q.receiveShadow,_t.setValue(W,"receiveShadow",Q.receiveShadow)),(Z.isMeshStandardMaterial||Z.isMeshLambertMaterial||Z.isMeshPhongMaterial)&&Z.envMap===null&&X.environment!==null&&(jt.envMapIntensity.value=X.environmentIntensity),jt.dfgLUT!==void 0&&(jt.dfgLUT.value=ES()),bi){if(_t.setValue(W,"toneMappingExposure",T.toneMappingExposure),Ke.needsLights&&y0(jt,qi),Ue&&Z.fog===!0&&Ce.refreshFogUniforms(jt,Ue),Ce.refreshMaterialUniforms(jt,Z,F,C,b.state.transmissionRenderTarget[R.id]),Ke.needsLights&&Ke.numLightProbeGrids>0){const Pt=_;let qt=0;for(const ai of b.state.lightProbeGridArray)ai.texture!==null&&(Pt.textures[qt]=ai.texture,Pt.min[qt]=ai.boundingBox.min,Pt.max[qt]=ai.boundingBox.max,Pt.resolution[qt]=ai.resolution,qt++);for(const ai in Pt)Pt[ai].length=qt;jt.probesSH.value=Pt.textures,jt.probesMin.value=Pt.min,jt.probesMax.value=Pt.max,jt.probesResolution.value=Pt.resolution}ba.upload(W,hh(Ke),jt,et)}if(Z.isShaderMaterial&&Z.uniformsNeedUpdate===!0&&(ba.upload(W,hh(Ke),jt,et),Z.uniformsNeedUpdate=!1),Z.isSpriteMaterial&&_t.setValue(W,"center",Q.center),_t.setValue(W,"modelViewMatrix",Q.modelViewMatrix),_t.setValue(W,"normalMatrix",Q.normalMatrix),_t.setValue(W,"modelMatrix",Q.matrixWorld),Z.uniformsGroups!==void 0){const Pt=Z.uniformsGroups;for(let qt=0,ai=Pt.length;qt<ai;qt++){const ph=Pt[qt];Je.update(ph,sn),Je.bind(ph,sn)}}return sn}function y0(R,X){R.ambientLightColor.needsUpdate=X,R.lightProbe.needsUpdate=X,R.sunLights.needsUpdate=X,R.sunLightShadows.needsUpdate=X,R.directionalLights.needsUpdate=X,R.directionalLightShadows.needsUpdate=X,R.pointLights.needsUpdate=X,R.pointLightShadows.needsUpdate=X,R.spotLights.needsUpdate=X,R.spotLightShadows.needsUpdate=X,R.rectAreaLights.needsUpdate=X,R.hemisphereLights.needsUpdate=X}function w0(R){return R.isMeshLambertMaterial||R.isMeshToonMaterial||R.isMeshPhongMaterial||R.isMeshStandardMaterial||R.isShadowMaterial||R.isShaderMaterial&&R.lights===!0}this.getActiveCubeFace=function(){return z},this.getActiveMipmapLevel=function(){return H},this.getRenderTarget=function(){return ne},this.setRenderTargetTextures=function(R,X,te){const Z=He.get(R);Z.__autoAllocateDepthBuffer=R.resolveDepthBuffer===!1,Z.__autoAllocateDepthBuffer===!1&&(Z.__useRenderToTexture=!1),He.get(R.texture).__webglTexture=X,He.get(R.depthTexture).__webglTexture=Z.__autoAllocateDepthBuffer?void 0:te,Z.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(R,X){const te=He.get(R);te.__webglFramebuffer=X,te.__useDefaultFramebuffer=X===void 0},this.setRenderTarget=function(R,X=0,te=0){ne=R,z=X,H=te;let Z=null,Q=!1,Ue=!1;if(R){const De=He.get(R);if(De.__useDefaultFramebuffer!==void 0){he.bindFramebuffer(W.FRAMEBUFFER,De.__webglFramebuffer),ie.copy(R.viewport),_e.copy(R.scissor),Re=R.scissorTest,he.viewport(ie),he.scissor(_e),he.setScissorTest(Re),q=-1;return}else if(De.__webglFramebuffer===void 0)et.setupRenderTarget(R);else if(De.__hasExternalTextures)et.rebindTextures(R,He.get(R.texture).__webglTexture,He.get(R.depthTexture).__webglTexture);else if(R.depthBuffer){const it=R.depthTexture;if(De.__boundDepthTexture!==it){if(it!==null&&He.has(it)&&(R.width!==it.image.width||R.height!==it.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");et.setupDepthRenderbuffer(R)}}const Ge=R.texture;(Ge.isData3DTexture||Ge.isDataArrayTexture||Ge.isCompressedArrayTexture)&&(Ue=!0);const Ze=He.get(R).__webglFramebuffer;R.isWebGLCubeRenderTarget?(Array.isArray(Ze[X])?Z=Ze[X][te]:Z=Ze[X],Q=!0):R.samples>0&&et.useMultisampledRTT(R)===!1?Z=He.get(R).__webglMultisampledFramebuffer:Array.isArray(Ze)?Z=Ze[te]:Z=Ze,ie.copy(R.viewport),_e.copy(R.scissor),Re=R.scissorTest}else ie.copy(ye).multiplyScalar(F).floor(),_e.copy(Ve).multiplyScalar(F).floor(),Re=Fe;if(te!==0&&(Z=P),he.bindFramebuffer(W.FRAMEBUFFER,Z)&&he.drawBuffers(R,Z),he.viewport(ie),he.scissor(_e),he.setScissorTest(Re),Q){const De=He.get(R.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_CUBE_MAP_POSITIVE_X+X,De.__webglTexture,te)}else if(Ue){const De=X;for(let Ge=0;Ge<R.textures.length;Ge++){const Ze=He.get(R.textures[Ge]);W.framebufferTextureLayer(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0+Ge,Ze.__webglTexture,te,De)}}else if(R!==null&&te!==0){const De=He.get(R.texture);W.framebufferTexture2D(W.FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,De.__webglTexture,te)}q=-1};function dh(R){const X=He.get(R);return(X.__readFormat!==R.format||X.__readType!==R.type)&&(X.__readFormat=R.format,X.__readType=R.type,X.__formatReadable=ee.textureFormatReadable(R.format),X.__typeReadable=ee.textureTypeReadable(R.type)),X}this.readRenderTargetPixels=function(R,X,te,Z,Q,Ue,Ye,De=0){if(!(R&&R.isWebGLRenderTarget)){gt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ge=He.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&Ye!==void 0&&(Ge=Ge[Ye],Array.isArray(Ge)&&(Ge=Ge[0])),Ge){he.bindFramebuffer(W.FRAMEBUFFER,Ge);try{const Ze=R.textures[De],it=Ze.format,dt=Ze.type;R.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+De);const $e=dh(Ze);if($e.__formatReadable===!1){gt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if($e.__typeReadable===!1){gt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}X>=0&&X<=R.width-Z&&te>=0&&te<=R.height-Q&&W.readPixels(X,te,Z,Q,Te.convert(it),Te.convert(dt),Ue)}finally{const Ze=ne!==null?He.get(ne).__webglFramebuffer:null;he.bindFramebuffer(W.FRAMEBUFFER,Ze)}}},this.readRenderTargetPixelsAsync=async function(R,X,te,Z,Q,Ue,Ye,De=0){if(!(R&&R.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ge=He.get(R).__webglFramebuffer;if(R.isWebGLCubeRenderTarget&&Ye!==void 0&&(Ge=Ge[Ye],Array.isArray(Ge)&&(Ge=Ge[0])),Ge)if(X>=0&&X<=R.width-Z&&te>=0&&te<=R.height-Q){he.bindFramebuffer(W.FRAMEBUFFER,Ge);const Ze=R.textures[De],it=Ze.format,dt=Ze.type;R.textures.length>1&&W.readBuffer(W.COLOR_ATTACHMENT0+De);const $e=dh(Ze);if($e.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if($e.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const pt=W.createBuffer();W.bindBuffer(W.PIXEL_PACK_BUFFER,pt),W.bufferData(W.PIXEL_PACK_BUFFER,Ue.byteLength,W.STREAM_READ),W.readPixels(X,te,Z,Q,Te.convert(it),Te.convert(dt),0),W.bindBuffer(W.PIXEL_PACK_BUFFER,null);const Ft=ne!==null?He.get(ne).__webglFramebuffer:null;he.bindFramebuffer(W.FRAMEBUFFER,Ft);const Tt=W.fenceSync(W.SYNC_GPU_COMMANDS_COMPLETE,0);return W.flush(),await pm(W,Tt,4),W.bindBuffer(W.PIXEL_PACK_BUFFER,pt),W.getBufferSubData(W.PIXEL_PACK_BUFFER,0,Ue),W.bindBuffer(W.PIXEL_PACK_BUFFER,null),W.deleteBuffer(pt),W.deleteSync(Tt),Ue}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(R,X=null,te=0){const Z=Math.pow(2,-te),Q=Math.floor(R.image.width*Z),Ue=Math.floor(R.image.height*Z),Ye=X!==null?X.x:0,De=X!==null?X.y:0;et.setTexture2D(R,0),W.copyTexSubImage2D(W.TEXTURE_2D,te,0,0,Ye,De,Q,Ue),he.unbindTexture()},this.copyTextureToTexture=function(R,X,te=null,Z=null,Q=0,Ue=0){let Ye,De,Ge,Ze,it,dt,$e,pt,Ft;const Tt=R.isCompressedTexture?R.mipmaps[Ue]:R.image;if(te!==null)Ye=te.max.x-te.min.x,De=te.max.y-te.min.y,Ge=te.isBox3?te.max.z-te.min.z:1,Ze=te.min.x,it=te.min.y,dt=te.isBox3?te.min.z:0;else{const _t=Math.pow(2,-Q);Ye=Math.floor(Tt.width*_t),De=Math.floor(Tt.height*_t),R.isDataArrayTexture?Ge=Tt.depth:R.isData3DTexture?Ge=Math.floor(Tt.depth*_t):Ge=1,Ze=0,it=0,dt=0}Z!==null?($e=Z.x,pt=Z.y,Ft=Z.z):($e=0,pt=0,Ft=0);const Et=Te.convert(X.format),nn=Te.convert(X.type);let Ke;X.isData3DTexture?(et.setTexture3D(X,0),Ke=W.TEXTURE_3D):X.isDataArrayTexture||X.isCompressedArrayTexture?(et.setTexture2DArray(X,0),Ke=W.TEXTURE_2D_ARRAY):(et.setTexture2D(X,0),Ke=W.TEXTURE_2D),he.activeTexture(W.TEXTURE0),he.pixelStorei(W.UNPACK_FLIP_Y_WEBGL,X.flipY),he.pixelStorei(W.UNPACK_PREMULTIPLY_ALPHA_WEBGL,X.premultiplyAlpha),he.pixelStorei(W.UNPACK_ALIGNMENT,X.unpackAlignment);const ln=he.getParameter(W.UNPACK_ROW_LENGTH),vt=he.getParameter(W.UNPACK_IMAGE_HEIGHT),Xi=he.getParameter(W.UNPACK_SKIP_PIXELS),sn=he.getParameter(W.UNPACK_SKIP_ROWS),vo=he.getParameter(W.UNPACK_SKIP_IMAGES);he.pixelStorei(W.UNPACK_ROW_LENGTH,Tt.width),he.pixelStorei(W.UNPACK_IMAGE_HEIGHT,Tt.height),he.pixelStorei(W.UNPACK_SKIP_PIXELS,Ze),he.pixelStorei(W.UNPACK_SKIP_ROWS,it),he.pixelStorei(W.UNPACK_SKIP_IMAGES,dt);const bi=R.isDataArrayTexture||R.isData3DTexture,qi=X.isDataArrayTexture||X.isData3DTexture;if(R.isDepthTexture){const _t=He.get(R),jt=He.get(X),On=He.get(_t.__renderTarget),Pt=He.get(jt.__renderTarget);he.bindFramebuffer(W.READ_FRAMEBUFFER,On.__webglFramebuffer),he.bindFramebuffer(W.DRAW_FRAMEBUFFER,Pt.__webglFramebuffer);for(let qt=0;qt<Ge;qt++)bi&&(W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,He.get(R).__webglTexture,Q,dt+qt),W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,He.get(X).__webglTexture,Ue,Ft+qt)),W.blitFramebuffer(Ze,it,Ze+Ye,it+De,$e,pt,$e+Ye,pt+De,W.DEPTH_BUFFER_BIT,W.NEAREST);he.bindFramebuffer(W.READ_FRAMEBUFFER,null),he.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else if(Q!==0||R.isRenderTargetTexture||He.has(R)){const _t=He.get(R),jt=He.get(X);he.bindFramebuffer(W.READ_FRAMEBUFFER,A),he.bindFramebuffer(W.DRAW_FRAMEBUFFER,O);for(let On=0;On<Ge;On++)bi?W.framebufferTextureLayer(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,_t.__webglTexture,Q,dt+On):W.framebufferTexture2D(W.READ_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,_t.__webglTexture,Q),qi?W.framebufferTextureLayer(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,jt.__webglTexture,Ue,Ft+On):W.framebufferTexture2D(W.DRAW_FRAMEBUFFER,W.COLOR_ATTACHMENT0,W.TEXTURE_2D,jt.__webglTexture,Ue),Q!==0?W.blitFramebuffer(Ze,it,Ze+Ye,it+De,$e,pt,$e+Ye,pt+De,W.COLOR_BUFFER_BIT,W.NEAREST):qi?W.copyTexSubImage3D(Ke,Ue,$e,pt,Ft+On,Ze,it,Ye,De):W.copyTexSubImage2D(Ke,Ue,$e,pt,Ze,it,Ye,De);he.bindFramebuffer(W.READ_FRAMEBUFFER,null),he.bindFramebuffer(W.DRAW_FRAMEBUFFER,null)}else qi?R.isDataTexture||R.isData3DTexture?W.texSubImage3D(Ke,Ue,$e,pt,Ft,Ye,De,Ge,Et,nn,Tt.data):X.isCompressedArrayTexture?W.compressedTexSubImage3D(Ke,Ue,$e,pt,Ft,Ye,De,Ge,Et,Tt.data):W.texSubImage3D(Ke,Ue,$e,pt,Ft,Ye,De,Ge,Et,nn,Tt):R.isDataTexture?W.texSubImage2D(W.TEXTURE_2D,Ue,$e,pt,Ye,De,Et,nn,Tt.data):R.isCompressedTexture?W.compressedTexSubImage2D(W.TEXTURE_2D,Ue,$e,pt,Tt.width,Tt.height,Et,Tt.data):W.texSubImage2D(W.TEXTURE_2D,Ue,$e,pt,Ye,De,Et,nn,Tt);he.pixelStorei(W.UNPACK_ROW_LENGTH,ln),he.pixelStorei(W.UNPACK_IMAGE_HEIGHT,vt),he.pixelStorei(W.UNPACK_SKIP_PIXELS,Xi),he.pixelStorei(W.UNPACK_SKIP_ROWS,sn),he.pixelStorei(W.UNPACK_SKIP_IMAGES,vo),Ue===0&&X.generateMipmaps===!0&&X.mipmapsAutoUpdate===!0&&W.generateMipmap(Ke),he.unbindTexture()},this.initRenderTarget=function(R){He.get(R).__webglFramebuffer===void 0&&et.setupRenderTarget(R)},this.initTexture=function(R){R.isCubeTexture?et.setTextureCube(R,0):R.isData3DTexture?et.setTexture3D(R,0):R.isDataArrayTexture||R.isCompressedArrayTexture?et.setTexture2DArray(R,0):et.setTexture2D(R,0),he.unbindTexture()},this.resetState=function(){z=0,H=0,ne=null,he.reset(),Pe.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Vn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=ft._getDrawingBufferColorSpace(e),t.unpackColorSpace=ft._getUnpackColorSpace()}}const Er=new D;function In(i,e,t,n,s,r){const o=2*Math.PI*s/4,a=Math.max(r-2*s,0),l=Math.PI/4;Er.copy(e),Er[n]=0,Er.normalize();const c=.5*o/(o+a),u=1-Er.angleTo(i)/l;return Math.sign(Er[t])===1?u*c:a/(o+a)+c+c*(1-u)}class $u extends Vi{constructor(e=1,t=1,n=1,s=2,r=.1){const o=s*2+1;if(r=Math.min(e/2,t/2,n/2,r),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:e,height:t,depth:n,segments:s,radius:r},o===1)return;const a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;const l=new D,c=new D,u=new D(e,t,n).divideScalar(2).subScalar(r),f=this.attributes.position.array,d=this.attributes.normal.array,h=this.attributes.uv.array,g=f.length/6,v=new D,p=.5/o;for(let m=0,x=0;m<f.length;m+=3,x+=2)switch(l.fromArray(f,m),c.copy(l),c.x-=Math.sign(c.x)*p,c.y-=Math.sign(c.y)*p,c.z-=Math.sign(c.z)*p,c.normalize(),f[m+0]=u.x*Math.sign(l.x)+c.x*r,f[m+1]=u.y*Math.sign(l.y)+c.y*r,f[m+2]=u.z*Math.sign(l.z)+c.z*r,d[m+0]=c.x,d[m+1]=c.y,d[m+2]=c.z,Math.floor(m/g)){case 0:v.set(1,0,0),h[x+0]=In(v,c,"z","y",r,n),h[x+1]=1-In(v,c,"y","z",r,t);break;case 1:v.set(-1,0,0),h[x+0]=1-In(v,c,"z","y",r,n),h[x+1]=1-In(v,c,"y","z",r,t);break;case 2:v.set(0,1,0),h[x+0]=1-In(v,c,"x","z",r,e),h[x+1]=In(v,c,"z","x",r,n);break;case 3:v.set(0,-1,0),h[x+0]=1-In(v,c,"x","z",r,e),h[x+1]=1-In(v,c,"z","x",r,n);break;case 4:v.set(0,0,1),h[x+0]=1-In(v,c,"x","y",r,e),h[x+1]=1-In(v,c,"y","x",r,t);break;case 5:v.set(0,0,-1),h[x+0]=In(v,c,"x","y",r,e),h[x+1]=1-In(v,c,"y","x",r,t);break}}static fromJSON(e){return new $u(e.width,e.height,e.depth,e.segments,e.radius)}}const V={green:"#76B900",g50:"#f0f9e0",g100:"#d4ed9e",g200:"#b8e15c",g400:"#8dc63f",g600:"#5a8f00",g700:"#3f6600",g800:"#243d00",n0d:"#0d0d0d",n11:"#111111",n1a:"#1a1a1a",n24:"#242424",n2d:"#2d2d2d",n36:"#363636",n44:"#444444",n66:"#666666",n88:"#888888",naa:"#aaaaaa",ncc:"#cccccc",ne6:"#e6e6e6",white:"#ffffff",black:"#000000",amber:"#ffb300",red:"#f44336"},zt={green:new Xe(V.green),amber:new Xe(V.amber),red:new Xe(V.red),off:new Xe(V.black),white:new Xe(V.white)},ct=i=>new Mg(i),yt=i=>new ka(i),Jt=(i,e)=>yt({color:V.n11,emissive:i,emissiveIntensity:e,roughness:.35});function xn(i,e,t,n,s=4){const r=Math.max(.001,Math.min(n,Math.min(i,e,t)/2-8e-4));return new $u(i,e,t,s,r)}function be(i,e,t,n,s,r=4){return new pe(xn(i,e,t,n,r),s)}function We(i,e,t,n,s=32){return new pe(new oi(i,e,t,s),n)}function Nt(i,e,t=32,n=20){return new pe(new $n(i,t,n),e)}function N(i,e,t,n){return i.position.set(e,t,n),i}function Un(i,e,t,n=0,s=0,r=mo){const o=new r,a=n-i/2,l=s-e/2;return o.moveTo(a+t,l),o.lineTo(a+i-t,l),o.quadraticCurveTo(a+i,l,a+i,l+t),o.lineTo(a+i,l+e-t),o.quadraticCurveTo(a+i,l+e,a+i-t,l+e),o.lineTo(a+t,l+e),o.quadraticCurveTo(a,l+e,a,l+e-t),o.lineTo(a,l+t),o.quadraticCurveTo(a,l,a+t,l),o}function AS(i,e,t,n=.05){const s=[],r=i/2-t,o=e/2-t,a=[[r,o,0],[-r,o,Math.PI/2],[-r,-o,Math.PI],[r,-o,Math.PI*1.5]],l=Math.max(8,Math.ceil(t*Math.PI/2/n));for(let c=0;c<4;c++){const[u,f,d]=a[c];for(let w=0;w<=l;w++){const b=d+w/l*Math.PI/2;s.push([u+Math.cos(b)*t,f+Math.sin(b)*t])}const[h,g,v]=a[(c+1)%4],p=u+Math.cos(d+Math.PI/2)*t,m=f+Math.sin(d+Math.PI/2)*t,x=h+Math.cos(v)*t,M=g+Math.sin(v)*t,_=Math.floor(Math.hypot(x-p,M-m)/n);for(let w=1;w<_;w++)s.push([p+(x-p)*w/_,m+(M-m)*w/_])}return s}function wt(i,e){const t=document.createElement("canvas");t.width=i,t.height=e;const n=t.getContext("2d");if(n===null)throw new Error("This browser has no 2D canvas.");return[t,n]}let Zp=1;function RS(i){Zp=i}function At(i,e=!0){const t=new Gm(i);return e&&(t.colorSpace=gn),t.anisotropy=Zp,t}const Dt=(i,e,t)=>i+(e-i)*t,bn=(i,e,t)=>Math.max(e,Math.min(t,i)),us=i=>Math.atan2(Math.sin(i),Math.cos(i));let kl=null;function gs(){if(kl===null){const[i,e]=wt(64,64),t=e.createRadialGradient(32,32,0,32,32,32);t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.4,"rgba(255,255,255,.55)"),t.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=t,e.fillRect(0,0,64,64),kl=At(i)}return kl}let Bl=null;function CS(){if(Bl===null){const[i,e]=wt(128,128),t=e.createRadialGradient(64,64,0,64,64,64);t.addColorStop(0,"rgba(0,0,0,.85)"),t.addColorStop(.45,"rgba(0,0,0,.45)"),t.addColorStop(1,"rgba(0,0,0,0)"),e.fillStyle=t,e.fillRect(0,0,128,128),Bl=At(i)}return Bl}function yi(i,e,t=.55){const n=new pe(new Ct(i,e),new qn({map:CS(),transparent:!0,depthWrite:!1,opacity:t}));return n.rotation.x=-Math.PI/2,n.position.y=.004,n.userData.noShadow=!0,n.userData.baseOp=t,n.renderOrder=1,n}function Jp(i){i.updateMatrixWorld(!0);const e=new D;i.traverse(t=>{const n=t;if(!n.isMesh||n.userData.noShadow)return;n.geometry.boundingSphere===null&&n.geometry.computeBoundingSphere(),n.getWorldScale(e);const s=n.geometry.boundingSphere?.radius??0;n.castShadow=s*Math.max(e.x,e.y,e.z)>.13,n.receiveShadow=!0})}function oo(i){i.traverse(e=>{const{geometry:t,material:n}=e;if(t?.dispose(),n!==void 0)for(const s of Array.isArray(n)?n:[n]){for(const r of Object.values(s))r?.isTexture&&r.dispose();s.dispose()}})}function ao(i,e,t){if(i.measureText(e).width<=t)return e;let n=e;for(;n.length>1&&i.measureText(`${n}…`).width>t;){const s=n.lastIndexOf(" ");n=n.slice(0,s>0?s:n.length-1)}return`${n.replace(/[\s,;:]+$/,"")}…`}const Se={lin:i=>i,inQ:i=>i*i,inC:i=>i*i*i,outC:i=>1-Math.pow(1-i,3),outQ:i=>1-(1-i)*(1-i),io:i=>i<.5?4*i*i*i:1-Math.pow(-2*i+2,3)/2,back:(i=1.7)=>e=>1+(i+1)*Math.pow(e-1,3)+i*Math.pow(e-1,2)},PS=32;class LS{tweens=[];clock;constructor(e=()=>performance.now()){this.clock=e}to(e,t,n,s={}){this.tweens.push({target:e,to:t,from:null,t0:this.clock()+(s.delay??0),ms:n,ease:s.ease??Se.lin,owner:s.owner,onDone:s.onDone,onUpdate:s.onUpdate})}after(e,t,n){this.to({},{},0,{delay:e,onDone:t,owner:n})}cancel(e){e!==void 0&&(this.tweens=this.tweens.filter(t=>t.owner!==e))}update(e){for(const n of[...this.tweens])!this.tweens.includes(n)||e<n.t0||this.step(n,n.ms>0?Math.min(1,(e-n.t0)/n.ms):1);const t=Math.max(e,this.clock());return this.tweens.some(n=>n.t0<=t)}nextStart(){return this.tweens.length===0?null:Math.min(...this.tweens.map(e=>e.t0))}settle(){for(let e=0;e<PS&&this.tweens.length>0;e+=1){const t=[...this.tweens].sort((n,s)=>n.t0+n.ms-(s.t0+s.ms));for(const n of t)this.tweens.includes(n)&&this.step(n,1)}}step(e,t){const{target:n,to:s}=e;if(e.from===null){e.from={};for(const o of Object.keys(s))e.from[o]=n[o]}const r=e.ease(t);for(const o of Object.keys(s))n[o]=t>=1?s[o]:e.from[o]+(s[o]-e.from[o])*r;e.onUpdate?.(r,t),!(t<1)&&(this.tweens=this.tweens.filter(o=>o!==e),e.onDone?.())}}const IS=.035,DS={floor:.95},Tf={z:.25},zl={dropBox:{x:-2.6,y:0,z:3.3}};function NS(i,e,t,n){const s=n*Math.cos(t);return{pos:[i[0]+s*Math.sin(e),i[1]+n*Math.sin(t),i[2]+s*Math.cos(e)],look:i}}const US=[1,1.75,.75],OS=.78,FS=.58,kS=22.2*.93,Gl={room:NS(US,OS,FS,kS)},G={white:ct({color:V.white,roughness:.3,clearcoat:1,clearcoatRoughness:.14}),soft:ct({color:V.ne6,roughness:.45,clearcoat:.5,clearcoatRoughness:.3}),green:ct({color:V.green,roughness:.34,clearcoat:1,clearcoatRoughness:.18}),green6:ct({color:V.g600,roughness:.5,clearcoat:.5,clearcoatRoughness:.3}),ped:ct({color:V.n2d,roughness:.8,clearcoat:.12,clearcoatRoughness:.7}),toe:yt({color:V.n0d,roughness:.9}),graphite:ct({color:V.n24,roughness:.4,metalness:.25,clearcoat:.8,clearcoatRoughness:.22}),dark:ct({color:V.n1a,roughness:.5,clearcoat:.6,clearcoatRoughness:.3}),black:ct({color:V.n0d,roughness:.3,clearcoat:1,clearcoatRoughness:.15}),rubber:yt({color:V.n24,roughness:.85}),chrome:ct({color:V.naa,metalness:1,roughness:.26,envMapIntensity:.5}),brushed:ct({color:V.naa,metalness:1,roughness:.32,envMapIntensity:.6}),safe:ct({color:V.n36,metalness:.55,roughness:.36,clearcoat:.6,clearcoatRoughness:.2}),screen:ct({color:V.n0d,roughness:.16,clearcoat:1,clearcoatRoughness:.04}),paper:yt({color:V.white,roughness:.82,side:_n})},Qp=ct({color:V.white,metalness:0,roughness:.035,transmission:1,thickness:.12,ior:1.45,attenuationColor:new Xe(V.g100),attenuationDistance:5,specularIntensity:1,envMapIntensity:2,depthWrite:!1}),BS=ct({color:V.g800,roughness:.1,clearcoat:1,clearcoatRoughness:.05,emissive:V.green,emissiveIntensity:.05});function jp(i){for(const e of[G.chrome,G.brushed,Qp])e.envMap=i,e.needsUpdate=!0}function zS(i){G.chrome.envMap===i&&jp(null)}const GS=new D(0,.75,0),Tr={p:new D(0,.47,.03),turn:.2},HS=0,Af=-1.95,VS=380;function WS(){const i=N(new ge,zl.dropBox.x,zl.dropBox.y,zl.dropBox.z);i.add(N(yi(1.2,.95,.5),0,.004,0)),i.add(N(be(.8,.44,.56,.06,G.white,5),0,.22,0)),i.add(N(be(.68,.012,.44,.005,G.black),0,.442,0));const e=Nt(.02,Jt(V.green,4),12,8);e.userData.noShadow=!0,i.add(N(e,.31,.35,.281));const t=N(new ge,0,.44,-.28);i.add(t),t.add(N(be(.84,.05,.6,.025,G.graphite),0,.025,.28)),t.add(N(be(.34,.01,.05,.004,G.black),0,.052,.3));let n="absent";const s={},r=o=>{n=o,i.visible=o!=="absent",t.rotation.x=o==="full"?Af:HS};return r("absent"),{group:i,look:()=>n,set(o,a){a.cancel(s),r(o)},open(o){o.cancel(s),n="full",i.visible=!0,o.to(t.rotation,{x:Af},VS,{owner:s,ease:Se.back(1.4)})},top:o=>i.localToWorld(o.copy(GS))}}const Rf=1400,XS=.65,Cf=2.3,Pf=.7,Lf=new D(0,1,0);class qS{desk;box;root;tweens;fx;bound="desk";constructor(e,t,n,s,r){this.desk=e,this.box=t,this.root=n,this.tweens=s,this.fx=r}where(){return this.bound}toBox(){this.bound!=="box"&&(this.bound="box",this.fly(this.restInBox(),()=>{this.place("box"),this.fx.sparkle(this.inRoot(this.box.group,Tr.p.clone()),10)}),this.tweens.after(Rf*XS,()=>this.box.open(this.tweens),this))}toDesk(){if(this.bound==="desk"&&this.desk.folder.parent===this.desk.group){this.fx.sparkle(this.inRoot(this.desk.group,this.desk.home.p.clone()),6);return}this.bound="desk",this.fly(this.restOnDesk(),()=>{this.place("desk"),this.fx.sparkle(this.inRoot(this.desk.group,this.desk.home.p.clone()),6)})}place(e){this.tweens.cancel(this),this.bound=e;const t=this.desk.folder;t.scale.setScalar(1),e==="box"?(this.box.group.add(t),t.position.copy(Tr.p),t.quaternion.setFromAxisAngle(Lf,Tr.turn)):(this.desk.group.add(t),t.position.copy(this.desk.home.p),t.quaternion.copy(this.desk.home.q))}fly(e,t){this.tweens.cancel(this);const n=this.desk.folder;this.root.attach(n);const s=n.position.clone(),r=n.quaternion.clone(),o=e.p.clone().sub(s).setY(0).normalize(),a=new Tp(s,s.clone().addScaledVector(o,Pf).setY(s.y+Cf),e.p.clone().addScaledVector(o,-Pf).setY(e.p.y+Cf),e.p.clone());this.tweens.to({},{},Rf,{owner:this,ease:Se.io,onUpdate:l=>{a.getPoint(l,n.position),n.quaternion.slerpQuaternions(r,e.q,l)},onDone:t})}restInBox(){return{p:this.inRoot(this.box.group,Tr.p.clone()),q:new Si().setFromAxisAngle(Lf,Tr.turn)}}restOnDesk(){return{p:this.inRoot(this.desk.group,this.desk.home.p.clone()),q:this.desk.home.q}}inRoot(e,t){return e.updateWorldMatrix(!0,!1),this.root.worldToLocal(e.localToWorld(t))}}const YS=new Xe(V.green).multiplyScalar(6),$S=12;function KS(i){return ft.getLuminanceCoefficients(new D).dot(new D(i.r,i.g,i.b))}function ZS(i){const e=new Xe(i),t=KS(e);return t>0?e.multiplyScalar($S/t):e}class Ku{into;fx=[];constructor(e){this.into=e}puff(e,t,n=12){const s=performance.now();for(let r=0;r<n;r++){const o=r/n*Math.PI*2+Math.random()*.5,a=new ri({map:gs(),color:V.ncc,depthWrite:!1}),l=this.sprite(a);l.position.set(e.x+Math.cos(o)*t*.55,e.y+.05,e.z+Math.sin(o)*t*.55),this.fx.push({s:l,t0:s,dur:750+Math.random()*300,p0:l.position.clone(),v:new D(Math.cos(o)*t*.7,.1+Math.random()*.15,Math.sin(o)*t*.7),op:.34,s0:.14,s1:.45+t*.25,spark:!1})}}sparkle(e,t=10,n=YS){const s=performance.now();for(let r=0;r<t;r++){const o=Math.random()*Math.PI*2,a=.2+Math.random()*.5,l=this.sprite(new ri({map:gs(),color:n,blending:Xn,depthWrite:!1}));l.position.copy(e),this.fx.push({s:l,t0:s+Math.random()*150,dur:700+Math.random()*400,p0:e.clone(),v:new D(Math.cos(o)*a,.4+Math.random()*.6,Math.sin(o)*a),op:1,s0:.06,s1:.02,spark:!0})}}update(e){for(let t=this.fx.length-1;t>=0;t--){const n=this.fx[t],s=(e-n.t0)/n.dur;if(s<0)continue;if(s>=1){this.drop(n),this.fx.splice(t,1);continue}const r=Se.outC(s);n.s.position.set(n.p0.x+n.v.x*r,n.p0.y+n.v.y*r,n.p0.z+n.v.z*r),n.s.scale.setScalar(Dt(n.s0,n.s1,r));const o=n.spark?.6+.4*Math.sin(e*.03+t):1;n.s.material.opacity=n.op*Math.min(1,s*6)*Math.pow(1-s,1.4)*o}return this.fx.length>0}clear(){for(const e of this.fx)this.drop(e);this.fx=[]}sprite(e){e.transparent=!0,e.opacity=0;const t=new Hi(e);return t.renderOrder=9,t.userData.noShadow=!0,this.into.add(t),t}drop(e){this.into.remove(e.s),e.s.material.dispose()}}function Wn(i,e=!1){const t=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,l=new Ht;l.morphTargetsRelative=a;let c=0;for(let u=0;u<i.length;++u){const f=i[u];let d=0,h=0;if(t!==(f.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const g in f.attributes){if(!n.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+'. All geometries must have compatible attributes; make sure "'+g+'" attribute exists among all geometries, or in none of them.'),null;r[g]===void 0&&(r[g]=[]),r[g].push(f.attributes[g]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". Make sure all geometries have the same number of attributes."),null;if(a!==f.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const g in f.morphAttributes){if(!s.has(g))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+".  .morphAttributes must be consistent throughout all geometries."),null;if(f.morphAttributes[g].length!==i[0].morphAttributes[g].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+'. All geometries must have the same number of morph targets for the "'+g+'" morph attribute.'),null;o[g]===void 0&&(o[g]=[]),o[g].push(f.morphAttributes[g]),h++}if(h!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". Make sure all geometries have the same number of morph attributes."),null;if(e){let g;if(t)g=f.index.count;else if(f.attributes.position!==void 0)g=f.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,g,u),c+=g}}if(t){let u=0;const f=[];for(let d=0;d<i.length;++d){const h=i[d].index;for(let g=0;g<h.count;++g)f.push(h.getX(g)+u);u+=i[d].attributes.position.count}l.setIndex(f)}for(const u in r){const f=If(r[u]);if(!f)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" attribute."),null;l.setAttribute(u,f)}for(const u in o){const f=o[u][0].length;if(f!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[u]=[];for(let d=0;d<f;++d){const h=[];for(let v=0;v<o[u].length;++v)h.push(o[u][v][d]);const g=If(h);if(!g)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" morphAttribute."),null;l.morphAttributes[u].push(g)}}}return l}function If(i){let e,t,n,s=-1,r=0;for(let c=0;c<i.length;++c){const u=i[c];if(e===void 0&&(e=u.array.constructor),e!==u.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=u.itemSize),t!==u.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=u.normalized),n!==u.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=u.gpuType),s!==u.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=u.count*t}const o=new e(r),a=new ii(o,t,n);let l=0;for(let c=0;c<i.length;++c){const u=i[c];if(u.isInterleavedBufferAttribute){const f=l/t;for(let d=0,h=u.count;d<h;d++)for(let g=0;g<t;g++){const v=u.getComponent(d,g);a.setComponent(d+f,g,v)}}else o.set(u.array,l);l+=u.count*t}return s!==void 0&&(a.gpuType=s),a}const e0={w:.86,h:1.72,d:.42},JS=new D(0,e0.h+.1,0);function QS(){const i=N(new ge,zr.x,zr.y,zr.z),{w:e,h:t,d:n}=e0,s=ct({color:V.n44,roughness:.45,clearcoat:.6,clearcoatRoughness:.3}),r=[];for(const d of[-1,1]){const h=xn(.05,t,n,.018);h.translate(d*(e/2-.025),t/2,0),r.push(h)}for(const d of[.05,.6,1.15,t-.025]){const h=xn(e,.05,n,.018);h.translate(0,d,0),r.push(h)}const o=xn(e-.06,t-.06,.02,.008);o.translate(0,t/2,-n/2+.02),r.push(o),i.add(new pe(Wn(r),s));const a=[[],[],[],[]],l=[G.green,G.white,G.dark,ct({color:V.g400,roughness:.4,clearcoat:.8,clearcoatRoughness:.2})];let c=11;const u=()=>(c=(c*9301+49297)%233280)/233280;return[[.075,.33],[.625,.05],[1.175,.33]].forEach(([d,h],g)=>{let v=-.38;for(;v<h;){const p=.05+u()*.035,m=.27+u()*.17,x=xn(p,m,.28,.01,2);x.translate(v+p/2,d+m/2,.03),a[Math.floor(u()*4)].push(x),v+=p+.008}if(g===1){const p=new $n(.12,24,16);p.translate(.2,d+.17,.03),a[1].push(p)}}),a.forEach((d,h)=>{if(d.length===0)return;const g=d.map(v=>v.index===null?v:v.toNonIndexed());i.add(new pe(Wn(g),l[h]))}),i}const lo='"JetBrains Mono", "SF Mono", Menlo, monospace',Zt='"Helvetica Neue", Helvetica, Arial, sans-serif';function or(i,e,t){const[n,s]=wt(i,e);return t(s,i,e),At(n)}function co(i,e,t,n={}){const s=new pe(new Ct(i,e),yt({map:t,roughness:.6,transparent:!0,...n}));return s.userData.noShadow=!0,s}const uo=new D(0,1.62,0),jS=1300,ey=3.2,Ar={shut:.29,out:.62,openMs:380,shutMs:300};function ty(i,e,t){const n=ct({color:V.ncc,roughness:.32,metalness:.2,clearcoat:.9,clearcoatRoughness:.18}),s=ct({color:V.ne6,roughness:.32,metalness:.1,clearcoat:.9,clearcoatRoughness:.18});function r(d,h){const g=new ge;g.add(N(be(.74,1.12,.6,.06,n,5),0,.56,0));const v=[];for(let M=0;M<3;M++){const _=N(new ge,0,.21+M*.345,Ar.shut);_.add(be(.64,.3,.05,.035,s));const w=new Pn(.018,.16,4,10);w.rotateZ(Math.PI/2),w.translate(0,.075,.045),_.add(new pe(w,G.chrome)),g.add(_),v.push(_)}const p=or(320,96,(M,_,w)=>{M.fillStyle="#ffffff",M.beginPath(),M.roundRect(0,0,_,w,14),M.fill(),M.fillStyle="#111111",M.font=`700 40px ${lo}`,M.textAlign="center",M.fillText(h,_/2,62)});v[2].add(N(co(.34,.1,p),0,-.04,.0265));const m=or(512,128,(M,_,w)=>{M.fillStyle="#ffffff",M.beginPath(),M.roundRect(0,0,_,w,20),M.fill(),M.fillStyle="#111111",M.font=`700 ${d.length>7?66:78}px ${lo}`,M.textAlign="center",M.fillText(d,_/2,86)}),x=N(new ge,0,1.12,.1);g.add(x),x.add(N(be(.96,.25,.025,.012,G.white),0,.2,0)),x.add(N(co(.94,.235,m),0,.2,.0135));for(const M of[-.3,.3])x.add(N(We(.012,.012,.09,G.chrome,8),M,.04,0));return g.add(yi(1.1,.95,.5)),{group:g,top:v[2]}}function o(d,h){d.position.set(h.x,h.y,h.z),d.rotation.y=h.yaw,d.scale.setScalar(h.s)}const a=r("notes","todo.md"),l=r("records","payroll.csv");a.top.name="notes-drawer",o(a.group,mh),o(l.group,b0);let c=!1;const u={},f={};return{notes:a.group,records:l.group,inside:()=>c,moveNotesInside(d){i.cancel(u),c=!0;const h=a.group;if(!d||t()){o(h,mn);return}const g=h.position.clone(),v=new D(mn.x,mn.y,mn.z),p=h.rotation.y,m=us(mn.yaw-p),x=h.scale.x;i.to({},{},jS,{owner:u,ease:Se.io,onUpdate:M=>{h.position.lerpVectors(g,v,M),h.position.y+=Math.sin(M*Math.PI)*ey,h.rotation.y=p+m*M,h.scale.setScalar(Dt(x,mn.s,M))},onDone:()=>{h.position.copy(v),e.puff(v,.7,12),e.sparkle(v.clone().addScaledVector(uo,mn.s),10),i.to({},{},520,{owner:u,onUpdate:(M,_)=>{const w=.12*Math.exp(-5*_)*Math.cos(3.4*Math.PI*_);h.scale.set(mn.s*(1+w*.6),mn.s*(1-w),mn.s*(1+w*.6))},onDone:()=>o(h,mn)})}})},moveNotesOutside(){i.cancel(u),c=!1,o(a.group,mh)},drawer(d,h){i.cancel(f);const g=d?Ar.out:Ar.shut;if(!h||t()){a.top.position.z=g;return}i.to(a.top.position,{z:g},d?Ar.openMs:Ar.shutMs,{owner:f,ease:d?Se.outC:Se.io})},stop(){i.cancel(u),i.cancel(f)}}}const ny="Cloud",ks={w:304,h:128,tall:.23},iy=new D(0,.45,0),Hl={rest:2.4,more:7},Vl={rest:.42,more:.5},sy=.05;function ry(){const i=N(new ge,Gn.x,Gn.y,Gn.z);i.scale.setScalar(Gn.s),i.rotation.y=Gn.yaw;const e=new ge;e.name="cloud-body",i.add(e);const t=ct({color:V.white,roughness:.62,sheen:.5,sheenColor:new Xe(V.g50),sheenRoughness:.7,emissive:V.green,emissiveIntensity:0}),n=yt({color:V.g800,emissive:V.green,emissiveIntensity:Hl.rest,roughness:.5});for(const[l,c,u,f]of[[-.46,-.05,-.03,.25],[-.18,.1,-.05,.34],[.17,.08,-.06,.31],[.45,-.05,-.03,.24],[0,-.1,.1,.27],[-.3,-.12,.08,.2],[.3,-.12,.08,.2]])e.add(N(Nt(f,t,32,20),l,c,u));const s=new pe(new oi(.58,.46,.05,44),n);s.scale.z=.42,s.userData.noShadow=!0,e.add(N(s,0,-.27,0));const r=new Hi(new ri({map:gs(),color:new Xe(V.green).multiplyScalar(1.5),transparent:!0,opacity:Vl.rest,blending:Xn,depthWrite:!1}));r.scale.set(2,.8,1),r.renderOrder=8,e.add(N(r,0,-.32,0));const o=or(ks.w,ks.h,(l,c,u)=>{l.fillStyle="rgba(13,13,13,0.92)",l.beginPath(),l.roundRect(5,5,c-10,u-10,58),l.fill(),l.strokeStyle=V.green,l.lineWidth=6,l.stroke(),l.font=`800 60px ${Zt}`,l.textAlign="center",l.fillStyle="#ffffff",l.fillText(ny,c/2,86)}),a=new pe(new Ct(ks.tall*ks.w/ks.h,ks.tall),new qn({map:o,transparent:!0,depthWrite:!1}));return a.renderOrder=9,a.userData.noShadow=!0,e.add(N(a,0,-.08,.42)),{group:i,body:e,own:[t,n],glow(l){n.emissiveIntensity=Hl.rest+Hl.more*l,r.material.opacity=Vl.rest+Vl.more*l,t.emissiveIntensity=sy*l}}}const Df=DS.floor,oy=new D(Gl.room.pos[0],Gl.room.pos[1]-IS,Gl.room.pos[2]),ay=11,t0=.825,Wl=t0/1.1,ly=560,cy=650,uy=300,hy=.15,Nf=.24,fy={from:4e3,to:6e3},dy=5,Uf={idle:200,thinking:450},Xl={yaw:.45,pitch:-.5,roll:.1},py=.001,Of={yaw:.6,pitch:.3},Or={x:-1.9,z:.2,hand:.24},my=1800,Qi={x:.25,z:-2.8,arc:.3,swings:3,ease:.18,lift:.1,rise:.35},gy=1200,Qn={roll:-(Math.PI/2-.12),spin:-.35,x:-.45,arms:{lx:-1.4,lz:.5,rx:-1.35,rz:.3},antenna:.12,eyes:.6},_y=[[-.17,.085,.085],[.17,.085,.085],[0,.56,.42],[.305,1.22,.2],[.305,1.5,.2],[.503,1.25,.015],[.503,1.47,.015]],ji={droop:340,sink:{delay:160,ms:560},land:330,bounce:.05,squash:.07,rock:.07},Ff={ms:260,roll:.3},Pi={eyes:240,rise:{delay:120,ms:620},stretch:760,arms:2.75,back:.3,tall:.06},vy={bloom:{eyes:8,antenna:7,stopped:10},plain:{eyes:1,antenna:1,stopped:1}};class xy{root=new ge;mood="idle";pose=null;look=null;glance=null;walking=!1;slumber="awake";tweens;calm;blinkEvery;lookRate;glow;bob=new ge;head=new ge;armL=new ge;armR=new ge;footL;footR;shade;eyes;antenna;eyeCanvas;eyeTex;eyeKey="";hop={y:0,squash:0};cheer={k:0};waving={k:0,swing:0,lift:0};down={k:0,lids:0,peek:0,stretch:0,bounce:0,squash:0,rock:0};landed=!1;stirred=!1;gaze={yaw:0,pitch:0,roll:0};blinkAt=null;blinkBooked=!1;beaming=!1;moves={};turns={};hops={};cheers={};waves={};blinks={};beams={};sleeps={};stirs={};constructor(e,t,n={}){this.tweens=e,this.calm=t,this.blinkEvery=n.blinkEvery??fy,this.lookRate=n.lookRate??dy,this.glow=vy[n.glow??"bloom"];const[s,r]=wt(256,160);this.eyeCanvas=r,this.eyeTex=At(s),this.antenna=Jt(V.green,this.glow.antenna),this.eyes=ct({color:V.black,roughness:.2,clearcoat:1,clearcoatRoughness:.05,emissive:V.green,emissiveIntensity:this.glow.eyes,emissiveMap:this.eyeTex}),n.glow==="plain"&&(this.antenna.toneMapped=!1,this.eyes.toneMapped=!1,this.eyes.transparent=!0,this.eyes.alphaMap=this.eyeTex,this.eyes.clearcoat=0,this.eyes.specularIntensity=0);const{root:o,bob:a,head:l,armL:c,armR:u}=this;o.add(a),a.rotation.order="ZYX";const f=new Pn(.085,.13,6,14);f.rotateX(Math.PI/2),this.footL=N(new pe(f,G.graphite),-.17,.085,.04),this.footR=N(new pe(f,G.graphite),.17,.085,.04),a.add(this.footL,this.footR);const d=Nt(.42,G.white,48,32);d.scale.set(1,1,.88),a.add(N(d,0,.56,0));const h=We(.075,.075,.03,G.green,32);h.rotation.x=Math.PI/2,a.add(N(h,0,.6,.36));const g=new Pn(.068,.2,6,12);g.translate(0,-.14,0),N(c,-.41,.7,0),N(u,.41,.7,0),c.rotation.z=-.28,u.rotation.z=.28;for(const _ of[c,u]){const w=new pe(g,G.white);w.userData.arm=!0,_.add(w)}a.add(c,u),a.add(N(We(.13,.15,.1,G.graphite,24),0,.99,0)),a.add(N(l,0,1.02,0)),l.add(N(be(.94,.68,.7,.2,G.white,6),0,.34,0));const v=new Yn(Un(.74,.48,.14),{depth:.03,bevelEnabled:!0,bevelThickness:.012,bevelSize:.012,bevelSegments:3,curveSegments:10});l.add(N(new pe(v,G.screen),0,.35,.318));const p=N(new pe(new Ct(.64,.4),this.eyes),0,.35,.3625);p.userData.noShadow=!0,l.add(p);const m=new oi(.11,.11,.08,32);m.rotateZ(Math.PI/2),l.add(N(new pe(m,G.graphite),-.49,.34,0)),l.add(N(new pe(m,G.graphite),.49,.34,0));const x=new Qt(.1,.014,10,32);x.rotateY(Math.PI/2),l.add(N(new pe(x,G.green),-.535,.34,0)),l.add(N(new pe(x,G.green),.535,.34,0)),l.add(N(We(.016,.016,.24,G.graphite,10),.16,.8,0));const M=Nt(.058,this.antenna,20,14);M.userData.noShadow=!0,l.add(N(M,.16,.95,0)),o.scale.setScalar(t0),this.shade=N(yi(1.3,1.1,.5),0,.006,0),o.add(this.shade),o.traverse(_=>{_.userData.robot=!0}),this.drawEyes("idle",1,0,0,0,0)}headTop(e){this.head.getWorldPosition(e),e.y+=1.08*Wl;const t=this.down.k;if(t===0)return e;const n=this.head.localToWorld(new D(0,.34,0));return n.y+=.68*Wl,e.lerp(n,t)}setMood(e){this.mood=e,e==="happy"&&(this.cheerOnce(),this.hopOnce())}brainIn(){this.calm()||(this.cheerOnce(),this.hopOnce()),this.beam()}lieDown(e=!1){this.stopMoving();for(const s of[this.sleeps,this.stirs,this.hops,this.cheers])this.tweens.cancel(s);this.endWave(),this.endBeam(),this.hop.y=0,this.hop.squash=0,this.cheer.k=0,this.slumber="asleep",this.mood="idle",this.pose=null,this.look=null,this.blinkAt=null,this.stirred=!1,this.landed=!1;const{down:t}=this;if(Object.assign(t,{peek:0,stretch:0,bounce:0,squash:0,rock:0}),e||this.calm()){t.k=1,t.lids=1,this.landed=!0,this.settle();return}const n=this.sleeps;this.tweens.to(t,{lids:1},ji.droop,{owner:n,ease:Se.io}),this.tweens.to(t,{k:1},ji.sink.ms,{owner:n,delay:ji.sink.delay,ease:Se.inQ,onDone:()=>this.tweens.to({},{},ji.land,{owner:n,onUpdate:(s,r)=>{t.squash=r<.4?ji.squash*Math.sin(r/.4*Math.PI):0,t.bounce=r>.15?ji.bounce*Math.sin((r-.15)/.85*Math.PI):0,t.rock=ji.rock*Math.sin(r*2*Math.PI)*(1-r)},onDone:()=>{Object.assign(t,{bounce:0,squash:0,rock:0}),this.landed=!0}})})}lying(){return this.slumber==="asleep"&&this.landed&&!this.stirred}stir(e){this.slumber!=="asleep"||e===this.stirred||(this.stirred=e,this.tweens.cancel(this.stirs),this.calm()?this.down.peek=e?1:0:this.tweens.to(this.down,{peek:e?1:0},Ff.ms,{owner:this.stirs}))}getUp(e,t=!1){if(this.slumber==="awake"){e();return}this.tweens.cancel(this.sleeps),this.tweens.cancel(this.stirs),this.stirred=!1,this.landed=!1;const{down:n}=this;if(Object.assign(n,{peek:0,bounce:0,squash:0,rock:0}),t||this.calm()){Object.assign(n,{k:0,lids:0,stretch:0}),this.slumber="awake",t||this.beam(),this.settle(),e();return}this.slumber="waking";const s=this.sleeps;this.tweens.to(n,{lids:0},Pi.eyes,{owner:s,ease:Se.io}),this.tweens.to(n,{k:0},Pi.rise.ms,{owner:s,delay:Pi.rise.delay,ease:Se.io,onDone:()=>{this.beam(),this.tweens.to({},{},Pi.stretch,{owner:s,onUpdate:(r,o)=>{n.stretch=Se.io(bn(Math.min(o/.38,(1-o)/.42),0,1))},onDone:()=>{n.stretch=0,this.slumber="awake",e()}})}})}placeAt(e,t,n){this.stopMoving();for(const s of[this.hops,this.cheers,this.sleeps,this.stirs])this.tweens.cancel(s);this.endBeam(),this.root.position.set(e,Df,t),this.root.rotation.y=n,this.hop.y=0,this.hop.squash=0,this.cheer.k=0,this.endWave(),this.slumber="awake",this.stirred=!1,this.landed=!1,Object.assign(this.down,{k:0,lids:0,peek:0,stretch:0,bounce:0,squash:0,rock:0}),this.pose=null,this.look=null,this.settle()}walkTo(e,t,n,s){this.stopMoving(),this.pose=null,this.look=null;const r=this.root.position.clone(),o=new D(e,Df,t),a=r.distanceTo(o);if(a<.02){this.turnTo(n,320),s();return}if(this.calm()){const l=this.root.rotation.y,c=us(n-l);this.tweens.to({},{},uy,{owner:this.moves,ease:Se.io,onUpdate:u=>{this.root.position.lerpVectors(r,o,u),this.root.rotation.y=l+c*u},onDone:s});return}this.turnTo(Math.atan2(o.x-r.x,o.z-r.z),240),this.walking=!0,this.tweens.to({},{},Math.max(cy,a*ly),{owner:this.moves,ease:Se.io,delay:140,onUpdate:l=>this.root.position.lerpVectors(r,o,l),onDone:()=>{this.walking=!1,this.turnTo(n,320),s()}})}turnTo(e,t){this.tweens.cancel(this.turns);const n=this.root.rotation.y,s=us(e-n);this.tweens.to({},{},t,{owner:this.turns,ease:Se.io,onUpdate:r=>{this.root.rotation.y=n+s*r}})}stepBack(e){this.tweens.cancel(this.moves),this.walking=!1;const t=this.root.position.clone(),n=this.root.rotation.y,s=new D(-Math.sin(n),0,-Math.cos(n)).multiplyScalar(hy);this.tweens.to({},{},380,{owner:this.moves,ease:Se.outC,onUpdate:r=>this.root.position.copy(t).addScaledVector(s,r),onDone:e})}update(e,t){const n=r=>1-Math.exp(-(t/1e3)*r),s=this.frame(e,n(16),n(this.lookRate));return this.bookBlink(),s}settle(){this.blinkAt=null,this.walking=!1,this.frame(performance.now(),1,1)}stopMoving(){this.tweens.cancel(this.moves),this.tweens.cancel(this.turns),this.walking=!1}stop(){this.stopMoving();for(const e of[this.hops,this.cheers,this.waves,this.blinks,this.sleeps,this.stirs])this.tweens.cancel(e);this.endBeam(),this.blinkBooked=!1}hopOnce(){if(this.calm())return;this.tweens.cancel(this.hops);const e=this.hop.y,t=this.waving.lift;this.endWave(),this.tweens.to({},{},400,{owner:this.hops,onUpdate:n=>{const s=Nf-(n<.5?e:0),r=Nf-s*(1-2*n)**2;this.hop.y=Math.max(r,t*Math.max(0,1-n/.2)),n<.15?this.hop.squash=-.08*(n/.15):n>.85?this.hop.squash=.1*Math.sin((n-.85)/.15*Math.PI):this.hop.squash=.04},onDone:()=>{this.hop.y=0,this.hop.squash=0}})}wave(){this.calm()||(this.tweens.cancel(this.waves),this.tweens.to({},{},my,{owner:this.waves,onUpdate:(e,t)=>{this.waving.k=Se.io(bn(Math.min(t,1-t)/Qi.ease,0,1)),this.waving.swing=Math.sin(t*Qi.swings*2*Math.PI)*Qi.arc;const n=bn(Math.min(t,1-t)/Qi.rise,0,1);this.waving.lift=Qi.lift*(1-Math.cos(n*Math.PI))/2},onDone:()=>this.endWave()}))}endWave(){this.tweens.cancel(this.waves),this.waving.k=0,this.waving.swing=0,this.waving.lift=0}endBeam(){this.tweens.cancel(this.beams),this.beaming=!1}beam(){this.tweens.cancel(this.beams),this.beaming=!0,this.tweens.after(gy,()=>this.endBeam(),this.beams)}frame(e,t,n){const s=e/1e3,r=this.walking?Math.sin(s*ay):0;let o=this.walking||this.pose==="type";const{bob:a,hop:l,down:c}=this,u=Qn.roll*c.k+c.rock,f=Pi.tall*c.stretch;a.position.x=Qn.x*c.k,a.position.y=Math.abs(r)*.05+l.y+this.waving.lift+f+My(u)+c.bounce,a.rotation.set(0,Qn.spin*c.k,r*.07+u),a.scale.set(1+l.squash*.6-c.squash-f*.5,1-l.squash+c.squash*.5+f,1+l.squash*.6+c.squash*.5-f*.5),this.footL.position.y=.085+Math.max(0,r)*.07,this.footR.position.y=.085+Math.max(0,-r)*.07,this.shade.position.x=(Qn.x+.86)*c.k,this.shade.scale.x=1+.55*c.k;const d=this.armsAt(s,r);for(const[_,w,b]of[[this.armL.rotation,"x",d.lx],[this.armR.rotation,"x",d.rx],[this.armL.rotation,"z",d.lz],[this.armR.rotation,"z",d.rz]])kf(_,w,b,t)&&(o=!0);const h=this.aim();for(const _ of["yaw","pitch","roll"])kf(this.gaze,_,h[_],n)&&(o=!0);this.head.rotation.set(this.gaze.pitch,this.gaze.yaw,this.gaze.roll);let g=1;if(this.blinkAt!==null){const _=this.mood==="thinking"?Uf.thinking:Uf.idle,w=(e-this.blinkAt)/_;w>=1?this.blinkAt=null:(g=Math.abs(Math.cos(Math.max(0,w)*Math.PI)),o=!0)}const v=this.beaming?"happy":this.mood,p=_=>Math.round(_*10)/10,m=1-c.lids;this.drawEyes(v,p(g),p(bn(this.gaze.yaw*.8,-1,1)*m),p(bn(this.gaze.pitch*1.5,-1,1)*m),p(c.lids),p(c.peek));const x=v==="stopped",M=x?this.glow.stopped:this.glow.antenna;return this.eyes.emissive.copy(x?zt.red:zt.green),this.eyes.emissiveIntensity=this.glow.eyes*Dt(1,Qn.eyes,c.lids),this.antenna.emissive.copy(x?zt.red:zt.green),this.antenna.emissiveIntensity=M*Dt(1,Qn.antenna,c.lids),o}armsAt(e,t){const n=this.cheer.k,s={lx:t*.55,rx:-t*.55,lz:Dt(-.28,-1.9,n),rz:Dt(.28,1.9,n)};switch(this.pose){case"type":s.lx=-1.2+Math.max(0,Math.sin(e*21))*.22,s.rx=-1.2+Math.max(0,Math.sin(e*21+1.7))*.22,s.lz=-.1,s.rz=.1;break;case"reach":s.rx=-1.5,s.rz=.1;break;case"reach2":s.lx=-1.45,s.rx=-1.45,s.lz=-.08,s.rz=.08;break;case"rest":{const l=Sy(this.waving.lift);s.lx=l,s.rx=l,s.lz=-.2,s.rz=Or.z;break}}const r=this.waving;r.k>0&&(s.lx=Dt(s.lx,Qi.x,r.k),s.lz=Dt(s.lz,Qi.z+r.swing,r.k));const{k:o,stretch:a}=this.down;if(o>0){const l=Math.min(1,o*1.8);s.lx=Dt(s.lx,Qn.arms.lx,l),s.lz=Dt(s.lz,Qn.arms.lz,l),s.rx=Dt(s.rx,Qn.arms.rx,l),s.rz=Dt(s.rz,Qn.arms.rz,l)}return a>0&&(s.lx=Dt(s.lx,Pi.back,a),s.rx=Dt(s.rx,Pi.back,a),s.lz=Dt(s.lz,-2.75,a),s.rz=Dt(s.rz,Pi.arms,a)),s}aim(){if(this.slumber==="asleep"||this.down.k>.5)return{yaw:0,pitch:0,roll:this.stirred&&!this.calm()?Ff.roll:0};const{yaw:e,pitch:t}=this.glance===null?this.toward(this.look??oy):yy(this.glance);return this.mood!=="thinking"?{yaw:e,pitch:t,roll:0}:{yaw:bn(e+Xl.yaw,-1.05,1.05),pitch:Xl.pitch,roll:Xl.roll}}toward(e){const t=this.root.position,n=Math.atan2(e.x-t.x,e.z-t.z),s=bn(us(n-this.root.rotation.y),-1.05,1.05),r=e.y-(t.y+1.3*Wl),o=Math.hypot(e.x-t.x,e.z-t.z);return{yaw:s,pitch:bn(-Math.atan2(r,o),-.45,.32)*.8}}bookBlink(){const e=()=>!this.calm()&&this.slumber==="awake"&&(this.mood==="idle"||this.mood==="thinking");if(!e()){this.blinkBooked&&this.tweens.cancel(this.blinks),this.blinkBooked=!1;return}if(this.blinkBooked||this.blinkAt!==null)return;this.blinkBooked=!0;const{from:t,to:n}=this.blinkEvery,s=t+Math.random()*(n-t);this.tweens.after(s,()=>{this.blinkBooked=!1,e()&&(this.blinkAt=performance.now())},this.blinks)}cheerOnce(){this.tweens.cancel(this.cheers),this.tweens.to(this.cheer,{k:1},300,{owner:this.cheers,ease:Se.outC,onDone:()=>this.tweens.to(this.cheer,{k:0},500,{owner:this.cheers,ease:Se.io,delay:450})})}drawEyes(e,t,n,s,r,o){const a=`${e}|${t}|${n}|${s}|${r}|${o}`;if(a===this.eyeKey)return;this.eyeKey=a;const l=this.eyeCanvas;l.fillStyle=V.black,l.fillRect(0,0,256,160),l.fillStyle=V.white,l.strokeStyle=V.white,l.lineCap="round",l.lineJoin="round";const c=128+n*20,u=80+s*14,f=52;if(r>=1)for(const d of[-1,1]){const h=d===-1?27*o:0;if(h>=7){l.beginPath(),l.roundRect(c+d*f-17,u+27-h,34,h,Math.min(34,h)/2),l.fill();continue}l.lineWidth=13,l.beginPath(),l.moveTo(c+d*f-23,u+2),l.quadraticCurveTo(c+d*f,u+30,c+d*f+23,u+2),l.stroke()}else if(e==="happy"){l.lineWidth=15;for(const d of[-1,1])l.beginPath(),l.arc(c+d*f,u+16,25,Math.PI*1.15,Math.PI*1.85),l.stroke()}else if(e==="stopped"){l.lineWidth=13;for(const d of[-1,1]){const h=c+d*f;l.beginPath(),l.moveTo(h+d*15,u-19),l.lineTo(h-d*13,u),l.lineTo(h+d*15,u+19),l.stroke()}}else for(const d of[-1,1]){const h=Math.max(7,54*t*(1-r)),g=Dt(u-h/2,u+27-h,Math.min(1,r*2));l.beginPath(),l.roundRect(c+d*f-17,g,34,h,Math.min(34,h)/2),l.fill()}this.eyeTex.needsUpdate=!0}}function My(i){if(i===0)return 0;const[e,t]=[Math.sin(i),Math.cos(i)];return Math.max(..._y.map(([n,s,r])=>r-(n*e+s*t)))}function Sy(i){if(i===0)return Or.x;const e=Math.cos(Or.x)+i/(Or.hand*Math.cos(Or.z));return-Math.acos(bn(e,-1,1))}function yy({x:i,y:e}){return{yaw:bn(i,-1,1)*Of.yaw,pitch:bn(e,-1,1)*Of.pitch}}function kf(i,e,t,n){const s=i,r=Dt(s[e],t,n);return Math.abs(t-r)<py?(s[e]=t,!1):(s[e]=r,!0)}const uu=700,ql={current:null,arrivedAt:null,waiting:null};function n0(i,e){return{...i,waiting:e===i.current?null:e}}function wy(i,e){return{...i,arrivedAt:e}}function by(i){return{current:null,arrivedAt:null,waiting:i.waiting}}function Ey(i,e){return i.waiting!==null||e===null?i:n0(i,e)}function Ty(i,e){return i.waiting===null?{q:i,go:null}:i.current===null||i.arrivedAt!==null&&e-i.arrivedAt>=uu?{q:{current:i.waiting,arrivedAt:null,waiting:null},go:i.waiting}:{q:i,go:null}}function Ay(){const i=new ge;i.add(N(We(.09,.1,.03,G.graphite),0,.015,0));const e=We(.012,.012,.42,G.graphite,10);e.rotation.z=.3,i.add(N(e,-.06,.22,0));const t=new pe(new Wa(.12,.14,32,1,!0),ct({color:V.white,roughness:.35,clearcoat:1,side:_n}));t.rotation.z=.5,i.add(N(t,-.15,.42,0));const n=Nt(.04,yt({color:V.white,emissive:V.white,emissiveIntensity:3}),16,12);return n.userData.noShadow=!0,i.add(N(n,-.13,.38,0)),i.add(N(new Ya(V.g50,1.4,2.4,1.6),-.12,.34,0)),i}function Ry(){const i=new ge;return i.add(N(We(.055,.05,.1,G.white,24),0,.05,0)),i.add(N(new pe(new Qt(.03,.009,8,16),G.white),.06,.05,0)),i}const i0=new D(-.05,1.32,-.1),s0=800,Cy=1100;function Py(i,e){const t=N(new ge,Bi.x,Bi.y,Bi.z);t.add(N(be(1.6,.07,.7,.03,G.white,4),0,.64,0));const n=[];for(const[p,m]of[[-.72,-.28],[.72,-.28],[-.72,.28],[.72,.28]]){const x=new oi(.026,.022,.61,14);x.translate(p,.305,m),n.push(x)}t.add(new pe(Wn(n),G.graphite));const s=new Oy(i,e),r=N(new ge,-.05,.675,-.12);r.rotation.y=.1,t.add(r),r.add(N(be(.3,.03,.2,.012,G.graphite),0,.015,0)),r.add(N(We(.028,.034,.24,G.graphite,16),0,.14,-.03)),r.add(N(be(.5,.34,.12,.08,G.white,5),0,.42,-.07)),r.add(N(be(.78,.52,.07,.07,G.white,5),0,.42,0));const o=new pe(new Ct(.68,.425),ct({color:V.black,roughness:.16,clearcoat:1,clearcoatRoughness:.04,emissive:V.white,emissiveMap:s.texture,emissiveIntensity:1.55}));o.userData.noShadow=!0,r.add(N(o,0,.425,.0362));const a=Nt(.012,Jt(V.green,6),10,8);a.userData.noShadow=!0,r.add(N(a,.31,.19,.035));const l=N(new ge,-.04,.675,.17);l.rotation.y=.06,t.add(l),l.add(N(be(.56,.035,.19,.016,G.soft),0,.0175,0));const c=[],u=[];for(let p=0;p<3;p++)for(let m=0;m<11;m++){const x=xn(.038,.016,.036,.007,2);x.translate(-.23+m*.046,.042,-.062+p*.044),(p===1&&m===10?u:c).push(x)}const f=xn(.22,.016,.034,.007,2);f.translate(0,.042,.068),c.push(f),l.add(new pe(Wn(c),G.white),new pe(Wn(u),G.green));const d=N(new ge,-.6,.675,.06);d.rotation.y=.25,t.add(d),d.add(N(be(.5,.032,.36,.012,G.green),0,.016,0)),d.add(N(be(.16,.032,.06,.012,G.green),-.15,.016,-.19));const h=or(256,80,p=>{p.fillStyle="#ffffff",p.beginPath(),p.roundRect(0,0,256,80,12),p.fill(),p.fillStyle="#111111",p.font=`700 40px ${lo}`,p.textAlign="center",p.fillText("notes.md",128,54)}),g=co(.32,.1,h);g.rotation.x=-Math.PI/2,d.add(N(g,.02,.0335,.04));const v={p:d.position.clone(),q:d.quaternion.clone()};return t.add(N(Ay(),.64,.675,-.18)),t.add(N(Ry(),.5,.675,.2)),{group:t,folder:d,home:v,screen:s}}function Bf(i,e){const t=[];let n=i;for(;n.length>e;){let s=n.lastIndexOf(" ",e);s<e*.4&&(s=e),t.push(n.slice(0,s)),n=n.slice(s).replace(/^ /,"")}return t.push(n),t}const Yl=V.green,Ly=V.ne6,Iy=V.red,Dy=V.n88,$l=512,zf=320,Gf=32,Ny=14,Bs={x:10,y:45,w:492,h:270},Uy=392;class Oy{texture;g;tweens;calm;sandbox=null;lines=[];typing=null;picture=null;drawn="";constructor(e,t){this.tweens=e,this.calm=t;const[n,s]=wt($l,zf);this.g=s,this.texture=At(n),this.draw()}run(e){this.entered();const t={text:e,k:this.calm()?1:0};this.typing=t,t.k<1&&this.tweens.to(t,{k:1},s0,{owner:this,onUpdate:()=>this.draw()}),this.draw()}out(e,t){this.entered();for(const n of e)this.lines.push([n,t?Iy:Ly]);this.lines.splice(0,Math.max(0,this.lines.length-Ny)),this.draw()}chart(e,t=""){this.entered();const n={img:e,name:t,k:this.calm()?1:0};this.picture=n,n.k<1&&this.tweens.to(n,{k:1},Cy,{owner:this,ease:Se.outC,onUpdate:()=>this.draw()}),this.draw()}title(e){this.sandbox=e,this.draw()}clear(){this.tweens.cancel(this),this.lines=[],this.typing=null,this.picture=null,this.draw()}entered(){this.tweens.cancel(this),this.typing!==null&&this.lines.push([`$ ${this.typing.text}`,Yl]),this.typing=null,this.picture=null}draw(){const{g:e,picture:t}=this;let n=[];if(t===null){for(const[o,a]of this.lines)for(const l of Bf(o,Gf))n.push([l,a]);const r=this.typing===null?"":this.typing.text.slice(0,Math.ceil(this.typing.text.length*this.typing.k));for(const o of Bf(`$ ${r}`,Gf))n.push([o,Yl]);n=n.slice(-7)}const s=JSON.stringify([this.sandbox,n,t===null?null:[t.name,Math.round(t.k*80)]]);if(s!==this.drawn){if(this.drawn=s,e.fillStyle=V.n0d,e.fillRect(0,0,$l,zf),e.fillStyle=V.n1a,e.fillRect(0,0,$l,40),[V.green,V.n44,V.n44].forEach((r,o)=>{e.fillStyle=r,e.beginPath(),e.arc(24+o*22,20,6.5,0,7),e.fill()}),e.fillStyle=Dy,e.font=`600 19px ${lo}`,t!==null){e.fillText(ao(e,t.name,Uy),100,27);const{img:r,k:o}=t,a=Math.min(Bs.w/r.width,Bs.h/r.height),[l,c]=[r.width*a,r.height*a],[u,f]=[Bs.x+(Bs.w-l)/2,Bs.y+(Bs.h-c)/2];e.save(),e.beginPath(),e.rect(u,f,l*o,c),e.clip(),e.fillStyle=V.white,e.fillRect(u,f,l,c),e.drawImage(r,u,f,l,c),e.restore()}else{e.fillText(this.sandbox===null?"":`sandbox@${this.sandbox}`,100,27),e.font=`600 24px ${lo}`,n.forEach(([o,a],l)=>{e.fillStyle=a,e.fillText(o,20,80+l*34)});const r=n[n.length-1][0];e.fillStyle=Yl,e.fillRect(20+e.measureText(r).width+4,80+(n.length-1)*34-21,13,25)}this.texture.needsUpdate=!0}}}const Fy=[...Object.keys(Yr),"desk","notes","records","door","home"],Wr=i=>Fy.includes(i),Hf={desk:{x:-.39,z:-.6,face:Math.PI},notes:{x:-1.55,z:.42,face:-Math.PI/2-.1},door:{x:1.75,z:.4,face:Math.PI/2},home:{x:en.x,z:en.z,face:en.yaw}},Vf=.45,Wf=.42,ar={x:Gt.w/2-.05-Wf,z:Gt.d/2-.05-Wf},Xf={x:.2,z:.35},ky=[0,.35,-.35,.7,-.7,1.05,-1.05,1.45,-1.45,1.9,-1.9,2.4,-2.4,Math.PI],By=[.06,.2],Fr={desk:{x:Bi.x,z:Bi.z,hx:.82,hz:.37,a:0},shelf:{x:zr.x,z:zr.z,hx:.45,hz:.23,a:0},cabinet:{x:mn.x,z:mn.z+.01,hx:.38,hz:.34,a:mn.yaw},switchyard:{x:Tn.x,z:Tn.z,hx:.5*Tn.s,hz:.29*Tn.s,a:Tn.yaw}},zy=Object.values(Fr);function js(i,e,t){const[n,s]=[e-i.x,t-i.z];if("r"in i)return Math.max(0,Math.hypot(n,s)-i.r);const[r,o]=[Math.cos(i.a),Math.sin(i.a)],a=n*r-s*o,l=n*o+s*r;return Math.hypot(Math.max(0,Math.abs(a)-i.hx),Math.max(0,Math.abs(l)-i.hz))}function hu(i,e){const{x:t,z:n}=Ta(i,[...e.tools]);return{x:t,z:n,r:Yr[i].r}}function Gy(i,e){const{x:t,z:n,r:s}=hu(i,e),r=e.tools.filter(c=>c!==i).map(c=>hu(c,e)),o=[...zy,...r],a=(c,u)=>Math.abs(c)<=ar.x&&Math.abs(u)<=ar.z&&o.every(f=>js(f,c,u)>=Vf),l=Math.atan2(Xf.x-t,Xf.z-n);for(const c of ky)for(const u of By){const f=s+Vf+u,d=t+Math.sin(l+c)*f,h=n+Math.cos(l+c)*f;if(a(d,h))return{x:d,z:h,face:Math.atan2(t-d,n-h)}}return null}function Hy(i,e){return i==="records"?null:i==="notes"?e.notesInside?Hf.notes:null:i==="desk"||i==="door"||i==="home"?Hf[i]:Gy(i,e)}const Zu=.35,Vy=.05,mi=.2;function Wy(i){return[Fr.desk,Fr.shelf,...i.notesInside?[Fr.cabinet]:[],...i.switchyard?[Fr.switchyard]:[],...i.tools.map(e=>hu(e,i))]}function ls(i,e,t){const[n,s]=i.x<e.x||i.x===e.x&&i.z<=e.z?[i,e]:[e,i],r=Math.max(1,Math.ceil(Math.hypot(s.x-n.x,s.z-n.z)/Vy));return t.every(o=>{const a=Math.min(Zu,js(o,n.x,n.z),js(o,s.x,s.z))-1e-9;for(let l=0;l<=r;l++){const c=n.x+(s.x-n.x)*l/r,u=n.z+(s.z-n.z)*l/r;if(js(o,c,u)<a)return!1}return!0})}function qf(i,e,t){const n=Wy(t),s={x:e.x,z:e.z};if(ls(i,s,n))return[s];const r=[],[o,a]=[Math.floor(ar.x/mi),Math.floor(ar.z/mi)];for(let l=-o;l<=o;l++)for(let c=-a;c<=a;c++){const u={x:l*mi,z:c*mi};if(n.some(d=>js(d,u.x,u.z)<Zu))continue;const f=Math.hypot(u.x-i.x,u.z-i.z)+Math.hypot(s.x-u.x,s.z-u.z);r.push({at:u,length:f})}r.sort((l,c)=>l.length-c.length);for(const{at:l}of r)if(ls(i,l,n)&&ls(l,s,n))return[l,s];return qy(i,s,n)??[s]}const Xy=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];function qy(i,e,t){const[n,s]=[Math.floor(ar.x/mi),Math.floor(ar.z/mi)],r=new Map;for(let f=-n;f<=n;f++)for(let d=-s;d<=s;d++){const h={x:f*mi,z:d*mi};if(t.some(p=>js(p,h.x,h.z)<Zu))continue;const g=ls(i,h,t)?Math.hypot(h.x-i.x,h.z-i.z):1/0,v=ls(h,e,t)?Math.hypot(e.x-h.x,e.z-h.z):1/0;r.set(`${f}:${d}`,{at:h,i:f,j:d,far:g,before:null,left:v,settled:!1})}let o=null,a=1/0;for(;;){let f=null;for(const d of r.values())!d.settled&&d.far<(f?.far??1/0)&&(f=d);if(f===null||f.far>=a)break;f.settled=!0,f.far+f.left<a&&(o=f,a=f.far+f.left);for(const[d,h]of Xy){const g=r.get(`${f.i+d}:${f.j+h}`);if(g===void 0||g.settled)continue;const v=f.far+Math.hypot(d,h)*mi;v<g.far&&ls(f.at,g.at,t)&&(g.far=v,g.before=f)}}if(o===null)return null;const l=[e];for(let f=o;f!==null;f=f.before)l.unshift(f.at);l.unshift(i);const c=[];let u=0;for(;u<l.length-1;){let f=l.length-1;for(;f>u+1&&!ls(l[u],l[f],t);)f-=1;c.push(l[f]),u=f}return c}const Yy=5200,Kl={w:.86,h:1.12},Rr=360,Ko=468,Li={from:.3,to:1.6,ms:520,awayMs:300},Yf={up:1.75,aside:1.3};function $y(i){const e=i.map(n=>n.replace(/^\s*\d+\s*[\t|]\s?/,"").trimEnd()).filter(n=>{const s=n.trim();return s!==""&&!/^@@ .* @@$/.test(s)&&!/^```/.test(s)}),t=e.find(n=>/^\s{0,3}#+\s/.test(n));return{head:t===void 0?null:t.replace(/^\s*#+\s*/,""),items:e.filter(n=>n!==t).map(n=>n.replace(/^\s*[-*]\s*(\[( |x)\]\s*)?/i,"").trim())}}function Ky(i,e){const[t,n]=wt(Rr,Ko),s=At(t),r=new Hi(new ri({map:s,transparent:!0,color:new Xe(.92,.92,.92),depthTest:!1}));r.name="todo-page",r.renderOrder=9,r.visible=!1,r.frustumCulled=!1;const o={};let a=Li.to;function l(f){a=f,r.scale.set(Kl.w*f,Kl.h*f,1),r.center.set(.5+Yf.aside/(Kl.w*f),.5)}function c(f){const{head:d,items:h}=$y(f);n.clearRect(0,0,Rr,Ko),n.fillStyle="#ffffff",n.beginPath(),n.roundRect(0,0,Rr,Ko,26),n.fill(),n.fillStyle=V.green,n.fillRect(28,30,54,8),n.fillStyle="#111111",n.font=`800 34px ${Zt}`,n.fillText("todo.md",28,84);let g=116;d!==null&&(n.fillStyle="#888888",n.font=`500 19px ${Zt}`,n.fillText(ao(n,d,Rr-56),28,g),g+=26),n.font=`600 22px ${Zt}`;for(const v of h){if(g>Ko-40)break;const p=Zy(n,v,Rr-92);g+=38,n.strokeStyle=V.green,n.lineWidth=3,n.strokeRect(30,g-19,22,22),n.fillStyle="#111111",p.forEach((m,x)=>n.fillText(m,66,g+x*27)),g+=(p.length-1)*27}s.needsUpdate=!0}function u(f){if(i.cancel(o),!r.visible)return;if(!f||e()){r.visible=!1;return}const d=a;i.to({},{},Li.awayMs,{owner:o,ease:Se.inQ,onUpdate:h=>l(Math.max(.01,d*(1-h))),onDone:()=>r.visible=!1})}return{sprite:r,show(f){i.cancel(o),c(f),r.visible=!0,e()?l(Li.to):(l(Li.from),i.to({},{},Li.ms,{owner:o,ease:Se.back(2),onUpdate:d=>l(Li.from+(Li.to-Li.from)*d)})),i.after(Yy,()=>u(!0),o)},hide:u,follow(f){r.position.set(f.x,f.y+Yf.up,f.z)}}}function Zy(i,e,t){const n=[];let s="";for(const r of e.split(/\s+/))s!==""&&i.measureText(`${s} ${r}`).width>t?(n.push(s),s=r):s=s===""?r:`${s} ${r}`;return s!==""&&n.push(s),n.length>2?[n[0],ao(i,n.slice(1).join(" "),t)]:n}const Zo={every:{from:4e3,to:6e3},first:700,gap:430,rise:1500},Jo=[.34,.46,.58],Qo={up:1.05,aside:-.2,sway:.05},Jy=[[-.06,.1],[-.3,.46]],jn=96,Qy=new Xe(V.green).multiplyScalar(1.5);function jy(i,e){const[t,n]=wt(jn,jn);n.clearRect(0,0,jn,jn),n.font=`900 ${jn*.9}px ${Zt}`,n.textAlign="center",n.textBaseline="middle",n.lineJoin="round",n.lineWidth=jn*.1,n.strokeStyle=V.n0d,n.strokeText("z",jn/2,jn*.46),n.fillStyle=V.white,n.fillText("z",jn/2,jn*.46);const s=At(t),r=new ge;r.name="zs";const o=Jo.map((v,p)=>{const m=new Hi(new ri({map:s,color:Qy,transparent:!0,depthTest:!1,depthWrite:!1}));return m.name=`z-${p}`,m.renderOrder=9,m.visible=!1,r.add(m),m}),a={};let l=!1,c=0,u=!0,f=!1;function d(){for(const v of o)v.visible=!1;f=!1}function h(v,p,m){const x=o[v],M=Jo[v]*Dt(.55,1,Math.min(1,m*2.5));x.visible=!0,x.scale.set(M,M,1),x.position.set(p.x+Qo.aside*m+Qo.sway*Math.sin(m*Math.PI*2+v),p.y+Qo.up*m,p.z-Qo.aside*m),x.material.opacity=Math.min(1,m*6,(1-m)*2.2)}function g(v){const p=Math.random()<.5?2:3;for(let m=0;m<p;m+=1)c+=1,i.to({},{},Zo.rise,{owner:a,delay:m*Zo.gap,onUpdate:(x,M)=>h(m,v,M),onDone:()=>{o[m].visible=!1,c-=1}})}return{group:r,breathe(v){if(e()){i.cancel(a),l=!1,c=0,u=!0,o[2].visible=!1,Jy.forEach(([_,w],b)=>{const S=o[b];S.visible=!0,S.scale.set(Jo[b+1],Jo[b+1],1),S.position.set(v.x+_,v.y+w,v.z-_),S.material.opacity=1}),f=!0;return}if(f&&d(),l||c>0)return;l=!0;const{from:p,to:m}=Zo.every,x=u?Zo.first:p+Math.random()*(m-p);u=!1;const M=v.clone();i.after(x,()=>{l=!1,g(M)},a)},hush(){i.cancel(a),l=!1,c=0,u=!0,d()}}}function ew(i){return i==="notes"||i==="codelab"?"reach2":i in Yr?"reach":null}const $f=14,Zl={down:.39,ahead:.4},tw=.9,nw=new D(Gt.w/2,Gt.y+mt.cy,mt.z),Kf={x:Rt.target[0]+Rt.dist*Math.cos(Rt.el)*Math.sin(Rt.az),z:Rt.target[2]+Rt.dist*Math.cos(Rt.el)*Math.cos(Rt.az)},iw=1600,sw=.05,rw=.12,ow=400,Zf=96;function aw(i){const e=(i??"").split(`
`).map(n=>n.trim()).filter(n=>n!==""&&!/^\[Command (succeeded|failed)/.test(n)),t=n=>n.length>Zf?`${n.slice(0,Zf-1).trimEnd()}…`:n;return{lines:e.slice(0,3).map(t),bad:/permission denied|forbidden|not found|no such file|failed|error/i.test(e[0]??"")}}function lw(i){const{tweens:e,calm:t,root:n,fx:s,desk:r,cabinets:o}=i,a=()=>performance.now(),l=new xy(e,t),c=Ky(e,t),u=jy(e,t);n.add(l.root,c.sprite,u.group);let f=ql,d=!1,h=!1,g=null,v=null,p="awake",m=!1,x=[];const M={},_={},w={},b={},S=()=>n.worldToLocal(l.headTop(new D));function y(Y,se){return Y.updateWorldMatrix(!0,!1),n.worldToLocal(Y.localToWorld(se.clone()))}function L(Y){if(Y==="home")return null;if(Y==="door")return nw;if(Y==="desk")return y(r.group,i0);if(Y==="notes")return y(o.notes,uo);if(Y==="records")return y(o.records,uo);const se=Ta(Y,[...i.room().tools]);return new D(se.x,Mc+tw,se.z)}function T(){return!d&&f.arrivedAt!==null?f.current:null}function I(){return f.current!==null&&f.arrivedAt===null}function k(Y){return f.current===Y&&f.arrivedAt===null||f.waiting===Y}function P(Y,se,C=O){const[F,...$]=Y;if($.length===0){l.walkTo(F.x,F.z,se,()=>C());return}const Ae=Math.atan2($[0].x-F.x,$[0].z-F.z);l.walkTo(F.x,F.z,Ae,()=>P($,se,C))}function A(Y=a()){if(d)return;const se=Ty(f,Y);if(f=se.q,se.go!==null&&Wr(se.go)){const C=i.room(),F=Hy(se.go,C);h=F!==null,F===null?O():P(qf(l.root.position,F,C),F.face);return}if(f.waiting!==null&&f.arrivedAt!==null){const C=f.arrivedAt+uu;e.cancel(M),e.after(Math.max(0,C-a()),()=>A(Math.max(a(),C)),M)}}function O(){f=wy(f,a()),j(),A()}function z(Y){d=!0,f=by(f),e.cancel(M),Y(()=>{e.after(uu,()=>{d=!1,f=Ey(f,g),A()},M)})}function H(Y){l.look=L(Y),l.pose=h?ew(Y):null}function ne(Y,se,C){Y==="desk"&&se!==null&&(r.screen.run(se),C&&!t()&&(l.pose="type",e.cancel(_),e.after(s0,()=>{l.pose==="type"&&(l.pose=null)},_))),Y==="notes"&&o.inside()&&(e.cancel(w),o.drawer(!0,!0))}function q(){if(v===null)return;const{spot:Y,line:se}=v;v=null,ne(Y,se,!1)}function j(){const Y=T();if(!(Y===null||!Wr(Y))&&(Y===g&&H(Y),v!==null&&v.spot===Y)){const{line:se}=v;v=null,ne(Y,se,!0)}}function ie(){for(const Y of[M,_,w,b])e.cancel(Y);l.stop(),c.hide(!1),u.hush(),x=[]}function _e(){if(!l.root.visible||!l.lying()){u.hush();return}const Y=S();Y.y-=rw,u.breathe(Y)}function Re(){p="awake",m&&l.setMood("thinking"),m=!1;const Y=x;x=[];for(const se of Y)se()}const J={robot:l,walk(Y){if(p==="waking"){x.push(()=>J.walk(Y));return}Y==="home"&&(q(),g=null),p!=="asleep"&&(f=n0(f,Y),A())},use(Y,se){if(p==="waking"){x.push(()=>J.use(Y,se));return}if(q(),c.hide(!0),g=Y,p==="asleep"){ne(Y,se,!1);return}if(T()===Y){H(Y),ne(Y,se,!0);return}l.pose!==null&&(l.pose=null),k(Y)?v={spot:Y,line:se}:ne(Y,se,!1)},done(Y,se){if(p==="waking"){x.push(()=>J.done(Y,se));return}if(v!==null&&v.spot===Y&&q(),Y===g&&(g=null,l.look=null,l.pose!==null&&l.pose!=="type"&&(l.pose=null)),Y==="desk"){const{lines:C,bad:F}=aw(se);r.screen.out(C,F),e.cancel(_),l.pose==="type"&&(l.pose=null)}Y==="notes"&&(e.cancel(w),e.after(iw,()=>o.drawer(!1,!0),w))},mood(Y,se="set",C=!1){if(!(se==="slept"&&p!=="asleep")){if(p==="waking"){x.push(()=>J.mood(Y,se));return}if(p==="asleep"){if(Y==="thinking"&&se==="again")return;if(m=Y==="thinking",e.cancel(b),C&&Y!=="thinking"&&Y!=="stopped"){e.after(xc+ow,()=>l.stir(!1),b);return}l.stir(m);return}l.setMood(Y),Y==="stopped"&&!d&&!I()&&f.waiting===null&&z(F=>l.stepBack(F))}},brainIn(Y){if(l.root.visible=!0,p!=="awake"||(l.brainIn(),t()))return;const se=l.root.rotation.y,C=S();C.x+=Math.sin(se)*Zl.ahead,C.y-=Zl.down,C.z+=Math.cos(se)*Zl.ahead,Y.forEach((F,$)=>{const Ae=Math.floor($f*($+1)/Y.length)-Math.floor($f*$/Y.length);s.sparkle(C,Ae,ZS(F))})},todo(Y){if(c.follow(l.root.position),c.show(Y),t()||d||I()||p!=="awake")return;const{x:se,z:C}=l.root.position;l.turnTo(Math.atan2(Kf.x-se,Kf.z-C)-.25,400)},show(Y){l.root.visible=Y},sleep(Y){if(p==="asleep")return;for(const $ of[M,_])e.cancel($);q(),f=ql,d=!1,h=!1,x=[],m=!1,e.cancel(b),p="asleep",l.pose=null,l.look=null;const{x:se,z:C}=l.root.position,F=Math.hypot(se-en.x,C-en.z)>sw;if(Y||t())l.placeAt(en.x,en.z,en.yaw),l.lieDown(!0);else if(F){l.stopMoving();const $={x:en.x,z:en.z};P(qf(l.root.position,$,i.room()),en.yaw,()=>l.lieDown())}else l.lieDown(),l.turnTo(en.yaw,320);_e()},wake(Y){p==="awake"||p==="waking"&&!Y||(u.hush(),e.cancel(b),l.stopMoving(),p="waking",l.getUp(Re,Y))},slumber:()=>p,overHead:S,reset(Y,se=!1){ie(),f=ql,d=!1,h=!1,g=null,v=null,m=!1,p=se?"asleep":"awake",o.drawer(!1,!1),l.root.visible=Y,l.setMood("idle"),l.placeAt(en.x,en.z,en.yaw),se&&l.lieDown(!0),_e()},update(Y,se){const C=l.root.visible&&l.update(Y,se);return c.sprite.visible&&c.follow(l.root.position),_e(),C},settle:()=>l.settle(),stop:ie};return J}const Jf='"Helvetica Neue", Helvetica, Arial, sans-serif';function cw(i){const e=new Yn(Un(19.5,12.2,.6),{depth:.02,bevelEnabled:!0,bevelThickness:.008,bevelSize:.03,bevelSegments:3,curveSegments:12});e.rotateX(-Math.PI/2);const t=new pe(e,yt({color:V.n1a,roughness:.9,envMap:i,envMapIntensity:.25}));return t.position.set(1.1,.008,1),t.receiveShadow=!0,t}function uw(){const i=new ge,{w:e,h:t,d:n}=E0;i.add(N(be(e-.32,.1,n-.32,.03,G.toe),0,.05,0)),i.add(N(be(e,t-.1,n,.07,G.ped,6),0,.1+(t-.1)/2,0)),i.add(N(yi(e+1.4,n+1.4,.7),0,.004,0));const[s,r]=wt(512,128),o=At(s),a=u=>{r.fillStyle="#e6e6e6",r.fillRect(0,0,512,128),r.fillStyle="#111111",r.font=`700 40px ${Jf}`,r.fillText(u===null?"YOUR AGENT":"OPENSHELL SANDBOX",30,58),r.fillStyle="#444444",r.font=`500 26px ${Jf}`,r.fillText(u===null?"A deep agent, with no OpenShell":`${u}  ·  one agent, one room`,30,100),o.needsUpdate=!0};a(null);const l=be(1.3,.32,.03,.012,ct({color:V.ncc,metalness:.7,roughness:.3}));i.add(N(l,-2.3,.52,n/2+.012));const c=new pe(new Ct(1.24,.28),yt({map:o,roughness:.35,metalness:.4}));return c.userData.noShadow=!0,i.add(N(c,-2.3,.52,n/2+.0285)),{group:i,plaque:{draw:a}}}function hw(){const i=new ge,[e,t]=wt(512,512);t.fillStyle="#aaaaaa",t.fillRect(0,0,512,512);for(let u=0;u<9;u++){const f=u*64;t.fillStyle=u%2?"rgba(0,0,0,0)":"rgba(0,0,0,.05)",t.fillRect(0,f,512,64),t.fillStyle="#888888",t.fillRect(0,f,512,2);const d=u*173%512;t.fillRect(d,f,2,64),t.fillRect((d+256)%512,f,2,64)}const n=At(e);n.wrapS=tr,n.wrapT=tr,n.repeat.set(1.9,1.3);const s=be(Gt.w-.14,.05,Gt.d-.14,.02,yt({map:n,roughness:.62}));i.add(N(s,0,Mc-.025,0));const[r,o]=wt(512,512);o.fillStyle=V.g700,o.fillRect(0,0,512,512);const a=(u,f,d)=>{o.strokeStyle=d,o.lineWidth=f,o.beginPath(),o.arc(256,256,u,0,Math.PI*2),o.stroke()};a(236,26,V.g600),a(200,6,V.green),a(120,4,V.g600),a(60,4,V.g600);const l=ct({map:At(r),roughness:.95,sheen:1,sheenColor:new Xe(V.g400),sheenRoughness:.5}),c=We(1.05,1.05,.025,l,64);return c.scale.z=.8,i.add(N(c,en.x,Mc+.0125,en.z)),i}const fw=new di(new D(0,1,0),-.985),Cr=new D;function dw(i){return i.intersectPlane(fw,Cr)===null||Math.abs(Cr.x)>gh.x||Math.abs(Cr.z)>gh.z?null:{x:Cr.x,z:Cr.z}}const pw=520,mw=720;function ho({body:i,shadow:e}){i.position.y=0,i.scale.set(1,1,1),e.material.opacity=e.userData.baseOp}function Ba(i,e,t,n,s){const{body:r,shadow:o}=n,a=o.material,l=s.unit??1;r.position.y=s.from*l,r.scale.set(1,1,1),a.opacity=0,i.to({},{},pw,{owner:t,ease:Se.inQ,onUpdate:c=>{r.position.y=s.from*(1-c)*l;const u=.06*c;r.scale.set(1-u*.5,1+u,1-u*.5),a.opacity=o.userData.baseOp*c},onDone:()=>{e.puff(s.at,s.puff,12),s.touched?.(),i.to({},{},mw,{owner:t,onUpdate:(c,u)=>{const f=.16*Math.exp(-5.5*u)*Math.cos(3.4*Math.PI*u);r.scale.set(1+f*.6,1-f,1+f*.6);const d=u>.1&&u<.42?.09*Math.sin(Math.PI*(u-.1)/.32):0;r.position.y=d*l},onDone:()=>{ho(n),s.settled?.()}})}})}const gw=new D(0,2,0),Qf={from:2.8,puff:1};function _w(i,e,t){const n=N(new ge,xo.x,xo.y,xo.z);n.rotation.y=xo.yaw;const s=new ge;s.name="gateway-body",n.add(s);const r=ct({color:V.n24,roughness:.5,metalness:.2,clearcoat:.35,clearcoatRoughness:.55});s.add(N(be(.78,1.5,1,.07,r,5),0,.78,0)),s.add(N(be(.64,1.3,.04,.02,G.dark),0,.8,.5));const o=[];for(let p=0;p<9;p++){const m=xn(.46,.034,.02,.009);m.translate(0,.34+p*.075,.52),o.push(m)}s.add(new pe(Wn(o),G.black));const a=Jt(V.green,12),l=be(.14,.036,.02,.01,a);l.userData.noShadow=!0,s.add(N(l,-.12,1.32,.525)),s.add(N(be(.06,.036,.02,.01,Jt(V.green,4)),.04,1.32,.525)),s.add(N(new pe(new Qt(.045,.01,8,24),G.chrome),.17,1.32,.525));const c=[];for(const[p,m]of[[-.3,-.4],[.3,-.4],[-.3,.4],[.3,.4]]){const x=new oi(.045,.045,.03,12);x.translate(p,.015,m),c.push(x)}s.add(new pe(Wn(c),G.rubber));const u=or(512,128,(p,m,x)=>{p.fillStyle="#ffffff",p.beginPath(),p.roundRect(0,0,m,x,18),p.fill(),p.fillStyle=V.green,p.fillRect(0,x-16,m,16),p.fillStyle="#111111",p.font=`800 78px ${Zt}`,p.textAlign="center",p.fillText("GATEWAY",m/2,82)}),f=N(new ge,0,1.53,0);f.rotation.y=1.1,s.add(f);for(const p of[-.3,.3])f.add(N(We(.015,.015,.16,G.graphite,8),p,.08,0));f.add(N(be(1.1,.29,.03,.012,G.white),0,.3,0)),f.add(N(co(1.08,.27,u),0,.3,.0155));const d=yi(1.5,1.7,.6);n.add(d);let h=!1;const g={};function v(p){i.cancel(g),h=p,n.visible=p,ho({body:s,shadow:d})}return v(!1),{group:n,own:[r,a],placed:()=>h,set:v,stop(){i.cancel(g)},drop(){v(!0),!t()&&Ba(i,e,g,{body:s,shadow:d},{from:Qf.from,at:n.position,puff:Qf.puff})}}}function r0(i,e){const t=new Hi(new ri({map:gs(),color:i,transparent:!0,opacity:0,blending:Xn,depthWrite:!1}));return t.scale.setScalar(e),t.renderOrder=9,t.visible=!1,t}function vw(i,e){const t=new Map,n=s=>{if(s.transparent)return s;let r=e.includes(s)?s:t.get(s);return r===void 0&&(r=s.clone(),t.set(s,r)),r.transparent=!0,r.depthWrite=!0,r.forceSinglePass=!0,r};for(const s of i)s.traverse(r=>{const o=r;o.isMesh&&(o.material=Array.isArray(o.material)?o.material.map(n):n(o.material))});return[...t.values()]}const fu="#bba982",xw="#85764f",Kt=1.02,du=Kt*50.5/150,Ju=.017,jo=.012,zs=Kt-Ju*2,Ii=du-Ju*2,Mw=new D(0,.85,0),o0=new D(0,.7,0),Sw=o0,yw=5.5,ww=.6;function bw(){const i=N(new ge,pi.x,pi.y,pi.z);i.rotation.y=pi.yaw;const e=new ge;e.name="spark-body";const t=jo+du/2,n=ct({color:fu,metalness:.8,roughness:.5}),s=ct({color:xw,metalness:.75,roughness:.6}),r=Un(Kt,du,.016);r.holes.push(Un(zs,Ii,.004,0,0,ps));const o=new Yn(r,{depth:Kt-.008,bevelEnabled:!0,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:6});o.translate(0,0,-1.012/2),e.add(N(new pe(o,n),0,t,0)),e.add(N(new pe(new Vi(zs-.004,Ii-.004,Kt-.04),G.black),0,t,0)),e.add(N(be(Kt*.92,jo,Kt*.92,.004,G.rubber),0,jo/2,0));const a=[],l=b=>{const S=Ew(1024,Math.round(1024*Ii/zs),b),y=yt({map:S.map,bumpMap:S.bump,bumpScale:1.2,roughness:.6,metalness:.5,emissive:V.green,emissiveMap:S.pores,emissiveIntensity:0});return a.push(y),y};e.add(N(new pe(new Ct(zs,Ii),l(7)),0,t,Kt/2-.007));const c=new pe(new Ct(zs,Ii),l(23));c.rotation.y=Math.PI,e.add(N(c,0,t,-Kt/2+.007));const u=Kt*.17,f=Ii*.84,d=u*.36,h=f*.84,g=Kt*.043;for(const b of[-1,1]){const S=b*(Kt/2-g-u/2),y=b*(u/2-u*.1-d/2),L=Un(u,f,u*.13);L.holes.push(Un(d,h,d/2-6e-4,y,0,ps));const T=new Yn(L,{depth:.01,bevelEnabled:!0,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:12});e.add(N(new pe(T,n),S,t,Kt/2-.011));const I=new pe(new Wu(Un(d,h,d/2-6e-4),12),s);if(e.add(N(I,S+y,t,Kt/2-.004)),b<0){const k=u*.44,P=new pe(new Ct(k,k*3),yt({map:Tw(),transparent:!0,roughness:.4,metalness:.3}));P.userData.noShadow=!0,e.add(N(P,S-y*.95,t-f*.02,Kt/2+.0026))}}const v=zs*.9,p=Ii*.34,m=jo+Ju+p/2+Ii*.06;e.add(N(be(v,p,.012,.006,n),0,m,-Kt/2+.003));const x=new pe(new Ct(v*.96,p*.9),yt({map:Aw(),transparent:!0,roughness:.6}));x.rotation.y=Math.PI,x.userData.noShadow=!0,e.add(N(x,0,m,-Kt/2-.0035));const M=(.5-406/512)*v*.96;e.add(N(be(.07,.05,.06,.012,G.chrome),M,m,-Kt/2-.03));const _=yi(1.6,1.5,.6),w=r0(new Xe(V.green).multiplyScalar(1.5),2.2);return w.position.copy(Sw),i.add(e,_,w),{group:i,body:e,shadow:_,own:[n,s,...a],glow(b){for(const S of a)S.emissiveIntensity=yw*b;w.material.opacity=ww*b,w.visible=b>.01}}}function Ew(i,e,t){let n=t;const s=()=>(n=n*16807%2147483647)/2147483647,[r,o]=wt(i,e),[a,l]=wt(i,e);o.fillStyle="#14110d",o.fillRect(0,0,i,e),l.fillStyle="#000000",l.fillRect(0,0,i,e);const c=Math.round(i*e/40);for(let g=0;g<c;g++){const v=s()*i,p=s()*e,m=2.8+s()*4.6,x=.78+s()*.44,M=.8+s()*.8;o.save(),o.translate(v,p),o.scale(x,1),o.fillStyle="#0c0a08",o.beginPath(),o.arc(0,0,m,0,7),o.fill(),o.lineWidth=M,o.strokeStyle="rgba(214,198,156,0.95)",o.beginPath(),o.arc(0,0,m,Math.PI*1.02,Math.PI*1.98),o.stroke(),o.strokeStyle="rgba(112,98,70,0.95)",o.beginPath(),o.arc(0,0,m,-.02*Math.PI,1.02*Math.PI),o.stroke(),o.restore(),l.save(),l.translate(v,p),l.scale(x,1),l.fillStyle="#ffffff",l.beginPath(),l.arc(0,0,m*.62,0,7),l.fill(),l.lineWidth=M+1.4,l.strokeStyle="#000000",l.beginPath(),l.arc(0,0,m,0,7),l.stroke(),l.restore()}const[u,f]=wt(i,e),d=o.getImageData(0,0,i,e),h=f.createImageData(i,e);for(let g=0;g<d.data.length;g+=4){const v=(d.data[g]*.3+d.data[g+1]*.59+d.data[g+2]*.11)/255,p=Math.round(bn(v*1.6,0,1)*255);h.data[g]=p,h.data[g+1]=p,h.data[g+2]=p,h.data[g+3]=255}return f.putImageData(h,0,0),{map:At(r),bump:At(u,!1),pores:At(a,!1)}}function Tw(){const[i,e]=wt(128,384);return e.clearRect(0,0,128,384),e.fillStyle=V.green,e.beginPath(),e.roundRect(30,18,68,52,5),e.fill(),e.strokeStyle=fu,e.lineWidth=6,e.beginPath(),e.ellipse(66,44,24,13,0,Math.PI*.92,Math.PI*2.18),e.stroke(),e.fillStyle=fu,e.beginPath(),e.arc(68,44,6,0,7),e.fill(),e.save(),e.translate(64,92),e.rotate(Math.PI/2),e.fillStyle="#5f5848",e.font='800 58px "NVIDIA Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',e.textBaseline="middle",e.fillText("NVIDIA",0,2),e.restore(),At(i)}function Aw(){const[i,e]=wt(512,96);e.clearRect(0,0,512,96);const t="#0d0d0d";e.fillStyle="#5f5848",e.beginPath(),e.roundRect(16,34,12,30,6),e.fill(),e.fillStyle=t;for(let n=0;n<4;n++)e.beginPath(),e.roundRect(46+n*26,28,12,40,6),e.fill();return e.beginPath(),e.moveTo(166,34),e.lineTo(226,34),e.lineTo(226,54),e.lineTo(218,62),e.lineTo(174,62),e.lineTo(166,54),e.closePath(),e.fill(),e.beginPath(),e.roundRect(246,24,46,46,4),e.fill(),e.fillStyle="#242424",e.fillRect(256,60,26,10),e.fillStyle=t,e.beginPath(),e.roundRect(316,22,180,52,4),e.fill(),e.fillStyle="#363636",e.fillRect(404,22,4,52),At(i)}const a0=new D(0,.5,0),Pr=.11,ea={spark:-.6,cloud:.6,kick:3,pull:90,damp:11},jf={spark:-.785,rate:12},Gs={in:2.2,way:1.2,picked:3.6,blade:2.2,lamp:3,swell:.8},Rw=.7,Jl=.001;function Cw(i){const e=N(new ge,Tn.x,Tn.y,Tn.z);e.rotation.y=Tn.yaw,e.scale.setScalar(Tn.s);const t=new ge;t.name="switchyard-body";const n={in:Jt(V.green,0),spark:Jt(V.green,0),cloud:Jt(V.green,0),blade:Jt(V.green,0),lamp:Jt(V.green,0)};t.add(N(be(.9,.09,.5,.035,G.soft,5),0,.045,0)),t.add(N(be(.84,.022,.44,.01,G.dark),0,.1,0));const s=(T,I,k,P,A)=>{const[O,z]=[k-T,P-I],H=Math.hypot(O,z),ne=N(new ge,(T+k)/2,Pr,(I+P)/2);ne.rotation.y=Math.atan2(-z,O);const q=[],j=Math.max(2,Math.round(H/.07));for(let _e=0;_e<j;_e++){const Re=xn(.026,.012,.13,.004);Re.translate(-H/2+(_e+.5)*H/j,.006,0),q.push(Re)}ne.add(new pe(Wn(q),G.graphite));for(const _e of[-1,1])ne.add(N(be(H,.018,.014,.005,G.chrome),0,.021,_e*.042));const ie=be(Math.max(.02,H-.02),.01,.044,.005,A);ie.userData.noShadow=!0,ne.add(N(ie,0,.017,0)),t.add(ne)};s(-.42,0,-.1,0,n.in),s(.07,0,.36,0,n.cloud),s(0,.1,.1,.235,n.spark);const r=N(new ge,-.1,Pr+.026,0);t.add(r),r.add(N(We(.03,.03,.012,G.chrome,20),0,-.004,0));const o=be(.17,.016,.036,.007,n.blade);o.userData.noShadow=!0,r.add(N(o,.085,.004,0)),t.add(N(We(.018,.022,.28,G.graphite,12),.395,Pr+.14,0));const a=new pe(new Qt(.042,.012,8,24),n.cloud);a.rotation.x=Math.PI/2,a.userData.noShadow=!0,t.add(N(a,.395,Pr+.29,0)),t.add(N(Nt(.026,G.chrome,14,10),.395,Pr+.29,0));const l=We(.045,.045,.06,G.chrome,18);l.rotation.z=Math.PI/2,t.add(N(l,-.47,.075,0));const c=We(.034,.034,.05,G.chrome,16);c.rotation.x=Math.PI/2,t.add(N(c,.1,.07,.26)),t.add(N(We(.016,.02,.28,G.white,12),-.27,.09+.14,.17));const u=N(new ge,-.27,.38,.19);u.name="switchyard-arm",t.add(u);const f=We(.03,.03,.03,G.chrome,16);f.rotation.x=Math.PI/2,u.add(f);const d=new Pn(.021,.19,4,10);d.rotateZ(Math.PI/2),d.translate(.125,0,0),u.add(new pe(d,G.white));const h=Nt(.05,n.lamp,16,12);h.userData.noShadow=!0,u.add(N(h,.25,0,0));const g=or(640,112,(T,I,k)=>{T.fillStyle="#ffffff",T.beginPath(),T.roundRect(0,0,I,k,16),T.fill(),T.fillStyle=V.green,T.fillRect(0,k-14,I,14)}),v=N(new ge,-.06,.09,-.21);t.add(v);for(const T of[-.3,.3])v.add(N(We(.012,.012,.22,G.graphite,8),T,.11,0));v.add(N(be(.82,.15,.022,.01,G.white),0,.28,0)),v.add(N(co(.8,.14,g),0,.28,.0115));const p=N(yi(1.3,.85,.5),0,.006,0);e.add(t,p);let m=!1,x={spark:!1,cloud:!1},M=null;const _={arm:0,speed:0,blade:0,swell:0};function w(){return m?M!==null&&x[M]?M:x.spark?"spark":x.cloud?"cloud":null:null}const b=()=>{const T=w();return T===null?0:ea[T]},S=()=>w()==="spark"?jf.spark:0;function y(){const T=Gs.swell*_.swell,I=k=>!m||!x[k]?0:M===k?Gs.picked+T:Gs.way;n.in.emissiveIntensity=m?Gs.in:0,n.spark.emissiveIntensity=I("spark"),n.cloud.emissiveIntensity=I("cloud"),n.blade.emissiveIntensity=m?Gs.blade:0,n.lamp.emissiveIntensity=m?Gs.lamp+T:0,u.rotation.z=_.arm,r.rotation.y=_.blade}function L(){_.arm=b(),_.speed=0,_.blade=S(),_.swell=0,y()}return{group:e,body:t,shadow:p,set(T,I){m=T,x={...I},M=null,e.visible=T,L()},homes(T){x={...T},i()?L():y()},choose(T){if(!m)return;const I=T===M;if(M=T,i()){L();return}_.swell=1,I||(_.speed+=T==="spark"?-3:ea.kick),y()},swell(T){!m||i()||(_.swell=Math.max(_.swell,T),y())},update(T){if(!m)return!1;const I=T/1e3,[k,P]=[b(),S()];_.swell=Math.max(0,_.swell-I*Rw),_.speed+=((k-_.arm)*ea.pull-_.speed*ea.damp)*I,_.arm+=_.speed*I,_.blade=Dt(_.blade,P,1-Math.exp(-I*jf.rate));const A=Math.abs(k-_.arm)>Jl||Math.abs(_.speed)>Jl,O=Math.abs(P-_.blade)>Jl;return A||(_.arm=k,_.speed=0),O||(_.blade=P),y(),A||O||_.swell>0},settle:L}}const Hs=["spark","cloud"],ed={spark:.9,cloud:1},Pw={spark:.55,cloud:.45},Lw={spark:.3,cloud:.45},td=3e4,nd={depth:.15,rate:7},ta={from:1.7,puff:.9,glow:1,sparks:8},Ql={from:1.5,puff:.75,sparks:8},es={from:1.1,ms:1e3,small:.6,glow:.8,sparks:12};function Iw(i,e,t){const n=bw(),s=ry(),r=Cw(t);let o={spark:!1,cloud:!1},a=!1;const l={spark:{on:!1,since:0,k:0,hold:0},cloud:{on:!1,since:0,k:0,hold:0}},c={spark:{},cloud:{},switchyard:{}},u={spark:{},cloud:{}};function f(v){const{on:p,k:m,hold:x}=l.spark,M=Math.min(1,Math.max(0,(m-x)/(ed.spark-x))),_=t()?0:p?1:M,w=nd.depth*_*(1-Math.sin(v/1e3*nd.rate));n.glow(m*(1-w)),s.glow(l.cloud.k)}function d(){for(const v of Object.values(c))i.cancel(v);ho(n),ho(r),s.body.position.y=0,s.body.scale.set(1,1,1)}function h(){for(const v of Hs)i.cancel(u[v]),l[v].on=!1}const g=(v,p)=>new D(v.x,v.y+p,v.z);return{spark:n,cloud:s,switchyard:r,standing:()=>({...o,switchyard:a}),set(v,p,m){d();const x=p!==a;if(o={...v},a=p,n.group.visible=v.spark,s.group.visible=v.cloud,m){h();for(const M of Hs)l[M].k=0}if(m||x){for(const M of Hs)l[M].hold=0;r.set(p,v)}f(0)},appear(v){if(v==="switchyard"){if(a||(a=!0,r.set(!0,o),t()))return;Ba(i,e,c.switchyard,r,{from:Ql.from,unit:1/Tn.s,at:r.group.position,puff:Ql.puff,touched:()=>{r.swell(1),e.sparkle(g(Tn,a0.y*Tn.s),Ql.sparks)}});return}if(o[v])return;if(o={...o,[v]:!0},r.homes(o),v==="spark"){if(n.group.visible=!0,t())return;Ba(i,e,c.spark,n,{from:ta.from,at:n.group.position,puff:ta.puff,touched:()=>{l.spark.k=Math.max(l.spark.k,ta.glow),e.sparkle(n.group.position.clone().add(o0),ta.sparks)}});return}if(s.group.visible=!0,t())return;const{body:p}=s,m=es.from/Gn.s,x=Se.back(2);p.position.y=m,p.scale.setScalar(es.small),i.to({},{},es.ms,{owner:c.cloud,ease:Se.outC,onUpdate:M=>{p.position.y=m*(1-M),p.scale.setScalar(es.small+(1-es.small)*x(M))},onDone:()=>{p.position.y=0,p.scale.set(1,1,1),l.cloud.k=Math.max(l.cloud.k,es.glow),e.sparkle(g(Gn,0),es.sparks)}})},think(v,p,m){i.cancel(u[v]),l[v].on=p,p&&(l[v].since=m,l[v].k=Math.max(l[v].k,ed[v]),i.after(td,()=>{},u[v])),f(m)},pick(v,p){if(a){r.choose(v);for(const m of Hs)l[m].hold=m===v?Lw[m]:0;l[v].k=1,f(p)}},update(v,p){let m=!1;for(const x of Hs){const M=l[x];M.on&&v-M.since>=td&&(M.on=!1),!(M.on||M.k<=M.hold)&&(M.k=Math.max(M.hold,M.k-p/1e3*Pw[x]),m=!0)}return f(v),r.update(p)&&(m=!0),m||l.spark.on&&!t()},settle(v){r.settle();for(const p of Hs)l[p].on||(l[p].k=l[p].hold);f(v)},stop(){d(),h()}}}const Dw=1024,id={w:960,h:540},jl=new Map;function Za(i){const e=jl.get(i);if(e!==void 0)return e;const t=Nw(i).finally(()=>jl.delete(i));return jl.set(i,t),t}async function Nw(i){let e;try{const n=await fetch(i);if(!n.ok)return null;e=await n.blob()}catch{return null}const t=URL.createObjectURL(e);try{const n=new Image;n.src=t,await n.decode();const s=n.naturalWidth||id.w,r=n.naturalHeight||id.h,o=Math.min(1,Dw/Math.max(s,r)),a=document.createElement("canvas");a.width=Math.max(1,Math.round(s*o)),a.height=Math.max(1,Math.round(r*o));const l=a.getContext("2d");return l===null?null:(l.drawImage(n,0,0,a.width,a.height),l.getImageData(0,0,1,1),a)}catch{return null}finally{URL.revokeObjectURL(t)}}const Xr=1750,pu=[{title:"Sandbox",line:"Nothing gets in or out yet."},{title:"Supervisor",line:"Checks every connection at the door."},{title:"Audit log",line:"Records every connection, allowed or refused."},{title:"Gateway",line:"Keeps the sandboxes, their policies and keys."}],mu=3,na=i=>({piece:"sandbox",index:i,total:pu.length,...pu[i]}),Uw=Xr*pu.length+200,ia={every:1500,ms:1450,peak:.5},_i={lanes:650,plates:1500,gap:380},gu={first:380,gap:450},l0={flick:1300},c0=[["govinfo","Law search"],["web_search","Web search"]],Ow=i=>c0.flatMap(([e])=>i.includes(e)?[e]:[]);function sd(i,e=[],t=!1){const n=c0.flatMap(([c,u])=>e.includes(c)?[u]:[]),s=i==="inference"?["Model API key"]:n.map(c=>`${c} API key`),r={piece:i,index:0,total:1,keys:s};if(t){const[c,u]=s.length>1?["Keys added","The real keys stay outside the glass. The agent holds only placeholders."]:["Key added","The real key stays outside the glass. The agent holds only a placeholder."];return{...r,title:c,line:u,done:t}}const o=n.map(c=>`${c}'s`),a=o.length>1?"keys go":"key goes",l=i==="inference"?"Your model's key goes in, outside the glass.":`${o.join(" and ")} ${a} in, outside the glass.`;return{...r,title:"Provider safe",line:l}}const u0=1500,h0=i=>.5+.5*Math.sin(i/1e3*6.2);function Fw(i){const e=new Set,t={},n=s=>{const r=s??t;return e.add(r),r};return{to:(s,r,o,a={})=>i.to(s,r,o,{...a,owner:n(a.owner)}),after:(s,r,o)=>i.after(s,r,n(o)),cancel:s=>i.cancel(s),release(s){i.cancel(s),e.delete(s)},stopAll(){for(const s of e)i.cancel(s);e.clear()}}}const kw=520,Bw=720;function Ja(i,e,t){i.anim.cancel(e),e.body.position.set(0,0,0),e.body.scale.set(1,1,1),e.body.visible=t,e.blob!==null&&(e.blob.visible=t,e.blob.material.opacity=e.blob.userData.baseOp)}function Qu(i,e,t){const{body:n}=e;Ja(i,e,!0);const s=e.blob===null?null:e.blob.material,r=s?.opacity??0;n.position.y=e.dropH,s!==null&&(s.opacity=0),i.anim.to({},{},kw,{owner:e,ease:Se.inQ,onUpdate:o=>{n.position.y=e.dropH*(1-o);const a=.06*o*e.squash;n.scale.set(1-a*.5,1+a,1-a*.5),s!==null&&(s.opacity=r*o)},onDone:()=>{i.fx.puff(e.root.position,e.dust.radius,e.dust.n),i.anim.to({},{},Bw,{owner:e,onUpdate:(o,a)=>{const l=e.squash*.16*Math.exp(-5.5*a)*Math.cos(3.4*Math.PI*a);n.scale.set(1+l*.6,1-l,1+l*.6),n.position.y=a>.1&&a<.42?.09*e.squash*Math.sin(Math.PI*(a-.1)/.32):0},onDone:()=>{n.scale.set(1,1,1),n.position.y=0,t?.()}})}})}function zw(i){let e=null,t=null,n="idle";return{stopped(s=!1){const r={arrived:!1,held:!1,slept:s};return e=r,{arrived(){r.arrived=!0,t===r&&i("stopped",s?"slept":"set")},held(){r.held=!0,t===r&&(t=null,i(n==="happy"?"idle":n,"again"))}}},mood(s){const r=e;if(e=null,s==="stopped"&&r!==null&&!r.held){t=r,r.arrived&&i("stopped",r.slept?"slept":"set");return}n=s,(t===null||!t.arrived)&&i(s,"set")},riding:()=>t!==null&&!t.arrived,other(){e=null},clear(){e=null,t=null,n="idle"}}}const f0={wait:new D(2.83,2.62,Tf.z),out:new D(3.8,2.7,Tf.z+.1),far:new D(7.6,5.3,-3)},Lr={ok:"req",bad:"bad",key:"wait"},Gw={req:{colour:zt.green,band:9,halo:2},bad:{colour:zt.red,band:6,halo:2.6},wait:{colour:zt.amber,band:7,halo:2}},Hw=3,rd=new D(0,1,0),ts=new D;class Vw{caps=[];tube;tweens;fx;route;held=null;constructor(e,t,n,s,r=f0){this.tube=t,this.tweens=n,this.fx=s,this.route=r;const o=new Pn(.05,.12,6,14);for(let a=0;a<Hw;a++){const l=new ge,c=yt({color:V.n11,emissive:V.green,emissiveIntensity:9,roughness:.3}),u=new pe(o,G.white),f=We(.054,.054,.05,c,24),d=new Hi(new ri({map:gs(),color:new Xe(V.green).multiplyScalar(2),transparent:!0,opacity:.85,blending:Xn,depthWrite:!1}));d.scale.setScalar(.44),d.renderOrder=8,l.add(u,f,d),l.traverse(h=>{h.userData.noShadow=!0}),l.visible=!1,e.add(l),this.caps.push({g:l,band:c,glow:d,since:0,way:null})}}leaves(e){const{wait:t,out:n,far:s}=this.route,r=this.take(),o=this.sets(r);return this.look(r,Lr[e]),this.tube.pop(this.fx,o),this.ride(r,o,1700,Se.io,!1,()=>this.ride(r,Ir(o.getPointAt(1),t),300,Se.outQ,!1,()=>this.ride(r,Ir(t,n),360,Se.inQ,!1,()=>this.ride(r,od(n,s),900,Se.lin,!1,()=>this.hide(r),a=>r.g.scale.setScalar(1-.85*a))))),r.g}stopped(e,t=!1,n=!1,s){const r=s??this.route.wait,o=this.take(t&&n),a=this.sets(o);return t?(o.g.position.copy(r),a.getTangentAt(1,ts),ts.lengthSq()>1e-8&&o.g.quaternion.setFromUnitVectors(rd,ts.normalize()),this.look(o,Lr[e]),(!n||this.held===null)&&(this.held=o),o.g):(this.look(o,"req"),this.tube.pop(this.fx,a),this.ride(o,a,1700,Se.io,!1,()=>this.ride(o,Ir(a.getPointAt(1),r),300,Se.outQ,!1,()=>{this.look(o,Lr[e]),this.held=o})),o.g)}returns(e,t){const n=t===void 0?this.held:this.outOf(t);if(t!==void 0&&n===null)return null;n!==null&&n===this.held&&(this.held=null);const s=n??this.take();return this.tweens.cancel(s),s.g.scale.setScalar(1),n===null&&(s.g.position.copy(this.route.wait),this.sets(s)),this.look(s,Lr[e]),this.back(s),s.g}passes(e,t){const{out:n,far:s}=this.route,r=this.outOf(t);return r===null?null:(r===this.held&&(this.held=null),this.tweens.cancel(r),r.g.scale.setScalar(1),this.look(r,Lr[e]),this.ride(r,Ir(r.g.position,n),360,Se.inQ,!1,()=>this.ride(r,od(n,s),900,Se.lin,!1,()=>this.hide(r),o=>r.g.scale.setScalar(1-.85*o))),r.g)}drop(e){const t=e===void 0?this.held:this.outOf(e);t!==null&&(t===this.held&&(this.held=null),this.tweens.cancel(t),this.hide(t))}update(e){this.caps.forEach((t,n)=>{if(!t.g.visible)return;const s=t.glow.material;s.opacity=t===this.held?.85:.7+.25*Math.sin(e*.009+n)})}clear(){this.held=null;for(const e of this.caps)this.tweens.cancel(e),e.g.visible=!1,e.g.scale.setScalar(1)}outOf(e){return this.caps.find(t=>t.g===e&&t.g.visible)??null}sets(e){return e.way=this.tube.curve,e.way}back(e){const t=e.way??this.sets(e);this.ride(e,Ir(e.g.position,t.getPointAt(1)),260,Se.inQ,!1,()=>this.ride(e,t,1450,Se.io,!0,()=>{this.hide(e),this.tube.pop(this.fx,t)}))}take(e=!1){if(this.held!==null&&!e){const s=this.held;this.held=null,this.tweens.cancel(s),this.tweens.to({},{},200,{owner:s,ease:Se.inQ,onUpdate:r=>s.g.scale.setScalar(Math.max(.01,1-r)),onDone:()=>this.hide(s)})}const n=this.caps.find(s=>!s.g.visible)??[...this.caps].sort((s,r)=>s.since-r.since)[0];return this.tweens.cancel(n),n.since=performance.now(),n.g.visible=!0,n.g.scale.setScalar(1),n}hide(e){e.g.visible=!1,e.g.scale.setScalar(1)}look(e,t){const{colour:n,band:s,halo:r}=Gw[t];e.band.emissive.copy(n),e.band.emissiveIntensity=s,e.glow.material.color.copy(n).multiplyScalar(r)}ride(e,t,n,s,r,o,a){this.tweens.to({},{},n,{owner:e,ease:s,onUpdate:l=>{const c=bn(r?1-l:l,0,1);t.getPointAt(c,e.g.position),t.getTangentAt(c,ts),r&&ts.negate(),ts.lengthSq()>1e-8&&e.g.quaternion.setFromUnitVectors(rd,ts.normalize()),a?.(l)},onDone:o})}}const Ir=(i,e)=>new Rp(i.clone(),e.clone());function od(i,e,t=.6){const n=i.clone().lerp(e,.5);return n.y+=t,new ur(i.clone(),n,e.clone())}const ad=new WeakMap;function d0(i){let e=ad.get(i);if(e===void 0){let t;e={leaves(n){t=n},taken(){const n=t;return t=void 0,n}},ad.set(i,e)}return e}const Ww=1,Xw=1400,qw=250,ld=[0,-.34,.34];function Yw(i){const{tweens:e,fx:t,calm:n}=i,s=d0(e),r=new ge;r.name="capsules";const o=new D(tl.x,tl.y,tl.z),a=(C,F=o)=>{const $=C.clone().lerp(F,.5);$.y+=Ww;const Ae=new Lp;return Ae.add(new ur(C,$,F.clone())),Ae};let l=!1;const c={curve:a(i.head()),pop(C,F){l||C.puff((F??c.curve).getPointAt(0),.3,6)}},u=new Vw(r,c,e,t,{...f0,wait:o,out:new D(el.x,el.y,el.z)}),f=new Map,d=new Map,h=new Map;let g=null;const v=[],p=new Map;let m=0;const x={},M=new D;function _(){for(const C of f.keys())C.visible||f.delete(C);for(const C of d.keys())C.visible||b(C);for(const C of h.keys())C.visible||P(C)}function w(C){!C.arrived||C.held||(C.held=!0,C.watch.held?.())}function b(C,F=!0){const $=d.get(C);$!==void 0&&(F&&w($),e.cancel($),d.delete(C),g===C&&(g=null))}const S=()=>r.children.filter(C=>C.visible);function y(){const C=S();if(C.length<r.children.length)return!0;const $=C.filter(Ae=>!d.has(Ae)).sort((Ae,ye)=>(p.get(Ae)??0)-(p.get(ye)??0))[0];return $===void 0?!1:(b($),P($),f.delete($),u.drop($),!0)}function L(){if(e.cancel(x),v.length===0)return;if(S().length===r.children.length){e.after(qw,L,x);return}const{stop:C,id:F}=v.shift(),$=c.curve;c.curve=C.way,C.place=H(),C.capsule=u.stopped(C.tone,!0,g!==null,ne(C.place)),c.curve=$,p.set(C.capsule,m+=1),P(C.capsule),C.arrived=!0,C.held=!0,d.set(C.capsule,C),Y(C.capsule,F),g??=C.capsule,L()}function T(C,F,$){const Ae={capsule:null,tone:C,way:c.curve,arrived:!0,held:!0,place:null,back:null,watch:$};$.arrived?.(),$.held?.(),v.push({stop:Ae,id:F})}const I=C=>C!==void 0&&v.some(F=>F.id===C);function k(C){const F=C===void 0?-1:v.findIndex($=>$.id===C);return F>=0&&v.splice(F,1),F>=0}function P(C){const F=h.get(C);F!==void 0&&(F.lost=!0,e.cancel(F),h.delete(C))}function A(C){P(C);const F={lost:!1};return h.set(C,F),e.after(xc,()=>{h.get(C)===F&&h.delete(C)},F),F}const O=C=>C.capsule!==null&&d.get(C.capsule)===C&&C.capsule.visible;function z(C,F,$,Ae,ye,Ve=!1){b(C),P(C);const Fe={capsule:C,tone:F,way:c.curve,arrived:!1,held:!1,place:ye,back:null,watch:Ae};d.set(C,Fe);const oe=()=>{O(Fe)&&(Fe.held=!0,Fe.watch.held?.(),Fe.back!==null&&Re(Fe.capsule,Fe.back.tone,Fe.back.id))},Me=()=>{O(Fe)&&(Fe.arrived=!0,(!Ve||g===null)&&(g=Fe.capsule),Fe.watch.arrived?.(),e.after(Xw,oe,Fe))};$>0?e.after($,Me,Fe):Me()}function H(){const C=new Set;for(const F of d.values())O(F)&&C.add(F.place);return[...ld.keys()].find(F=>!C.has(F))??0}const ne=C=>new D(o.x,o.y+ld[C],o.z);function q(){const C=g===null?void 0:d.get(g);return C!==void 0&&O(C)}function j(){const C=g===null?void 0:d.get(g);return g=null,C!==void 0&&O(C)?C:null}function ie(C){const F=C.capsule;if(F===null)return;const $=f.get(F);u.drop(F),f.delete(F),d.delete(F);const Ae=c.curve;c.curve=C.way;const ye=u.stopped(C.tone,!0,!1,ne(C.place??0));c.curve=Ae,C.capsule=ye,p.set(ye,m+=1),P(ye),d.set(ye,C),Y(ye,$),g=ye}function _e(){return _(),[...d.keys()].at(-1)}function Re(C,F,$,Ae){if(C!==void 0?b(C):g=null,n())u.drop(C);else if(C!==void 0||y()){c.curve=a(se(Ae));const ye=u.returns(F,C);ye!==null&&(C===void 0&&p.set(ye,m+=1),P(ye),Y(ye,$))}L()}function J(C){_();for(const[F,$]of f)if($===C)return F;return null}function Y(C,F){if(F===void 0){f.delete(C);return}for(const[$,Ae]of f)Ae===F&&f.delete($);f.set(C,F)}return{group:r,send({outcome:C,tone:F,id:$,from:Ae},ye={}){if(C==="returns"){const ue=$===void 0?_e():J($);if(ue===null&&k($)||ue===null)return;const ze=ue===void 0?void 0:d.get(ue);ze!==void 0&&!ze.held?ze.back={tone:F,id:$}:Re(ue,F,$,Ae);return}const Ve=$===void 0?null:J($),Fe=Ve!==null&&d.has(Ve)?Ve:null;if(C==="passes"){k($),Fe!==null&&(b(Fe),f.delete(Fe),n()?u.drop(Fe):u.passes(F,Fe)),L();return}if(C==="stopped"&&(Fe!==null||I($))){const ue=Fe===null?void 0:d.get(Fe);ue!==void 0&&(ue.back=null),ye.watch?.arrived?.(),ye.watch?.held?.();return}const oe=n()||C==="stopped"&&ye.still===!0,Me=C==="stopped"?H():0;c.curve=a(se(Ae),ne(Me));const ve=oe&&C==="leaves"||y();if(!ve&&C==="stopped"&&T(F,$,ye.watch??{}),!ve&&C==="leaves"&&s.leaves(null),!ve||oe&&C==="leaves"){L();return}const Oe=C==="stopped"&&oe&&q(),Ee=Oe?null:j();l=!0;const ae=C==="leaves"?u.leaves(F):u.stopped(F,oe,Oe,ne(Me));l=!1,Ee!==null&&ie(Ee),p.set(ae,m+=1),Y(ae,$),C==="stopped"?z(ae,F,oe?0:xc,ye.watch??{},Me,Oe):(b(ae),s.leaves(A(ae))),L()},clear(){u.clear(),f.clear();for(const C of[...d.keys()])b(C,!1);for(const C of[...h.keys()])P(C);e.cancel(x),v.length=0,p.clear(),g=null},update:C=>u.update(C),waitsAt:C=>r.localToWorld(C.copy(o)),each(C){for(const F of r.children){if(!F.visible)continue;const $=d.get(F),Ae=$===void 0?!h.has(F):$.arrived;C(F.getWorldPosition(M),f.get(F),Ae)}}};function se(C){const F=C===void 0?null:i.originOf(C);return F===null?i.head():new D(F.x,F.y,F.z)}}const cd=new D(0,1.1,0),$w=new D(0,1.35,0),ec={from:2.6,puff:.8,spinMs:1100},Kw=1300,ud=.88,ns={long:.31,from:1.7,ms:700,apart:.26,yaw:1.38},Zw=2;function Jw(i,e,t){const n=N(new ge,Mo.x,Mo.y,Mo.z);n.rotation.y=Mo.yaw;const s=new ge;s.name="safe-body",n.add(s);const r=G.safe.clone();r.emissive.set(V.green),r.emissiveIntensity=0,s.add(N(be(.86,.84,.8,.07,r,5),0,.46,0)),s.add(N(be(.7,.68,.04,.03,G.graphite),0,.46,.39));const[o,a]=wt(256,256);a.fillStyle="#cccccc",a.beginPath(),a.arc(128,128,128,0,7),a.fill(),a.strokeStyle="#111111",a.lineCap="round";for(let P=0;P<40;P++){const A=P/40*Math.PI*2,O=P%5?104:92;a.lineWidth=P%5?4:7,a.beginPath(),a.moveTo(128+Math.cos(A)*O,128+Math.sin(A)*O),a.lineTo(128+Math.cos(A)*120,128+Math.sin(A)*120),a.stroke()}a.fillStyle="#888888",a.beginPath(),a.arc(128,128,50,0,7),a.fill();const l=N(new ge,-.1,.5,.425);s.add(l);const c=We(.14,.15,.05,G.chrome,48);c.rotation.x=Math.PI/2,l.add(c);const u=ct({map:At(o),metalness:.8,roughness:.3});l.add(N(new pe(new cr(.128,48),u),0,0,.026));const f=We(.05,.055,.05,G.chrome,24);f.rotation.x=Math.PI/2,l.add(N(f,0,0,.05));const d=We(.035,.035,.05,G.chrome,16);d.rotation.x=Math.PI/2,s.add(N(d,.22,.5,.43)),s.add(N(new pe(new Pn(.022,.2,4,10),G.chrome),.22,.42,.46));for(const P of[.3,.64])s.add(N(We(.03,.03,.12,G.chrome,12),-.37,P,.4));const h=Jt(V.green,12),g=Nt(.022,h,12,8);g.userData.noShadow=!0,s.add(N(g,.28,.72,.415));const v=[];for(const[P,A]of[[-.32,-.3],[.32,-.3],[-.32,.3],[.32,.3]]){const O=xn(.1,.05,.1,.02);O.translate(P,.025,A),v.push(O)}s.add(new pe(Wn(v),G.rubber));const p=yi(1.5,1.4,.6);n.add(p);const m=Array.from({length:Zw},()=>{const P=new ge;P.name="safe-key",P.rotation.y=ns.yaw,P.add(N(new pe(new Qt(.05,.016,8,24),G.chrome),0,ns.long-.066,0)),P.add(N(We(.014,.014,.2,G.chrome,10),0,.1,0));for(const O of[.024,.078])P.add(N(be(.052,.026,.022,.006,G.chrome),.034,O,0));const A=Nt(.024,h,12,8);return A.userData.noShadow=!0,P.add(N(A,0,ns.long-.066,0)),P.visible=!1,n.add(P),P}),x=r0(new Xe(V.green).multiplyScalar(1.4),2.4);x.name="safe-glow",x.position.copy(cd),n.add(x);let M=!1,_=!1,w=!1;const b={},S={},y={},L=m.map(()=>({}));function T(P){r.emissiveIntensity=P*.55,x.material.opacity=P*.9,x.visible=P>.01}function I(P){for(const A of[b,S,y,...L])i.cancel(A);for(const A of m)A.visible=!1;_=!1,w=!1,P!==M&&(l.rotation.z=0),M=P,n.visible=P,ho({body:s,shadow:p}),T(0)}I(!1);function k(){i.cancel(S),i.cancel(y);const P=t(),A=l.rotation.z;i.to({},{},Kw,{owner:y,onUpdate:(O,z)=>{T(Math.sin(z*Math.PI)),P||(l.rotation.z=A+Se.outC(z)*Math.PI*2)},onDone:()=>T(0)}),P||e.sparkle(n.position.clone().add(cd),8)}return{group:n,own:[r,u],placed:()=>M,set:I,stop(){for(const P of[b,S,y,...L])i.cancel(P)},drop(){I(!0),!t()&&(_=!0,Ba(i,e,b,{body:s,shadow:p},{from:ec.from,at:n.position,puff:ec.puff,settled:()=>{if(_=!1,w){w=!1,k();return}i.to(l.rotation,{z:l.rotation.z+Math.PI*2.5},ec.spinMs,{owner:S,ease:Se.outC})}}))},pulse(){M&&(_?w=!0:k())},keys(P,A){if(!M||P<=0)return;if(_){w=!0;return}if(t()){k();return}const O=Math.min(P,m.length);m.slice(0,O).forEach((z,H)=>{const[ne,q]=[ud+ns.from,ud-ns.long];i.cancel(L[H]),z.visible=!1,z.position.set((H-(O-1)/2)*ns.apart,ne,0),i.to({},{},ns.ms,{owner:L[H],delay:H*A,ease:Se.inQ,onUpdate:j=>{z.visible=!0,z.position.y=Dt(ne,q,j)},onDone:()=>{z.visible=!1,k()}})})}}}function Ms(i,e){const t={k:0};let n=0;return{get k(){return t.k},get up(){return t.k>0||n===1},to(s,r,o){if(s!==n){if(n=s,i.tweens.cancel(t),i.calm()){t.k=s,e();return}i.tweens.to(t,{k:s},r,{owner:t,ease:o,onUpdate:e})}},reset(){i.tweens.cancel(t),n=0,t.k=0,e()}}}const hd=400,Qw=700,p0=1100,jw=.9,Ut=.5,Di={x:-.05,y:.675,z:-.12,yaw:.1,up:.42,out:.06},tc=new D(Bi.x+Di.x+Di.out*Math.sin(Di.yaw),Bi.y+Di.y+Di.up,Bi.z+Di.z+Di.out*Math.cos(Di.yaw));function e1(i){const e=new ge,t=yt({color:V.g800,emissive:V.green,emissiveIntensity:1.6,roughness:.25}),n=ct({color:V.white,roughness:.05,transparent:!0,opacity:.32,clearcoat:1,clearcoatRoughness:.04,depthWrite:!1,envMapIntensity:1.4}),s=yt({color:V.white,emissive:V.g200,emissiveIntensity:1.2,roughness:.2,transparent:!0,opacity:.9});e.add(N(be(.68,.06,.4,.025,G.white,4),0,Ut-.03,0));for(const _ of[-.29,.29])e.add(N(be(.06,Ut-.06,.34,.025,G.graphite),_,(Ut-.06)/2,0));e.add(N(be(.56,.035,.3,.015,G.graphite),0,.14,0)),e.add(N(be(.22,.1,.17,.035,G.green),-.1,.208,.01)),e.add(N(be(.12,.07,.14,.03,G.white),.14,.193,0));const r=[],o=[],a=(_,w,b,S)=>(_.renderOrder=3,e.add(N(_,w,b,S)),_);{const[_,w,b]=[-.19,.03,.1];a(Nt(b,n,28,18),_,Ut+b,w);const S=new $n(b*.88,24,14,0,Math.PI*2,Math.PI*.45,Math.PI*.55);a(new pe(S,t),_,Ut+b,w);const y=new pe(new cr(b*.88*Math.sin(Math.PI*.45),24),t);y.rotation.x=-Math.PI/2,a(y,_,Ut+b+b*.88*Math.cos(Math.PI*.45),w),a(We(.03,.032,.13,n,16),_,Ut+2*b+.05,w);const L=new pe(new Qt(.032,.009,8,18),G.white);a(L,_,Ut+2*b+.115,w).rotation.x=Math.PI/2,r.push(new D(_,Ut+2*b+.12,w)),o.push(new D(_,Ut+b+.01,w))}{const[_,w]=[.02,-.04];a(We(.035,.1,.19,n,28),_,Ut+.095,w),a(We(.06,.092,.085,t,24),_,Ut+.045,w),a(We(.03,.033,.09,n,16),_,Ut+.23,w);const b=new pe(new Qt(.031,.009,8,18),G.green);a(b,_,Ut+.275,w).rotation.x=Math.PI/2,r.push(new D(_,Ut+.28,w)),o.push(new D(_,Ut+.09,w))}{const[_,w]=[.2,.05];a(new pe(new oi(.058,.058,.22,28,1,!0),n),_,Ut+.11,w),a(We(.052,.052,.12,t,24),_,Ut+.065,w);const b=new pe(new Qt(.058,.008,8,24),G.white);a(b,_,Ut+.22,w).rotation.x=Math.PI/2,r.push(new D(_,Ut+.23,w)),o.push(new D(_,Ut+.125,w))}const l=new $n(1,10,8),c=[];for(let _=0;_<18;_++){const w=new pe(l,s);w.visible=!1,w.scale.setScalar(.01),w.userData.noShadow=!0,e.add(w),c.push({mesh:w,flask:_%3,t:Math.random(),speed:.5+Math.random()*.5,size:.011+Math.random()*.009,ox:(Math.random()-.5)*.04,oz:(Math.random()-.5)*.04})}const u=new Hi(new ri({map:gs(),color:new Xe(V.green).multiplyScalar(2),transparent:!0,opacity:.85,blending:Xn,depthWrite:!1}));u.scale.setScalar(.5),u.renderOrder=8,u.visible=!1,u.userData.noShadow=!0,i.room.add(u);let f=0;const d=()=>{const _=i.calm(),w=_?.85:.85+.15*Math.sin(f/1e3*9);if(t.emissiveIntensity=1.6+8*h.k*w,_||h.k<=.05)for(const b of c)b.mesh.visible=!1},h=Ms(i,d);let g=!1,v=!1,p=0;const m=()=>h.to(0,Qw,Se.io);function x(){i.tweens.cancel(u),h.to(1,hd,Se.outC);const _=i.toRoom(e,r[1]),w=_.clone().lerp(tc,.5);w.y+=jw;const b=new ur(_,w,tc.clone());u.position.copy(_),u.visible=!0,i.tweens.to({},{},p0,{owner:u,ease:Se.io,onUpdate:S=>{b.getPointAt(S,u.position)},onDone:()=>{u.visible=!1,v=!1,i.sparkle(i.room,tc,10),g||m()}})}function M(_){const w=++p;v=!0,Za(_).then(b=>{w===p&&(b!==null&&!i.calm()?x():u.visible||(v=!1,g||m()),i.wake())})}return{group:e,top:new D(0,1.05,0),liquid:t,bubbles:c.map(_=>_.mesh),orb:u,use(){g=!0,h.to(1,hd,Se.outC)},result(_){_.kind==="picture"&&_.where==="desk"&&M(_.url)},idle(){g=!1,v||m()},clear(){p+=1,g=!1,v=!1,i.tweens.cancel(u),u.visible=!1,h.reset()},update(_,w){f=_,d();const b=i.calm();if(!b&&h.k>.05)for(const S of c){S.t+=w/1e3*S.speed*(.35+2.4*h.k),S.t>=1&&(S.t-=1,S.ox=(Math.random()-.5)*.04,S.oz=(Math.random()-.5)*.04);const y=o[S.flask],L=r[S.flask],T=S.t;S.mesh.visible=T<.98,S.mesh.position.set(y.x+S.ox*(1-T),y.y+(L.y-y.y+.05)*T,y.z+S.oz*(1-T)),S.mesh.scale.setScalar(S.size*(.6+.6*T)*(T>.9?(1-T)*10:1))}return u.visible&&(u.material.opacity=.7+.25*Math.sin(f/1e3*9+1)),!b&&(h.k>0||u.visible)}}}function t1(i){const e=i.split("?")[0].split("/").pop()??"";try{return decodeURIComponent(e)}catch{return e}}function n1(i){const{tweens:e}=i,t=i.reducedMotion,n=()=>performance.now(),s=cw(i.scene.environment),r=new ge;r.position.y=$r;const o=uw();r.add(o.group,hw());const a=new Ku(r),l=Py(e,t),c=QS(),u=ty(e,a,t),f=_w(e,a,t),d=Jw(e,a,t),h=Iw(e,a,t),{spark:g,cloud:v,switchyard:p}=h,m=WS();m.group.position.set(nl.x,nl.y,nl.z),r.add(l.group,c,u.notes,u.records,p.group),r.add(f.group,v.group,g.group,d.group,m.group),vw([f.group,v.group,g.group,d.group],[...f.own,...v.own,...g.own,...d.own]);let x=!1,M=null;const _=new Set,w=new Set,b=lw({tweens:e,calm:t,root:r,fx:a,desk:l,cabinets:u,room:()=>({notesInside:u.inside(),switchyard:p.group.visible,tools:[...w]})}),{robot:S}=b,y=Yw({tweens:e,fx:a,calm:t,head:b.overHead,originOf:ee=>T0(ee,[...w])});r.add(y.group);const L=zw((ee,he)=>b.mood(ee,he,L.riding()));let T="no";const I=new qS(l,m,r,e,a);i.scene.add(s,r);const k={desk:{group:l.group,top:i0},bookshelf:{group:c,top:JS},notes:{group:u.notes,top:uo},records:{group:u.records,top:uo},gateway:{group:f.group,top:gw},cloud:{group:v.group,top:iy},spark:{group:g.group,top:Mw},safe:{group:d.group,top:$w},switchyard:{group:p.group,top:a0}},P=Object.keys(k),A=[...P.map(ee=>[k[ee].group,ee]),[m.group,"dropbox"],[S.root,"robot"]];for(const[ee,he]of A)ee.name=he,ee.userData.object=he;l.folder.name="desk-notes";let O=null,z=null,H=0,ne=!1;const q={};let j=!1;const ie={},_e={},Re=new Set;let J=null;const Y={},se={};let C=!1;const F={},$=new D;function Ae(ee){if(ee===void 0||ee<=0||t()){d.pulse();return}const he={};Re.add(he),e.after(ee,()=>{Re.delete(he),d.pulse()},he)}function ye(){for(const ee of Re)e.cancel(ee);Re.clear()}const Ve=ee=>ee==="inference"?h.standing().cloud?1:0:Ow([...w]).length;function Fe(){e.cancel(se),C&&i.onBeat(null),C=!1}function oe(){e.cancel(Y),J=null,Fe()}function Me(){if(J===null)return;const{piece:ee}=J;J=null;const he=Ve(ee);if(he===0||!d.placed())return;e.cancel(se),C=!0;const Qe=[...w],He=()=>{i.onBeat(sd(ee,Qe,!0)),d.keys(he,gu.gap),e.after(il.done,Fe,se)};if(t()){He();return}i.onBeat(sd(ee,Qe)),e.after(he*il.ms+il.rest,He,se)}function ve(){if(J===null)return;const{piece:ee,plates:he}=J,Qe=ee==="provider"||t()?0:_i.plates+he*_i.gap;e.cancel(Y),e.after(Qe,Me,Y)}function Oe(ee){_.has(ee)||(_.add(ee),ee==="inference"&&(e.cancel(F),t()?b.wake(!1):e.after(_i.lanes,()=>b.wake(!1),F)),(ee==="inference"||ee==="provider")&&(J=Ve(ee)>0?{piece:ee,plates:0}:null,ve()),ee==="provider"&&J===null&&(e.cancel(_e),e.after(l0.flick,()=>d.pulse(),_e)))}function Ee(ee){e.cancel(ie),j=!1,f.set(ee),d.set(ee)}function ae(ee){if(ee==="applying"){if(x||j||f.placed())return;b.sleep(!1),j=!0,e.after(Xr*mu,()=>{j=!1,f.drop(),d.drop()},ie);return}const he=x;if(x=ee==="in",x!==he&&qe(),ue(),!x){oe(),_.clear(),Ee(!1),e.cancel(F),b.wake(!0);return}u.inside()||u.moveNotesInside(!0),!j&&!f.placed()&&Ee(!0),_.has("inference")||b.sleep(!0)}function ue(){const ee=x?M:null;ee!==z&&o.plaque.draw(ee),z=ee,l.screen.title(ee)}function ze(ee){H+=1;const he=H;Za(ee).then(Qe=>{if(Qe===null||ne||he!==H)return;const He=()=>{ne||he!==H||(l.screen.chart(Qe,t1(ee)),i.wake())};t()?He():e.after(p0,He,q),i.wake()})}function qe(){H+=1,e.cancel(q),l.screen.clear()}function st(ee){if(ee==="desk"){t()?I.place("desk"):I.toDesk();return}if(t()){m.set("full",e),I.place("box");return}m.look()==="absent"&&m.set("empty",e),I.toBox()}function W(ee){const he=h.standing(),Qe=ee.built!==O,He=Qe||ee.homes.spark!==he.spark||ee.homes.cloud!==he.cloud,et=Qe||ee.sandboxName!==M||ee.pieces.includes("sandbox")!==x;O=ee.built,x=ee.pieces.includes("sandbox"),M=ee.sandboxName,w.clear();for(const fe of ee.tools)w.add(fe);et&&qe(),ue(),ee.notesInside?u.moveNotesInside(!1):u.moveNotesOutside(),h.set(ee.homes,ee.switchyard,He),Ee(x),e.cancel(_e),oe(),_.clear();for(const fe of ee.pieces)fe!=="sandbox"&&_.add(fe);m.set(ee.dropBox,e);const[U,E]=ee.dropBox==="full"?["box",m.group]:["desk",l.group];l.folder.parent!==E&&I.place(U);const K=ee.homes.spark||ee.homes.cloud,xe=x&&!ee.pieces.includes("inference");if(e.cancel(F),!He){b.show(K),xe?b.sleep(!0):b.wake(!0);return}y.clear(),ye(),L.clear(),a.clear(),b.reset(K,xe)}function bt(ee){switch(ee.kind!=="capsule"&&ee.kind!=="mood"&&L.other(),ee.kind==="boothSync"?T="snapshot":ee.kind==="lamp"?T=T!=="no"&&ee.look==="amber"?"waiting":"no":ee.kind!=="capsule"&&(T="no"),ee.kind){case"boothSync":W(ee.state);break;case"piece":ee.piece==="sandbox"?ae(ee.state):ee.state==="in"&&Oe(ee.piece);break;case"plate":J!==null&&ee.piece===J.piece&&(J.plates+=1,ve());break;case"think":h.think(ee.lane,ee.on,n());break;case"pick":h.pick(ee.lane,n());break;case"appear":h.appear(ee.object),ee.object!=="switchyard"&&b.show(!0);break;case"toolResult":ee.result.kind==="picture"&&ee.result.where==="desk"&&ze(ee.result.url);break;case"todo":b.todo(ee.lines);break;case"safe":Ae(ee.arrives);break;case"walk":Wr(ee.to)&&b.walk(ee.to);break;case"use":Wr(ee.item)&&b.use(ee.item,ee.line);break;case"done":Wr(ee.item)&&b.done(ee.item,ee.result);break;case"mood":L.mood(ee.mood);break;case"brainIn":b.brainIn(ee.colors);break;case"capsule":if(ee.outcome==="stopped"){const he=b.slumber()!=="awake";y.send(ee,{watch:L.stopped(he),still:T==="waiting"})}else ee.outcome!=="returns"&&L.other(),y.send(ee);break;case"notes":st(ee.to);break;case"arrive":for(const he of ee.tools)w.add(he);break;case"leave":w.delete(ee.tool);break}}return ue(),h.set({spark:!1,cloud:!1},!1,!0),b.reset(!1),{apply:bt,update(ee,he){let Qe=b.update(ee,he);return a.update(ee)&&(Qe=!0),y.update(ee),h.update(ee,he)&&(Qe=!0),Qe},anchors(ee,he){for(const Qe of P){const{group:He,top:et}=k[Qe];He.visible&&(ee.objects[Qe]=he(He.localToWorld($.copy(et))))}m.look()!=="absent"&&(ee.dropBox=he(m.top($)),ee.objects.dropbox=ee.dropBox),S.root.visible&&(ee.robotHead=he(S.headTop($)),ee.objects.robot=ee.robotHead),ee.doorWait=he(y.waitsAt($)),y.each((Qe,He,et)=>ee.capsules.push({...he(Qe),...He===void 0?{}:{id:He},arrived:et}))},pick(ee){for(const he of ee.intersectObject(r,!0)){const Qe=he.object;if(Qe.isSprite||Qe.userData.baseOp!==void 0)continue;const He=rt(Qe);if(He!==null)return He==="none"?null:{kind:"object",id:He,distance:he.distance}}return null},setQuality(){},settle(){b.settle(),a.clear(),h.settle(n())},dispose(){ne=!0,e.cancel(_e),e.cancel(q),e.cancel(ie),e.cancel(F),oe(),f.stop(),ye(),b.stop(),y.clear(),L.clear(),a.clear(),h.stop(),d.stop(),u.stop(),l.screen.clear(),I.place(I.where()),m.set(m.look(),e),oo(s),oo(r),i.scene.remove(s,r)}};function rt(ee){let he;for(let Qe=ee;Qe!==null&&Qe!==r;Qe=Qe.parent){if(!Qe.visible||Qe===y.group)return null;he??=Qe.userData.object}return he??"none"}}const nc=1.95,i1=1700,s1=625,r1=new D(-6/2,Gt.y+Gt.h+.5,Gt.d/2);function o1(i){const{anim:e}=i,t=Jt(V.green,0),n=ct({color:V.n0d,roughness:.06,clearcoat:1,clearcoatRoughness:.03,emissive:V.green,emissiveIntensity:0}),s=N(new ge,pr.x,pr.y,pr.z),r=new ge;r.name="auditCam",r.userData.pick="camera",r.visible=!1,s.add(r),i.root.add(s);const o=new ge;o.scale.setScalar(pr.s),r.add(o),o.add(N(be(.24,.045,.24,.016,G.graphite),0,.022,0)),o.add(N(We(.025,.028,.26,G.graphite,12),0,.17,0));const a=N(new ge,0,.32,0);a.name="auditCam:head",a.rotation.y=nc,o.add(a);const l=new ge;l.rotation.x=.46,a.add(l),l.add(N(be(.22,.19,.42,.075,G.white,4),0,0,.09)),l.add(N(be(.26,.03,.47,.013,G.soft),0,.11,.11));const c=We(.075,.075,.05,G.graphite,28);c.rotation.x=Math.PI/2,l.add(N(c,0,-.005,.31));const u=new pe(new cr(.058,28),n);u.userData.noShadow=!0,l.add(N(u,0,-.005,.3355)),l.add(N(new pe(new Qt(.062,.01,8,28),G.green),0,-.005,.336));const f=Nt(.018,t,10,8);f.name="auditCam:led",f.userData.noShadow=!0,l.add(N(f,.08,.05,.305));const d={root:s,body:r,dropH:.6,squash:.5,dust:{radius:.8,n:12},blob:null};let h=!1;const g={k:0},v={},p={},m=new D;function x(){e.cancel(v),g.k=1,e.to(g,{k:0},s1,{owner:v})}function M(_){Ja(i,d,_),e.cancel(v),e.cancel(p),h=_,g.k=0,a.rotation.y=nc}return{faller:d,arrive(){M(!0),!i.calm()&&(h=!1,Qu(i,d,()=>{h=!0,x(),i.fx.sparkle(r1,8)}))},rest:M,record(_){if(!h||(x(),i.calm()))return;e.cancel(p),m.copy(s.position),m.y+=a.position.y*pr.s;const w=Math.atan2(_.x-m.x,_.z-m.z);e.to(a.rotation,{y:w},600,{owner:p,ease:Se.outC}),e.after(i1,()=>e.to(a.rotation,{y:nc},900,{owner:p,ease:Se.io}),p)},paint(){t.emissiveIntensity=h?4+8*g.k:0,n.emissiveIntensity=h?.25+1.6*g.k:0}}}function a1(i,e,t){return i?e!==null?e:t?"amber":"idle":"off"}const hs=new D(Gt.w/2,Gt.y+mt.cy,mt.z),l1=hs.clone().setY(hs.y+.55),c1=new D(Gt.w/2+.12,Gt.y+mt.cy+.12,mt.z-mt.w/2-.14),u1=1.5,h1=.85,f1=780,ic=1.3,d1=.6,sc={every:1600,rattle:500},kr=mt.cy+(mt.h+.22)/2+.02;function p1(i,e){const{anim:t}=i,n=new ge;n.name="door",n.userData.pick="door",n.visible=!1,e.face.add(n);const s=Un(mt.w+.22,mt.h+.22,.29,-.25,mt.cy);s.holes.push(Un(mt.w,mt.h,.2,-.25,mt.cy,ps));const r=new Yn(s,{depth:.12,bevelEnabled:!0,bevelThickness:.02,bevelSize:.02,bevelSegments:3,curveSegments:14});r.translate(0,0,-.06),n.add(new pe(r,G.graphite));const o=yt({color:V.n11,emissive:V.green,emissiveIntensity:0,roughness:.3}),a=AS(mt.w+.11,mt.h+.11,.245,.04).map(([P,A])=>new D(P-mt.z,A+mt.cy,.083)),l=new pe(new io(new Oa(a,!0,"centripetal"),260,.017,8,!0),o);l.name="door:ring",l.userData.noShadow=!0,n.add(l);const c=N(new ge,-.25+mt.w/2-.01,mt.cy,0);c.name="door:leaf",n.add(c);const u=N(new ge,-.615,0,0);c.add(u);const f=Un(mt.w-.04,mt.h-.04,.18);f.holes.push(Un(mt.w-.24,mt.h-.24,.1,0,0,ps));const d=new Yn(f,{depth:.06,bevelEnabled:!0,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:12});d.translate(0,0,-.03),u.add(new pe(d,G.graphite));const h=(mt.w-.22)/2;e.pane(u,-h,h,-1.6400000000000001/2,(mt.h-.22)/2,4);const g=new pe(new Pn(.024,.2,4,10),G.chrome);u.add(N(g,-.625+.17,0,.075));for(const P of[-.1,.1]){const A=We(.014,.014,.05,G.chrome,8);A.rotation.x=Math.PI/2,u.add(N(A,-.625+.17,P,.05))}const v=N(new Ya(V.red,0,3.5,1.5),3.35,2.05,1.2);v.name="light:red",i.root.add(v);let p=!1;const m={angle:0,rattle:0};let x=0,M=null;const _={k:0};let w=null;const b={},S={},y={},L={};function T(P,A,O){t.cancel(S),x=P,t.to(m,{angle:P},A,{owner:S,ease:O})}const I=(P,A)=>{(x!==0||m.angle!==0)&&T(0,P,A)};function k(P){p=P,n.visible=P,n.position.y=0,e.doorway(P)}return{group:n,present:()=>p,arrive(){t.cancel(b),k(!0),!i.calm()&&(n.position.y=u1,t.to(n.position,{y:0},520,{owner:b,ease:Se.inQ,onDone:()=>{i.fx.puff(hs.clone().add(new D(.2,-.9,0)),.8,10),i.fx.sparkle(hs,12),e.glint(900);const P=M={look:"green"};t.to({},{},600,{owner:b,onUpdate:(A,O)=>n.position.y=.06*Math.exp(-5*O)*Math.sin(O*18),onDone:()=>{n.position.y=0,M===P&&(M=null)}})}}))},rest(P){for(const A of[b,S,y,L])t.cancel(A);k(P),m.angle=0,m.rattle=0,x=0,M=null,_.k=0,w=null},flick(){if(!p)return;t.cancel(y);const P=M={look:"green"};i.calm()||T(h1,240,Se.outC),t.after(f1,()=>{I(520,Se.back(1.6)),M===P&&(M=null)},y)},deny(){if(!p)return;t.cancel(y),t.cancel(L),I(300,Se.inQ),_.k=ic,t.to(_,{k:0},ic/d1*1e3,{owner:L});const P=M={look:"red"};t.after(u0,()=>{M===P&&(M=null)},y)},update(P,A){const O=A&&p&&!i.calm();if(O){w??=P;const z=(P-w)%sc.every;m.rattle=z<sc.rattle?.045*Math.abs(Math.sin(z/sc.rattle*Math.PI*2)):0}else w=null,m.rattle=0;return O},paint(P,A,O){const z=i.calm()?.5:h0(P);c.rotation.y=m.angle+m.rattle;const H=a1(p,M?.look??null,O);let ne=zt.off,q=0;switch(H){case"amber":ne=zt.amber,q=2.4+3*z;break;case"green":ne=zt.green,q=9;break;case"red":ne=zt.red,q=3.2+2*Math.min(ic,_.k);break;case"idle":ne=zt.green,q=3;break}A>0&&(ne=zt.green,q=Math.max(q,14*A)),o.emissive.copy(ne),o.emissiveIntensity=q,v.intensity=H==="red"?_.k*2.5:0}}}function m1(i,e){const{anim:t}=i,{w:n,d:s,h:r,t:o}=Gt,a=N(new ge,0,Gt.y,0),l=new ge;l.name="glass",l.userData.pick="glass",l.visible=!1,a.add(l),i.root.add(a);const c=BS.clone(),u=ct({color:V.black,metalness:0,roughness:.035,transparent:!0,blending:Xn,specularIntensity:1,envMap:e,envMapIntensity:2,depthWrite:!1}),f=[Qp,c],d=[u,c];let h=!1;const g=[];function v(q,j,ie,_e,Re,J,Y=[]){const se=new mo;se.moveTo(j,_e),se.lineTo(ie,_e),se.lineTo(ie,Re),se.lineTo(j,Re),se.lineTo(j,_e),se.holes.push(...Y);const C=new Yn(se,{depth:o,bevelEnabled:!1,curveSegments:12});C.translate(0,0,-o/2);const F=new pe(C,h?d:f);return F.renderOrder=J,F.userData.noShadow=!0,q.add(F),g.push(F),F}v(l,-n/2,n/2,0,r,4).position.set(0,0,s/2-o/2),v(l,-n/2,n/2,0,r,1).position.set(0,0,-s/2+o/2);const p=v(l,-s/2+o,s/2-o,0,r,1);p.rotation.y=Math.PI/2,p.position.set(-n/2+o/2,0,0);const m=Un(mt.w,mt.h,.2,-.25,mt.cy,ps),x=v(l,-s/2+o,s/2-o,0,r,3,[m]);x.name="pane:door",x.visible=!1;const M=v(l,-s/2+o,s/2-o,0,r,3);M.name="pane:solid";for(const q of[x,M])q.rotation.y=Math.PI/2,q.position.set(n/2-o/2,0,0);const _=v(l,-n/2,n/2,-s/2,s/2,3);_.rotation.x=-Math.PI/2,_.position.set(0,r+o/2,0);const w=[xn(n+.08,.12,.1,.035),xn(n+.08,.12,.1,.035),xn(.1,.12,s-.1,.035),xn(.1,.12,s-.1,.035)];w[0].translate(0,.06,s/2-o/2),w[1].translate(0,.06,-s/2+o/2),w[2].translate(-n/2+o/2,.06,0),w[3].translate(n/2-o/2,.06,0),l.add(new pe(Wn(w),G.dark));const b=new ge;b.rotation.y=Math.PI/2,b.position.set(n/2-o/2,0,0),l.add(b);const[S,y]=wt(512,64),L=y.createLinearGradient(0,0,512,0);L.addColorStop(0,"rgba(255,255,255,0)"),L.addColorStop(.46,"rgba(255,255,255,0)"),L.addColorStop(.5,"rgba(255,255,255,1)"),L.addColorStop(.56,"rgba(255,255,255,0)"),L.addColorStop(1,"rgba(255,255,255,0)"),y.fillStyle=L,y.fillRect(0,0,512,64);const T=[],I=(q,j)=>{const ie=At(S);ie.wrapS=ti,ie.offset.x=1;const _e=new qn({map:ie,transparent:!0,opacity:0,blending:Xn,depthWrite:!1});_e.visible=!1,T.push({material:_e,map:ie});const Re=new pe(new Ct(q,j),_e);return Re.userData.noShadow=!0,Re.userData.noPick=!0,Re.renderOrder=6,Re};l.add(N(I(n,r),0,r/2,s/2+.004));const k=I(s,r);k.rotation.y=Math.PI/2,l.add(N(k,n/2+.004,r/2,0));const P={root:a,body:l,dropH:3.4,squash:.22,dust:{radius:3,n:22},blob:null},A={k:0},O={},z={};function H(q,j=0){i.calm()||T.forEach(({material:ie,map:_e},Re)=>{t.to({},{},q,{owner:z,ease:Se.io,delay:j+Re*220,onUpdate:J=>{ie.visible=!0,_e.offset.x=Dt(.62,-.62,J),ie.opacity=Math.sin(J*Math.PI)*.55},onDone:()=>{ie.opacity=0,ie.visible=!1}})})}function ne(q){Ja(i,P,q),t.cancel(O),t.cancel(z),A.k=0;for(const{material:j}of T)j.opacity=0,j.visible=!1}return{faller:P,face:b,pane:v,arrive(){ne(!0),!i.calm()&&Qu(i,P,()=>{H(1100),t.to({},{},900,{owner:O,onUpdate:(q,j)=>A.k=Math.sin(j*Math.PI)*.6,onDone:()=>A.k=0})})},rest:ne,doorway(q){x.visible=q,M.visible=!q},glint:H,glow:()=>A.k,paint(q){c.emissiveIntensity=.05+3.2*q},setQuality(q){h=q>=1;for(const j of g)j.material=h?d:f},dispose(){u.dispose(),c.dispose()}}}const g1=900,_1=new D(Rn.x,Rn.y+.95,Rn.z);function v1(i){const{anim:e}=i,t=N(new ge,Rn.x,Rn.y,Rn.z),n=new ge;n.name="guard",n.userData.pick="guard",n.rotation.y=Rn.yaw,n.visible=!1;const s=new ge;n.add(s);const r=Jt(V.green,4),o=new Pn(.05,.06,4,10);o.rotateX(Math.PI/2),s.add(N(new pe(o,G.black),-.08,.05,.02),N(new pe(o,G.black),.08,.05,.02)),s.add(N(new pe(new Pn(.16,.2,8,20),G.graphite),0,.33,0));const a=We(.035,.035,.012,r,20);a.name="guard:badge",a.rotation.x=Math.PI/2,a.userData.noShadow=!0,s.add(N(a,.06,.4,.158)),s.add(N(Nt(.165,G.white,32,20),0,.66,0));const l=new $n(.022,12,8);s.add(N(new pe(l,G.black),-.058,.67,.148),N(new pe(l,G.black),.058,.67,.148));const c=G.black.clone();c.clearcoat=.35,c.clearcoatRoughness=.55,s.add(N(We(.135,.15,.09,c,28),0,.81,-.01)),s.add(N(We(.152,.152,.03,G.green,28),0,.778,-.01));const u=We(.13,.13,.016,c,24);u.scale.z=.75,s.add(N(u,0,.77,.09));const f=new Pn(.045,.12,4,10);f.translate(0,-.09,0);const d=N(new ge,-.17,.42,0),h=N(new ge,.17,.42,0);d.name="guard:wave",h.name="guard:hand",d.add(new pe(f,G.graphite)),h.add(new pe(f,G.graphite)),s.add(d,h);const g=yi(.6,.6,.45);g.visible=!1,t.add(n,g),i.root.add(t);const v={root:t,body:n,dropH:2.2,squash:1,dust:{radius:.8,n:12},blob:g},p={stop:0,wave:0},m={},x={};function M(w){const b=w?1:0;i.calm()?p.stop=b:e.to(p,{stop:b},320,{owner:m,ease:Se.back(2)})}function _(w){Ja(i,v,w),e.cancel(m),e.cancel(x),p.stop=0,p.wave=0}return{faller:v,arrive(){_(!0),i.calm()||Qu(i,v,()=>i.fx.sparkle(_1,8))},rest:_,stop(){e.cancel(m),M(!0),e.after(u0,()=>M(!1),m)},wave(){e.cancel(x),p.wave=0,!i.calm()&&e.to(p,{wave:1},g1,{owner:x,onDone:()=>p.wave=0})},paint(w){h.rotation.z=.2+p.stop*2.55,h.rotation.x=-p.stop*.4,d.rotation.z=-.2-1.2*Math.sin(p.wave*Math.PI),s.scale.setScalar(1+.14*p.stop),s.rotation.x=-.08*p.stop;const b=p.stop>.5;r.emissive.copy(b?zt.red:w?zt.amber:zt.green),r.emissiveIntensity=b||w||p.wave>0?9:4}}}const x1=2.2,fd=.12;function M1(i,e){const{anim:t}=i,n=N(new ge,-.25,kr,.02);n.name="lamp",n.userData.pick="lamp",n.visible=!1,e.face.add(n),n.add(N(be(.36,.036,.13,.014,G.graphite),0,.018,0));const s=Jt(V.amber,0),r=new pe(new Pn(.042,.2,6,16),s);r.name="lamp:lens",r.rotation.z=Math.PI/2,r.userData.noShadow=!0,n.add(N(r,0,.078,0));for(const h of[-.156,.156])n.add(N(be(.032,.1,.1,.012,G.graphite),h,.068,0));const o=new Hi(new ri({map:gs(),color:new Xe(V.amber).multiplyScalar(1.4),transparent:!0,opacity:0,blending:Xn,depthWrite:!1}));o.scale.setScalar(.8),o.renderOrder=9,o.visible=!1,o.raycast=()=>{},n.add(N(o,0,.078,.03));const a=new Xe(V.amber).multiplyScalar(6),l=N(new Ya(V.amber,0,5,1.5),3.45,2,.45);l.name="light:amber",i.root.add(l);let c="off";const u={k:0},f={};function d(h){n.visible=h,n.position.y=kr,n.scale.setScalar(1),u.k=0}return{shown:()=>n.visible,look:()=>c,arrive(){t.cancel(f),d(!0),c==="off"&&(c="idle"),!i.calm()&&(n.scale.setScalar(.01),n.position.y=kr-fd,t.to({},{},520,{owner:f,ease:Se.back(2.2),onUpdate:h=>{n.scale.setScalar(Math.max(.01,h)),n.position.y=kr-fd*(1-h)},onDone:()=>{d(!0),i.fx.sparkle(i.root.worldToLocal(r.getWorldPosition(new D)),8,a),u.k=1,t.to(u,{k:0},700,{owner:f,ease:Se.outQ})}}))},rest(h,g){t.cancel(f),d(g),c=h},set(h){c=h,h!=="off"&&!n.visible&&d(!0)},nameAt(h){return r.getWorldPosition(h),h.y+=.12,h},pulsing:()=>c==="amber"&&!i.calm(),paint(h){const g=i.calm()?.5:h0(h),v=c==="amber";s.emissiveIntensity=c==="off"?0:v?5+7*g:x1+7*u.k,o.material.opacity=c==="off"?0:v?.3+.35*g:.14+.4*u.k,o.visible=o.material.opacity>.01,l.intensity=v&&n.visible?1.5+3*g:0}}}const dd=["spark","cloud"],sa=11,rc=9,S1=900,y1=3e4,pd=.032,w1=.012,b1=.1,ra=18,oc=[[3.12,1.12,.92],[3.3,1.12,.95],[3.46,.98,.98],[3.53,.7,1],[3.57,.3,1],[3.62,.05,.9]].map(([i,e,t])=>new D(i,e,t)),E1=4,Vs=new D(4.02,0,.12);function T1(){const a=-.24958124999999998,[l,c]=[Math.sin(pi.yaw),Math.cos(pi.yaw)],u=(f,d,h)=>new D(pi.x+f*c+h*l,pi.y+d,pi.z-f*l+h*c);return[u(a,.03,-1.02/2-.3),u(a,.100162*.8,-1.02/2-.15),u(a,.100162,-1.02/2-.06)]}class ac extends Kn{whole;from;to;constructor(e,t,n){super(),this.whole=e,this.from=t,this.to=n}getPoint(e,t=new D){return this.whole.getPoint(this.from+(this.to-this.from)*e,t)}}function oa(i){return i.transparent=!0,i.depthWrite=!0,i.forceSinglePass=!0,i}function A1(i){const{anim:e}=i,[t,n]=wt(256,4);n.fillStyle="#444444",n.fillRect(0,0,256,4);for(const C of[10,96,180]){const F=n.createLinearGradient(C,0,C+48,0);F.addColorStop(0,"rgba(255,255,255,0)"),F.addColorStop(.75,"rgba(255,255,255,1)"),F.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=F,n.fillRect(C,0,48,4)}const s=At(t,!1);s.wrapS=tr,s.repeat.set(7,1);const r=()=>oa(ct({color:V.g800,emissive:V.green,emissiveIntensity:sa,emissiveMap:s,roughness:.25,clearcoat:1,clearcoatRoughness:.1})),o={trunk:r(),spark:r(),cloud:r()},a=new Oa([...oc,new D(3.98,.035,.66),...T1()],!1,"centripetal"),l=new Oa([...oc,new D(3.84,.035,.5),Vs.clone().setY(.045)],!1,"centripetal"),c=C=>E1/(C.points.length-1),u={trunk:new ac(a,0,c(a)),spark:new ac(a,c(a),1),cloud:new ac(l,c(l),1)},f={trunk:u.trunk.getLength(),spark:u.spark.getLength(),cloud:u.cloud.getLength()},d=f.trunk+f.spark;function h(C,F){const $=f[C],Ae=new io(u[C],Math.round($/w1),pd,10,!1),ye=Ae.attributes.uv;for(let Fe=0;Fe<ye.count;Fe+=1)ye.setX(Fe,(F+ye.getX(Fe)*$)/d);const Ve=new pe(Ae,o[C]);return Ve.name=`fiber:${C}`,Ve.userData.noShadow=!0,Ve}const g=new qn({visible:!1});function v(C){const F=new io(C,Math.round(C.getLength()/.05),b1,10,!1),$=new pe(F,g);return $.userData.margin=!0,$.userData.noShadow=!0,$}const p=new ge;p.userData.pick="lane",i.root.add(p);const m=new ge,x=be(.1,.09,.09,.02,oa(G.chrome.clone()));x.position.copy(oc[0]),m.add(h("trunk",0),x,v(u.trunk));const M=new ge;M.name="lane:spark",M.add(h("spark",f.trunk),v(u.spark));const _=new ge;_.name="lane:cloud",_.add(h("cloud",f.trunk),v(u.cloud)),_.add(N(We(.022,.03,.5,oa(G.graphite.clone()),12),Vs.x,.25,Vs.z));const w=new pe(new Qt(.05,.014,8,24),oa(Jt(V.green,6)));w.rotation.x=Math.PI/2,w.userData.noShadow=!0,_.add(N(w,Vs.x,.5,Vs.z));const b=Vs.clone().setY(.52),S=new D(Gn.x,Gn.y-.36*Gn.s,Gn.z+.05),y=new ur(b,b.clone().lerp(S,.45).add(new D(-.25,.55,.2)),S),L=Array.from({length:ra},(C,F)=>y.getPointAt(.03+.94*F/(ra-1))),T=new Sp(new $n(pd,10,8),new qn({color:new Xe(V.green).multiplyScalar(1.3),transparent:!0,depthWrite:!1}),ra);T.userData.noShadow=!0,T.renderOrder=8,T.frustumCulled=!1,_.add(T,v(y)),p.add(m,M,_);const I={spark:M,cloud:_},k=[m,M,_].map(C=>C.children[0].geometry);for(const C of[m,M,_])C.visible=!1;const P={spark:{k:0},cloud:{k:0}},A={spark:!1,cloud:!1},O={spark:0,cloud:0},z={k:1,phase:0},H={},ne={spark:{},cloud:{}},q=new Mt,j=new Si,ie=new D,_e={spark:a.getPointAt(.5),cloud:l.getPointAt(.5)};function Re(C,F){M.visible=F&&C.spark,_.visible=F&&C.cloud,m.visible=M.visible||_.visible}function J(C){const F=(Ae,ye)=>{const Ve=k[Ae].index?.count??0;k[Ae].setDrawRange(0,Math.floor(Ve*Math.min(1,Math.max(0,ye))/6)*6)},$=Ae=>f.trunk/(f.trunk+Ae);F(0,C/$(M.visible?f.spark:f.cloud)),F(1,(C-$(f.spark))/(1-$(f.spark))),F(2,(C-$(f.cloud))/(1-$(f.cloud)))}function Y(){for(const C of k)C.setDrawRange(0,1/0)}function se(C,F){A[C]!==F&&(A[C]=F,O[C]=0,e.cancel(ne[C]),F?P[C].k=1:e.to(P[C],{k:0},S1,{owner:ne[C],ease:Se.io}))}return{body:p,nameAt:()=>M.visible?_e.spark:_.visible?_e.cloud:null,rest(C,F){e.cancel(H);for(const $ of dd)e.cancel(ne[$]),A[$]=!1,O[$]=0,P[$].k=0;Re(C,F),Y(),z.k=1},draw(C){e.cancel(H),Re(C,!0),Y(),z.k=1,!(i.calm()||!m.visible)&&(J(0),z.k=0,e.to({},{},900,{owner:H,ease:Se.io,onUpdate:J,onDone:()=>{Y(),e.to(z,{k:1},500,{owner:H,ease:Se.outC})}}))},think:se,update(C){let F=!1;for(const Ae of dd)A[Ae]&&(O[Ae]+=C,O[Ae]>y1?se(Ae,!1):I[Ae].visible&&(F=!0));const $=Math.max(P.spark.k,P.cloud.k);return $<=0||!m.visible||i.calm()?!1:(s.offset.x-=C/1e3*($>.5?.9:.35),z.phase+=C/1e3*(P.cloud.k>.3?10:4.5),F)},paint(){o.spark.emissiveIntensity=sa+rc*P.spark.k,o.cloud.emissiveIntensity=sa+rc*P.cloud.k,o.trunk.emissiveIntensity=sa+rc*Math.max(P.spark.k,P.cloud.k);for(let C=0;C<ra;C+=1){const F=z.k*(.72+.28*Math.sin(z.phase-C*.7));q.compose(L[C],j,ie.setScalar(Math.max(1e-4,F))),T.setMatrixAt(C,q)}T.instanceMatrix.needsUpdate=!0}}}const R1=-.25-mt.w/2-.16,C1=mt.cy+.72,P1=.24,L1=.31,_u=7,md=_u*3,gd=.1,I1=.9,lc=260,cc=8.5,D1=600;function _d(i){return{x:R1-Math.floor(i/_u)*L1,y:C1-i%_u*P1}}const is=i=>`${i.host}:${i.port}`;function N1(i,e,t){const{anim:n}=i,s=Jt(V.green,cc),r=yt({color:V.white,emissive:V.white,emissiveIntensity:1.6,roughness:.4});let o=[],a=[];const l=new Set;let c=!1,u=_i.gap;const f={k:0},d={},h={};function g(y){const L=is(y),T=new ge;T.name=`plate:${L}`,T.userData.plate=y;const I=be(.31,.22,.04,.03,r);I.name="rim",I.userData.noShadow=!0,I.visible=y.mine,T.add(N(I,0,0,-.002)),T.add(be(.27,.18,.05,.022,G.soft));const k=Nt(.026,s,12,8);return k.name=`plate:${L}:led`,k.userData.noShadow=!0,T.add(N(k,-.085,0,.03)),T.add(N(be(.11,.03,.012,.006,G.graphite),.035,.03,.026),N(be(.08,.03,.012,.006,G.graphite),.02,-.028,.026)),e.add(T),Jp(T),{key:L,plate:y,group:T,rim:I}}function v(y){n.release(y),l.delete(y),e.remove(y.group),y.group.traverse(L=>L.geometry?.dispose())}function p(y){o.forEach((L,T)=>{const{x:I,y:k}=_d(T);n.cancel(L),L.group.rotation.z=0,L.group.scale.setScalar(1),y?n.to(L.group.position,{x:I,y:k},lc,{owner:L,ease:Se.io}):L.group.position.set(I,k,gd)})}function m(y){n.cancel(h),f.k=y,n.to(f,{k:cc},D1,{owner:h,ease:Se.outQ})}function x(y){const L=g(y),{x:T,y:I}=_d(o.length);o.push(L);const{group:k}=L;k.position.set(T,I,gd),!i.calm()&&(k.position.y=I+I1,n.to(k.position,{y:I},380,{owner:L,ease:Se.inQ,onDone:()=>{i.fx.sparkle(i.root.worldToLocal(k.getWorldPosition(k.position.clone())),8),m(22),n.to({},{},800,{owner:L,onUpdate:(P,A)=>k.rotation.z=.3*Math.exp(-4*A)*Math.sin(A*16),onDone:()=>k.rotation.z=0})}}))}const M=y=>!t("sandbox")||y.piece!==void 0&&!t(y.piece);function _(){if(o.length>=md)return!1;const y=a.findIndex(L=>!M(L));return y<0?!1:(x(a.splice(y,1)[0]),!0)}function w(y){n.cancel(d),c=!0,n.after(y,()=>{c=!1,_()&&w(u)},d)}function b(){for(n.cancel(d),c=!1;_(););}const S=y=>o.find(L=>L.key===y);return{add(y){const L=is(y),T=S(L);if(T!==void 0){T.plate.mine=y.mine,T.plate.piece=y.piece,T.rim.visible=y.mine;return}const I=a.find(k=>is(k)===L);I===void 0?a.push({...y}):(I.mine=y.mine,I.piece=y.piece),!M(y)&&(i.calm()?b():c||w(0))},remove(y,L){const T=is({host:y,port:L});a=a.filter(P=>is(P)!==T);const I=S(T);if(I===void 0)return;o=o.filter(P=>P!==I);const k=i.calm();k?v(I):(n.cancel(I),l.add(I),n.to({},{},lc,{owner:I,ease:Se.inQ,onUpdate:P=>I.group.scale.setScalar(Math.max(.01,1-P)),onDone:()=>v(I)})),p(!k),k?b():!c&&a.some(P=>!M(P))&&w(lc)},lay(y){n.cancel(d),n.cancel(h);for(const L of[...o,...l])v(L);o=[],a=[],c=!1,u=_i.gap,f.k=0;for(const L of y){const T=is(L);S(T)!==void 0||a.some(I=>is(I)===T)||(!M(L)&&o.length<md?o.push(g({...L})):a.push({...L}))}p(!1)},hold(y,L){u=L,i.calm()?b():w(y)},flare:m,paint(y){s.emissiveIntensity=Math.max(f.k,cc+10*y)},anchors(y,L,T){for(const I of o)y.plates[I.key]=L(I.group.getWorldPosition(T))}}}const U1=new D(0,2.65,0),O1=new D(-6/2,Gt.y+Gt.h+.75,Gt.d/2),F1=new D(Rn.x,Rn.y+1.2,Rn.z),k1=26,vd=.11,B1=[-1,1].flatMap(i=>[mt.cy-mt.h/2-vd,kr].map(e=>new D(Gt.w/2,Gt.y+e,mt.z+i*(mt.w/2+vd)))),uc={half:.24,tall:.9},z1=[-1,1].flatMap(i=>[-1,1].flatMap(e=>[0,uc.tall].map(t=>new D(Rn.x+i*uc.half,Rn.y+t,Rn.z+e*uc.half))));function xd(i){if(!i.some(n=>n.visible))return;const e=i.map(n=>n.x),t=i.map(n=>n.y);return{l:Math.min(...e),t:Math.min(...t),r:Math.max(...e),b:Math.max(...t)}}function G1(i){const e=new ge;e.position.y=$r,i.scene.add(e);const t=Fw(i.tweens),n={root:e,anim:t,fx:new Ku(e),calm:()=>i.reducedMotion()},s=d0(i.tweens),r=m1(n,i.scene.environment),o=o1(n),a=v1(n),l=p1(n,r),c=M1(n,r),u=new Set,f=N1(n,l.group,C=>u.has(C)),d=A1(n);let h={spark:!1,cloud:!1},g=null;const v=new Map,p=new Set;let m=!1,x=!0,M=null,_=0,w=!1,b=0;const S={},y={};function L(C){C===null&&!w||(w=C!==null,i.onBeat(C))}function T(C){r.rest(C),l.rest(C),a.rest(C),o.rest(C)}function I(){t.cancel(S),m=!1,x=!0,M=null,_=0,L(null)}function k(){m||u.has("sandbox")||(m=!0,x=!1,L(na(0)),r.arrive(),t.after(Xr,()=>{L(na(1)),l.arrive(),a.arrive()},S),t.after(Xr*2,()=>{L(na(2)),o.arrive()},S),t.after(Xr*mu,()=>L(na(mu)),S),t.after(Uw,()=>{x=!0,L(null)},S))}function P(C){switch(C){case"applying":k();break;case"in":if(u.has("sandbox"))break;u.add("sandbox"),m?m=!1:x&&T(!0),f.hold(0,_i.gap);break;case"failed":I(),u.delete("sandbox"),n.fx.clear(),T(!1);break}}function A(){l.flick(),a.faller.body.visible&&a.wave(),l.present()&&f.flare(k1)}function O(C){const F=()=>{A(),o.record(hs)},$=s.taken();if(C===void 0||C<=0||n.calm()){F();return}if($===null)return;const Ae={};p.add(Ae),i.tweens.after(C,()=>{p.delete(Ae),$?.lost!==!0&&F()},Ae)}function z(){l.deny(),a.faller.body.visible&&a.stop(),o.record(hs)}function H(C,F){if(v.has(C))return;if(F===void 0||F<=0||n.calm()){z();return}const $={};v.set(C,$),i.tweens.after(F,()=>{v.delete(C),z()},$)}function ne(){for(const C of[...v.values(),...p])i.tweens.cancel(C);v.clear(),p.clear()}function q(C){if(!u.has(C))switch(u.add(C),C){case"inference":n.calm()?d.draw(h):t.after(_i.lanes,()=>d.draw(h),y),f.hold(_i.plates,_i.gap);break;case"tools":f.hold(gu.first,gu.gap);break;case"provider":t.after(l0.flick,()=>{n.calm()||n.fx.sparkle(hs,8),A()},y);break;case"approvals":c.arrive();break}}function j(C){(C.built!==g||C.homes.spark!==h.spark||C.homes.cloud!==h.cloud)&&ne(),g=C.built,t.stopAll(),n.fx.clear(),I(),h={...C.homes},u.clear();for(const $ of C.pieces)u.add($);T(u.has("sandbox")),c.rest(C.lamp,u.has("approvals")||C.lamp!=="off"),d.rest(h,u.has("inference")),f.lay(C.plates)}function ie(C){switch(C.kind){case"boothSync":j(C.state);break;case"piece":C.piece==="sandbox"?P(C.state):C.state==="in"&&q(C.piece);break;case"plate":f.add({host:C.host,port:C.port,mine:C.mine,piece:C.piece});break;case"unplate":f.remove(C.host,C.port);break;case"lamp":c.set(C.look);break;case"flick":O(C.arrives);break;case"denyAtDoor":H(`${C.host}:${C.port}`,C.arrives);break;case"appear":C.object!=="switchyard"&&(h={...h,[C.object]:!0});break;case"think":d.think(C.lane,C.on);break}}function _e(C){const F=Math.max(r.glow(),_),$=c.look()==="amber";r.paint(F),l.paint(C,F,$),c.paint(C),a.paint($),o.paint(),f.paint(F),d.paint()}const Re=new D,J=C=>{for(let F=C;F!==null&&F!==e;F=F.parent)if(!F.visible)return!1;return!0},Y=[r.faller.body,o.faller.body,a.faller.body,d.body],se=C=>{for(let F=C;F!==null&&F!==e;F=F.parent){if(F.userData.plate!==void 0)return{plate:F.userData.plate};if(F.userData.pick!==void 0)return{id:F.userData.pick}}return null};return _e(0),{apply:ie,update(C,F){b=C;let $=n.fx.update(C);if(m&&x){M??=C;const Ae=(C-M)%ia.every/ia.ms;n.calm()?_=ia.peak/2:(_=Ae<1?ia.peak*Math.sin(Ae*Math.PI):0,$=!0)}else M=null,_=0;return l.update(C,c.look()==="amber")&&($=!0),c.pulsing()&&($=!0),d.update(F)&&($=!0),_e(C),$},anchors(C,F){const $=Fe=>F(Re.copy(Fe).setY(Fe.y+$r)),Ae=C.outlines??={};if(r.faller.body.visible&&(C.objects.glass=$(U1)),o.faller.body.visible&&(C.objects.camera=$(O1)),a.faller.body.visible&&(C.objects.guard=$(F1),Ae.guard=xd(z1.map($))),!r.faller.body.visible||!l.present())return;C.objects.door=$(l1),C.door=$(c1);const ye=d.nameAt();ye!==null&&(C.objects.lane=$(ye));const Ve=B1.map($);c.shown()&&(C.objects.lamp=F(c.nameAt(Re)),Ve.push(C.objects.lamp)),Ae.door=xd(Ve),f.anchors(C,F,Re)},pick(C){let F=null,$=null;for(const Ae of C.intersectObjects(Y,!0)){const ye=Ae.object;if(ye.userData.noPick||!J(ye))continue;const Ve=se(ye);if(Ve!==null){if("plate"in Ve){const{host:Fe,port:oe}=Ve.plate;return{kind:"plate",host:Fe,port:oe,distance:Ae.distance}}if(Ve.id==="glass")F??=Ae.distance;else if(ye.userData.margin)$??=Ae.distance;else return{kind:"object",id:Ve.id,distance:Ae.distance}}}return $!==null?{kind:"object",id:"lane",distance:$}:F===null?null:{kind:"object",id:"glass",distance:F}},setQuality(C){r.setQuality(C)},settle(){n.fx.clear(),_e(b)},dispose(){ne(),t.stopAll(),I(),n.fx.clear(),i.scene.remove(e),oo(e),r.dispose()}}}const vu=1.4,H1=Math.max(240,430*Math.sqrt(vu/.9)),V1=780,W1=.24,X1=160,q1=320,Y1=240;function $1(){const i=new pe(new Xa(.9,1,72),new qn({color:new Xe(V.green).multiplyScalar(1.6),transparent:!0,opacity:.95,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));return i.rotation.x=-Math.PI/2,i.visible=!1,i.renderOrder=6,i.userData.noShadow=!0,i}function K1(i,e,t){i.visible=!0,i.position.set(e.x,Zd(e.x,e.z)+.012,e.z),i.scale.setScalar(t)}class Z1{body;tweens;up={fall:0,hold:0};falling={};holding={};constructor(e,t){this.body=e,this.tweens=t}drop(e){const{body:t,tweens:n,up:s}=this;n.cancel(this.falling),s.fall=vu,t.scale.set(1,1,1),this.place(),n.to({},{},H1,{owner:this.falling,ease:Se.inQ,onUpdate:r=>{s.fall=vu*(1-r),t.scale.set(1-.04*r,1+.08*r,1-.04*r),this.place()},onDone:()=>{e(),n.to({},{},V1,{owner:this.falling,onUpdate:r=>{const o=.18*Math.exp(-5.5*r)*Math.cos(3.4*Math.PI*r);t.scale.set(1+o*.6,1-o,1+o*.6),s.fall=r>.1&&r<.42?.1*Math.sin(Math.PI*(r-.1)/.32):0,this.place()},onDone:()=>{t.scale.set(1,1,1),s.fall=0,this.place()}})}})}lift(e){this.hold(W1,e?0:X1,Se.outC)}setDown(e){this.hold(0,e?0:q1,Se.io)}leave(e){const{body:t,tweens:n}=this;this.rest(),n.to({},{},Y1,{owner:this.falling,ease:Se.inQ,onUpdate:s=>t.scale.setScalar(Math.max(.001,1-s)),onDone:e})}rest(){this.tweens.cancel(this.falling),this.tweens.cancel(this.holding),this.up.fall=0,this.up.hold=0,this.body.scale.set(1,1,1),this.place()}hold(e,t,n){if(this.tweens.cancel(this.holding),t===0){this.up.hold=e,this.place();return}this.tweens.to(this.up,{hold:e},t,{owner:this.holding,ease:n,onUpdate:()=>this.place()})}place(){this.body.position.y=this.up.fall+this.up.hold}}const Md=-(Math.PI+.85),J1=620,Q1=300,j1=1400,Sd=.5,yd=[.154,.086],yn={w:256,h:232},wd=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];function eb(i){const e=i.split(`
`),t=/^(\w+) (\d{4})-(\d{2})-(\d{2}):/.exec(e[0]);if(t===null)return null;const n=[];for(const s of e.slice(1)){const r=/^- (\d{1,2}:\d{2})-\d{1,2}:\d{2} (.+?)(?: \([^)]*\))? \[id: ([^\]]+)\]\s*$/.exec(s);r!==null&&n.push({start:r[1],title:r[2],id:r[3]})}return{weekday:t[1],y:+t[2],mo:+t[3],d:+t[4],meetings:n}}const tb=i=>i.replace(/^0(\d):/,"$1:");function nb(i){const e=new ge,[t,n]=wt(yn.w,yn.h),[s,r]=wt(yn.w,yn.h),o=At(t),a=At(s);e.add(N(be(.46,.44,.36,.09,G.white,5),0,.22,0)),e.add(N(be(.5,.035,.4,.016,G.graphite),0,.0175,0));const l=N(new ge,0,.44,0);e.add(l),l.add(N(be(.48,.055,.28,.022,G.graphite),0,.0275,0));const c=N(new ge,0,.055,.04);c.rotation.x=-.22,l.add(c),c.add(N(be(.46,.44,.05,.035,G.white,4),0,.22,-.03)),c.add(N(be(.48,.07,.08,.03,G.green),0,.452,-.02));for(const L of[-.14,0,.14]){const T=new pe(new Qt(.028,.008,8,18),G.chrome);T.rotation.y=Math.PI/2,c.add(N(T,L,.49,0))}const u=new pe(new Ct(.42,.38),yt({map:a,roughness:.7}));u.userData.noShadow=!0,c.add(N(u,0,.23,-.0035));const[f,d]=wt(256,64);d.fillStyle="rgba(244,67,54,.25)",d.beginPath(),d.roundRect(4,4,248,56,14),d.fill(),d.strokeStyle=V.red,d.lineWidth=7,d.stroke();const h=new pe(new Ct(.4,.085),new qn({map:At(f),transparent:!0,opacity:0,depthWrite:!1,color:new Xe(1.3,1.3,1.3)}));h.userData.noShadow=!0,h.renderOrder=3,c.add(N(h,0,yd[0],0));const g=N(new ge,0,.44,.024);c.add(g);const v=new pe(new Ct(.42,.38),yt({map:o,roughness:.7}));v.userData.noShadow=!0,g.add(N(v,0,-.205,0));const p=new pe(new Ct(.42,.38),yt({color:V.ne6,roughness:.8}));p.rotation.y=Math.PI,p.userData.noShadow=!0,g.add(N(p,0,-.205,-.002));function m(L,T){L.fillStyle=V.white,L.fillRect(0,0,yn.w,yn.h),L.fillStyle=V.green,L.fillRect(0,0,yn.w,54),L.fillStyle=V.black,L.font=`800 30px ${Zt}`,L.textAlign="center",L.fillText(T,yn.w/2,38),L.textAlign="left"}function x(L){const T=n;m(T,wd[L.getMonth()]),T.textAlign="center",T.fillStyle=V.n11,T.font=`800 132px ${Zt}`,T.fillText(String(L.getDate()),yn.w/2,182),T.fillStyle=V.n88,T.font=`600 24px ${Zt}`,T.fillText(L.toLocaleDateString("en-US",{weekday:"long"}),yn.w/2,216),T.textAlign="left",o.needsUpdate=!0}function M(L,T){const I=r,k=L.meetings.findIndex(z=>z.id===T),P=k>1?[L.meetings[0],L.meetings[k]]:L.meetings.slice(0,2);m(I,wd[L.mo-1]??""),I.fillStyle=V.n11,I.font=`800 66px ${Zt}`;const A=String(L.d);I.fillText(A,18,124);const O=18+I.measureText(A).width+14;return I.fillStyle=V.n88,I.font=`600 23px ${Zt}`,I.fillText(ao(I,L.weekday,yn.w-O-10),O,116),P.forEach((z,H)=>{I.fillStyle=H===0?V.green:V.ne6,I.beginPath(),I.roundRect(12,H===0?142:188,232,H===0?38:32,10),I.fill(),I.fillStyle=H===0?V.black:V.n44,I.font=H===0?`800 23px ${Zt}`:`600 20px ${Zt}`,I.fillText(ao(I,`${tb(z.start)} ${z.title}`,208),24,H===0?169:211)}),P.length===0&&(I.fillStyle=V.ne6,I.beginPath(),I.roundRect(12,142,232,38,10),I.fill(),I.fillStyle=V.n44,I.font=`600 20px ${Zt}`,I.fillText("no meetings",24,168)),a.needsUpdate=!0,P.findIndex(z=>z.id===T)}let _=null,w=null;const b=new D(0,1.22,0);function S(L){_=L,w=null,i.tweens.cancel(g),i.tweens.cancel(h),h.material.opacity=0,x(new Date(L.y,L.mo-1,L.d-1));const T=()=>M(L,w);if(i.calm()){T(),g.rotation.x=Md;return}i.sparkle(e,b,8);const I=()=>{T(),i.tweens.to(g.rotation,{x:Md},J1,{owner:g,ease:Se.io})};g.rotation.x===0?I():i.tweens.to(g.rotation,{x:0},Q1,{owner:g,ease:Se.io,onDone:I})}function y(L){w=L;const T=_===null?-1:M(_,L);if(h.position.y=yd[T===1?1:0],i.tweens.cancel(h),i.calm()){h.material.opacity=Sd;return}i.tweens.to({},{},j1,{owner:h,onUpdate:I=>{h.material.opacity=I<.15?I/.15:1-Math.max(0,(I-.7)/.3)*(1-Sd)}})}return x(new Date),r.fillStyle=V.white,r.fillRect(0,0,yn.w,yn.h),{group:e,top:b,face:c,flip:g,mark:h,use(){},result(L){if(L.kind!=="calendar")return;if(L.refused){y(L.event??null);return}const T=eb(L.day);T!==null&&S(T)},idle(){},clear(){i.tweens.cancel(g),i.tweens.cancel(h),g.rotation.x=0,h.material.opacity=0,_=null,w=null,x(new Date)}}}const Bt={w:500,h:360},ib=1500,bd=[[.4,V.g400],[.64,V.green],[.9,V.g600]],ss={y:.98,w:.56,h:.42},hc={x:.24,d:.3};function sb(i){const e=new ge,[t,n]=wt(Bt.w,Bt.h),[s,r]=wt(Bt.w,Bt.h),o=At(t);for(const m of[-1,1]){const x=m*hc.x;e.add(N(be(.04,.03,hc.d,.012,G.graphite),x,.075,0));for(const M of[-1,1]){const _=We(.03,.03,.024,G.rubber,18);_.rotation.z=Math.PI/2,e.add(N(_,x,.03,M*(hc.d/2-.035)))}e.add(N(We(.013,.013,1.13,G.chrome,12),x,.655,-.012))}const a=N(new ge,0,ss.y,.012);e.add(a),a.add(be(ss.w,ss.h,.022,.012,G.graphite)),a.add(N(be(ss.w-.03,ss.h-.03,.02,.008,G.white),0,0,.006));const l=new pe(new Ct(ss.w-.06,ss.h-.06),yt({map:o,roughness:.7}));l.userData.noShadow=!0,a.add(N(l,0,0,.0165)),a.add(N(be(.36,.016,.05,.006,G.graphite),0,-.42/2-.004,.03));for(const[m,x]of[[.07,G.green],[-.05,G.dark]]){const M=We(.009,.009,.085,x,12);M.rotation.z=Math.PI/2,M.userData.noShadow=!0,a.add(N(M,m,-.42/2+.013,.036))}let c="bars",u=0,f=0,d=!1;function h(){i.tweens.cancel(l),c="bars",u=0,rb(n,o)}function g(){i.tweens.cancel(l),c="clean",u=0,xu(n),o.needsUpdate=!0}function v(m){const x=Math.round(m*400)/400;u=x,xu(n);const M=Bt.w*x;x>0&&n.drawImage(s,0,0,M,Bt.h,0,0,M,Bt.h),x<1&&(n.fillStyle=V.green,n.fillRect(Math.max(0,M-4),12,8,Bt.h-24)),o.needsUpdate=!0}function p(m){r.fillStyle=V.white,r.fillRect(0,0,Bt.w,Bt.h);const x=Math.min(Bt.w/m.width,Bt.h/m.height),[M,_]=[m.width*x,m.height*x];if(r.drawImage(m,(Bt.w-M)/2,(Bt.h-_)/2,M,_),i.tweens.cancel(l),c="chart",i.calm()){v(1);return}i.sparkle(a,new D(0,0,.05),12),v(0),i.tweens.to({},{},ib,{owner:l,ease:Se.io,onUpdate:w=>v(w)})}return h(),{group:e,top:new D(0,1.3,0),board:a,showing:()=>c,drawn:()=>u,use(){f+=1,d=!1,g()},result(m){if(m.kind!=="picture"||m.where!=="chart")return;const x=++f;d=!0,Za(m.url).then(M=>{if(x===f){if(d=!1,M===null){c==="clean"&&(h(),i.wake());return}p(M),i.wake()}})},idle(){c==="clean"&&!d&&h()},clear(){f+=1,d=!1,h()}}}function xu(i){i.fillStyle=V.white,i.fillRect(0,0,Bt.w,Bt.h),i.strokeStyle=V.ne6,i.lineWidth=3,i.strokeRect(10,10,Bt.w-20,Bt.h-20)}function rb(i,e){xu(i);const[t,n,s,r]=[70,Bt.w-70,50,Bt.h-62],[o,a]=[(n-t)/(bd.length*2-1),r-s];bd.forEach(([l,c],u)=>{i.fillStyle=c,i.fillRect(t+u*2*o,r-l*a,o,l*a)}),i.strokeStyle=V.n66,i.lineWidth=8,i.lineCap="round",i.beginPath(),i.moveTo(t-26,r+4),i.lineTo(n+26,r+4),i.stroke(),e.needsUpdate=!0}const $t={w:512,h:416},aa=8,ob=1800;function ab(i){const e=new ge,[t,n]=wt($t.w,$t.h),[s,r]=wt($t.w,$t.h),o=At(t),a=new D(0,1.26,-.04),l=[];for(const[x,M]of[[-.31,.15],[.31,.15],[0,-.34]]){const _=new D(x,.02,M),w=a.clone().sub(_),b=new oi(.021,.026,w.length(),12);b.applyQuaternion(new Si().setFromUnitVectors(new D(0,1,0),w.clone().normalize()));const S=_.clone().add(a).multiplyScalar(.5);b.translate(S.x,S.y,S.z);const y=new $n(.032,12,8);y.translate(_.x,.03,_.z),l.push(b,y)}e.add(new pe(Wn(l),G.white)),e.add(N(Nt(.045,G.green,18,12),0,1.29,-.04)),e.add(N(be(.7,.05,.13,.022,G.green),0,.47,.115));const c=N(new ge,0,.495,.14);c.rotation.x=-.15,e.add(c),c.add(N(be(.66,.54,.035,.02,G.white),0,.27,-.005));const u=new pe(new Ct(.6,.487),yt({map:o,roughness:.85}));u.userData.noShadow=!0,c.add(N(u,0,.27,.0135)),c.add(N(be(.13,.06,.08,.022,G.graphite),0,.555,-.012));const f=N(new ge,.36,.05,.24);f.rotation.set(-1.25,.5,0),e.add(f),f.add(be(.16,.11,.014,.04,G.white));for(const[x,M,_]of[[-.04,.02,G.green],[.02,.03,G.graphite],[.04,-.02,G.green6]]){const w=We(.018,.018,.012,_,12);w.rotation.x=Math.PI/2,f.add(N(w,x,M,.01))}let d=-1,h=0;function g(x){const M=Math.round(x*400)/400;if(M!==d){if(d=M,n.fillStyle=V.white,n.fillRect(0,0,$t.w,$t.h),M>0){const _=$t.h/aa,w=Math.min(aa-1,Math.floor(M*aa)),b=M*aa-w,S=w%2===1;n.save(),n.beginPath(),n.rect(0,0,$t.w,w*_),n.rect(S?$t.w*(1-b):0,w*_,$t.w*b,_+1),n.clip(),n.drawImage(s,0,0),n.restore(),M<1&&(n.fillStyle=V.green,n.beginPath(),n.arc(S?$t.w*(1-b):$t.w*b,w*_+_/2,13,0,7),n.fill())}else n.strokeStyle=V.ne6,n.lineWidth=3,n.strokeRect(14,14,484,388);o.needsUpdate=!0}}const v=()=>{r.fillStyle=V.white,r.fillRect(0,0,$t.w,$t.h)};function p(){i.tweens.cancel(u),g(0)}function m(x){v();const M=Math.min($t.w/x.width,$t.h/x.height),[_,w]=[x.width*M,x.height*M];if(r.drawImage(x,($t.w-_)/2,($t.h-w)/2,_,w),i.tweens.cancel(u),d=-1,i.calm()){g(1);return}i.sparkle(c,new D(0,.27,.05),12),g(0),i.tweens.to({},{},ob,{owner:u,ease:Se.io,onUpdate:b=>g(b)})}return v(),g(0),{group:e,top:new D(0,1.5,0),canvas:c,painted:()=>Math.max(0,d),use(){h+=1,p()},result(x){if(x.kind!=="picture"||x.where!=="easel")return;const M=++h;Za(x.url).then(_=>{M!==h||_===null||(m(_),i.wake())})},idle(){},clear(){h+=1,v(),p()}}}const lb=500,Ed=700,cb=6,la={mid:.8,swing:.2,rate:8},ub=new Xe(V.white),hb=new Xe(V.g200),fb=.6,db=.845,rs={w:.44,h:.03,d:.32},Ni={w:.4,h:.014,d:.28},Ui={w:.18,h:.03,d:.24},pb=.14,mb=[[.12,-.06],[.085,-.015],[.105,.03]],gb=.025;function _b(i){const e=new ge,t=ct({color:V.white,roughness:.6,clearcoat:.2,clearcoatRoughness:.6,emissive:V.green,emissiveIntensity:0}),n=yt({color:V.green,roughness:.5,emissive:V.green,emissiveIntensity:.5});e.add(N(We(.2,.23,.045,G.graphite,36),0,.0225,0)),e.add(N(We(.03,.038,.76,G.white,16),0,.425,0)),e.add(N(Nt(.042,G.chrome,16,12),0,.8,0));const s=N(new ge,0,db,0);s.rotation.x=fb,e.add(s),s.add(be(rs.w,rs.h,rs.d,.012,G.graphite)),s.add(N(be(.1,.05,.1,.02,G.graphite),0,-.035,0));const r={h:.03,d:.024};s.add(N(be(Ni.w,r.h,r.d,.008,G.graphite),0,(rs.h+r.h)/2,(rs.d-r.d)/2));const o=N(new ge,0,rs.h/2,(rs.d-Ni.d)/2-r.d);s.add(o),o.add(N(be(Ni.w,Ni.h,Ni.d,.006,G.green),0,Ni.h/2,0));const a=g=>{const v=N(new ge,g*Ui.w,Ni.h,0);return v.rotation.z=g*pb,v.add(N(be(Ui.w,Ui.h,Ui.d,.005,t),-g*Ui.w/2,Ui.h/2,0)),o.add(v),v},l=a(-1);a(1);const c=be(.024,.008,Ui.d+.016,.003,G.green);o.add(N(c,0,Ni.h+.006,.008));const u=N(new ge,0,Ui.h+.002,0);u.visible=!1,l.add(u);for(const[g,v]of mb){const p=be(g,.004,.016,.0018,n);p.userData.noShadow=!0,u.add(N(p,gb+g/2,0,v))}let f=0;const d=()=>{const g=i.calm()?la.mid:la.mid+la.swing*Math.sin(f/1e3*la.rate);t.emissiveIntensity=h.k*cb*g,t.color.lerpColors(ub,hb,h.k)},h=Ms(i,d);return{group:e,top:new D(0,1.05,0),pages:t,book:o,lines:u,ink:n,use(){u.visible=!1,h.to(1,lb,Se.outC)},result(g){g.kind==="search"&&(h.up&&(u.visible=!0,i.sparkle(o,new D(0,.06,0),10)),h.to(0,Ed,Se.io))},idle(){h.to(0,Ed,Se.io)},clear(){u.visible=!1,h.reset()},update(g){return f=g,d(),h.k>0&&!i.calm()}}}const vb=500,Td=700,xb=5,ca={mid:.8,swing:.2,rate:8};function Mb(i){const e=new ge,t=ct({color:V.white,roughness:.04,transparent:!0,opacity:.3,clearcoat:1,clearcoatRoughness:.03,emissive:V.green,emissiveIntensity:0,depthWrite:!1,side:_n,envMapIntensity:1.6});e.add(N(We(.2,.23,.045,G.graphite,36),0,.0225,0)),e.add(N(We(.024,.03,.6,G.white,16),0,.33,-.05)),e.add(N(Nt(.04,G.chrome,16,12),0,.64,-.05));const n=N(new ge,0,.9,-.03);n.rotation.x=-.2,e.add(n),n.add(new pe(new Qt(.25,.042,16,60),G.white)),n.add(N(new pe(new Qt(.212,.012,8,60),G.green),0,0,.014));const s=new pe(new cr(.212,56),t);s.renderOrder=3,s.userData.noShadow=!0,n.add(s);const r=new pe(new Xa(.12,.15,32,1,1.9,.9),new qn({color:V.white,transparent:!0,opacity:.55,depthWrite:!1}));r.userData.noShadow=!0,r.renderOrder=4,n.add(N(r,0,0,.004));const o=new ge;o.rotation.z=.8,n.add(o),o.add(N(We(.032,.032,.1,G.white,16),0,-.33,0)),o.add(N(We(.046,.04,.26,G.green,20),0,-.5,0)),o.add(N(Nt(.046,G.green,16,12),0,-.63,0));let a=0;const l=()=>{const u=i.calm()?ca.mid:ca.mid+ca.swing*Math.sin(a/1e3*ca.rate);t.emissiveIntensity=c.k*xb*u},c=Ms(i,l);return{group:e,top:new D(0,1.3,0),lens:t,aim:n,use(){c.to(1,vb,Se.outC)},result(u){u.kind==="search"&&(c.up&&i.sparkle(n,new D(0,0,.1),10),c.to(0,Td,Se.io))},idle(){c.to(0,Td,Se.io)},clear(){c.reset()},update(u){return a=u,l(),c.k>0&&!i.calm()}}}const Sb=1,yb=240,wb=620,bb=300,Ad=-Math.PI/2,Eb=520;function Rd(i,e){const t=new mo;return t.moveTo(-i,0),t.lineTo(i,0),t.lineTo(i,e),t.absarc(0,e,i,0,Math.PI,!1),t.lineTo(-i,0),t}function Tb(i){const e=new ge;e.add(N(We(.15,.17,.04,G.graphite,28),0,.02,0)),e.add(N(be(.09,.5,.09,.03,G.graphite),0,.29,-.02));const t=.14,n=new Yn(Rd(t,.1),{depth:.42,bevelEnabled:!0,bevelThickness:.03,bevelSize:.03,bevelSegments:4,curveSegments:24});n.translate(0,0,-.21);const s=ct({color:V.white,roughness:.4,clearcoat:.35,clearcoatRoughness:.55});e.add(N(new pe(n,s),0,.54,-.02)),e.add(N(be(.36,.035,.3,.014,G.graphite),0,.525,-.02));const r=N(new ge,0,.54,.225);e.add(r);const o=new Yn(Rd(.12,.09),{depth:.025,bevelEnabled:!0,bevelThickness:.01,bevelSize:.012,bevelSegments:3,curveSegments:20});r.add(N(new pe(o,G.green),0,.012,0)),r.add(N(Nt(.022,G.chrome,14,10),0,.16,.05));const a=N(new ge,t+.045,.66,-.12);e.add(a);const l=We(.022,.022,.03,G.graphite,14);l.rotation.z=Math.PI/2,a.add(l),a.add(N(be(.016,.022,.26,.008,G.graphite),0,0,.13)),a.add(N(be(.018,.1,.12,.03,G.green),0,.055,.2));const c=new D(0,1.08,0);return{group:e,top:c,door:r,flag:a,use(){i.calm()||(i.tweens.cancel(r),i.tweens.to(r.rotation,{x:Sb},yb,{owner:r,ease:Se.outC}),i.tweens.to(r.rotation,{x:0},bb,{owner:r,ease:Se.io,delay:wb}))},result(u){u.kind==="sent"&&(i.tweens.cancel(a),i.sparkle(e,c,10),i.calm()?a.rotation.x=Ad:i.tweens.to(a.rotation,{x:Ad},Eb,{owner:a,ease:Se.back(2.6)}))},idle(){},clear(){i.tweens.cancel(r),i.tweens.cancel(a),r.rotation.x=0,a.rotation.x=0}}}const Ab=500,Cd=700,Rb=6,ua={mid:.8,swing:.2,rate:8},Dn={w:.56,d:.26,shelves:[.2,.52],from:.09,to:.8},fc=.03,dc=.17,Cb=.004,pc=[[.05,.2,G.green],[.04,.17,G.white],[.06,.22,G.graphite],[.05,.21,G.green],[.045,.18,G.soft],[.05,.2,G.green6],[.04,.16,G.white],[.055,.21,G.graphite],[.05,.19,G.green]],Pb=[[.055,.2,G.white],[.05,.18,G.green6],[.04,.21,G.green],[.06,.19,G.graphite],[.045,.17,G.white],[.05,.2,G.green],[.05,.16,G.soft],[.06,.21,G.green6]],ha=3,Lb=.42,Ib=420;function Db(i){const e=new ge,t=yt({color:V.n11,roughness:.35,emissive:V.green,emissiveIntensity:0}),n=Dn.w-2*fc;for(const v of[-1,1]){for(const m of[-1,1]){const x=We(.036,.036,.026,G.rubber,20);x.rotation.z=Math.PI/2,e.add(N(x,v*.21,.036,m*.085)),e.add(N(be(.036,.05,.03,.008,G.graphite),v*.21,.085,m*.085))}const p=be(fc,Dn.to-Dn.from,Dn.d,.012,G.white);e.add(N(p,v*(Dn.w-fc)/2,(Dn.from+Dn.to)/2,0))}const s=We(.011,.011,Dn.d-.08,G.chrome,12);s.rotation.x=Math.PI/2,e.add(N(s,-.56/2-.028,.72,0));for(const v of[-1,1]){const p=We(.008,.008,.03,G.chrome,8);p.rotation.z=Math.PI/2,e.add(N(p,-.56/2-.014,.72,v*(Dn.d/2-.055)))}const r=[Pb,pc].map((v,p)=>{const m=Dn.shelves[p];e.add(N(be(n,.024,Dn.d-.02,.008,G.graphite),0,m-.012,0));const x=be(n-.02,.012,.012,.004,t);x.userData.noShadow=!0,e.add(N(x,0,m-.012,Dn.d/2-.008));let M=-n/2+.012;return v.map(([_,w,b],S)=>{const y=be(_,w,dc,.006,b),L=M+_/2;return M+=_+Cb,p===1&&S===ha?{book:y,hinge:{x:L,top:m}}:(e.add(N(y,L,m+w/2,0)),{book:y,hinge:null})})}),[o,a]=r.map(v=>v.map(({book:p})=>p)),{book:l,hinge:c}=r[1][ha],u=N(new ge,c.x,c.top,dc/2);e.add(u),u.add(N(l,0,pc[ha][1]/2,-dc/2));let f=0;const d=()=>{const v=i.calm()?ua.mid:ua.mid+ua.swing*Math.sin(f/1e3*ua.rate);t.emissiveIntensity=h.k*Rb*v},h=Ms(i,d);function g(v){i.tweens.cancel(u);const p=v?Lb:0;i.calm()?u.rotation.x=p:i.tweens.to(u.rotation,{x:p},Ib,{owner:u,ease:Se.outC})}return{group:e,top:new D(0,.95,0),strips:t,upper:a,lower:o,found:u,use(){g(!1),h.to(1,Ab,Se.outC)},result(v){v.kind==="search"&&(h.up&&(g(!0),i.sparkle(u,new D(0,pc[ha][1],0),10)),h.to(0,Cd,Se.io))},idle(){h.to(0,Cd,Se.io)},clear(){i.tweens.cancel(u),u.rotation.x=0,h.reset()},update(v){return f=v,d(),h.k>0&&!i.calm()}}}const Nb=500,Pd=700,Ub=5,fa={rest:.09,lit:.2},da={rest:1.4,lit:5},os={w:.36,h:.05},as={w:.29,h:.42},Br={w:.33,h:.04},Ws=os.h+as.h+Br.h,Ob=[[0,0],[.058,0],[.062,.012],[.042,.03],[.038,.052],[.065,.098],[.105,.162],[.115,.22],[.105,.272],[.068,.32],[.045,.345],[.042,.37],[.06,.392],[.065,.4]],mc={r:.115,y:.22},Xs={h:.58,z:-.14},Fb=[.1,.066];function kb(i){const e=new ge,t=ct({color:V.green,roughness:.3,clearcoat:1,clearcoatRoughness:.2,emissive:V.green,emissiveIntensity:0}),n=yt({color:V.n11,roughness:.3,emissive:V.white,emissiveIntensity:da.rest}),s=new qn({color:V.white,transparent:!0,opacity:fa.rest,depthWrite:!1,side:_n}),r=yt({color:V.green,roughness:.5,emissive:V.green,emissiveIntensity:.5});e.add(N(be(os.w,os.h,os.w,.012,G.graphite),0,os.h/2,0)),e.add(N(be(as.w,as.h,as.w,.012,G.white),0,os.h+as.h/2,0)),e.add(N(be(Br.w,Br.h,Br.w,.01,G.white),0,Ws-Br.h/2,0));const o=N(new ge,0,os.h+as.h*.62,as.w/2);e.add(o),o.add(N(be(.16,.08,.008,.003,G.graphite),0,0,.003));const a=N(new ge,0,0,.008);a.visible=!1,o.add(a),Fb.forEach((m,x)=>{const M=be(m,.01,.003,.001,r);M.userData.noShadow=!0,a.add(N(M,-.06+m/2,.014-x*.028,0))});const l=N(new ge,0,Ws,0);e.add(l);const c=Ob.map(([m,x])=>new me(m,x));l.add(new pe(new Vu(c,40),G.graphite)),l.add(N(We(.058,.058,.004,G.black,28),0,.39,0));const u=new pe(new Qt(mc.r,.009,8,48),t);u.rotation.x=Math.PI/2,l.add(N(u,0,mc.y,0));for(const m of[-1,1]){const x=new pe(new Qt(.048,.01,8,20,Math.PI),G.graphite);x.rotation.z=-m*Math.PI/2,l.add(N(x,m*.052,.326,0))}e.add(N(We(.011,.011,Xs.h,G.graphite,10),0,Ws+Xs.h/2,Xs.z));const f=We(.011,.011,.12,G.graphite,10);f.rotation.x=Math.PI/2,e.add(N(f,0,Ws+Xs.h,Xs.z+.055));const d=N(new ge,0,Ws+Xs.h-.03,-.03);d.rotation.x=-.25,e.add(d),d.add(We(.028,.056,.075,G.green,24));const h=We(.047,.047,.006,n,24);h.userData.noShadow=!0,d.add(N(h,0,-.039,0));const g=new pe(new Wa(.16,.5,32,1,!0),s);g.userData.noShadow=!0,g.userData.baseOp=fa.rest,g.renderOrder=3,e.add(N(g,0,Ws+.25,-.01));const p=Ms(i,()=>{t.emissiveIntensity=p.k*Ub,n.emissive.lerpColors(zt.white,zt.green,p.k),n.emissiveIntensity=da.rest+(da.lit-da.rest)*p.k,s.color.lerpColors(zt.white,zt.green,p.k),s.opacity=fa.rest+fa.lit*p.k});return{group:e,top:new D(0,1.17,0),vase:l,band:t,lens:n,beam:s,lines:a,ink:r,use(){a.visible=!1,p.to(1,Nb,Se.outC)},result(m){m.kind==="search"&&(p.up&&(a.visible=!0,i.sparkle(l,new D(0,mc.y,0),10)),p.to(0,Pd,Se.io))},idle(){p.to(0,Pd,Se.io)},clear(){a.visible=!1,p.reset()}}}const Ld=14,Id=6e3,Dd=1200,Mu=22,Nd=168,Bb=14;function zb(i){return i<=Nd?Mu:Math.max(Bb,Math.floor(Mu*Nd/i))}function Gb(i,e){const t=/(-?\d+(?:\.\d+)?)\s*°\s*C/.exec(i)?.[1],n=/\bis ([A-Za-z][A-Za-z ,]{2,40}?) with a temperature/.exec(i)?.[1]??/°C,\s*([A-Za-z][A-Za-z ]{2,30})/.exec(i)?.[1]??"";return{city:(e||(/weather in ([A-Z][A-Za-z .,']{1,24}?) is\b/.exec(i)?.[1]??/^([A-Z][A-Za-z .,']{1,20}):/.exec(i)?.[1]??"")).toUpperCase().slice(0,16),temp:t===void 0?"--.-°C":`${t}°C`,sky:n.toLowerCase().slice(0,20)}}function Hb(i){const e=new ge,[t,n]=wt(256,140),s=At(t);e.add(N(We(.17,.2,.035,G.graphite,32),0,.0175,0)),e.add(N(We(.032,.042,.56,G.graphite,16),0,.31,0)),e.add(N(We(.3,.3,.045,G.white,48),0,.6,0)),e.add(N(be(.42,.3,.18,.05,G.white,5),0,.7725,.02));const r=new pe(new Ct(.3,.165),ct({color:V.black,roughness:.15,clearcoat:1,emissive:V.white,emissiveMap:s,emissiveIntensity:1.7}));r.userData.noShadow=!0,e.add(N(r,0,.775,.1115)),e.add(N(We(.03,.03,.02,Jt(V.green,3),20),.13,.93,.05)),e.add(N(We(.013,.013,.46,G.chrome,10),-.11,1.15,-.02));const o=N(new ge,-.11,1.385,-.02);e.add(o),o.add(Nt(.032,G.white,16,12));const a=ct({color:V.green,roughness:.34,clearcoat:1,clearcoatRoughness:.18,side:_n});for(let c=0;c<3;c++){const u=new ge;u.rotation.y=c*Math.PI*2/3,o.add(u);const f=We(.007,.007,.15,G.chrome,8);f.rotation.z=Math.PI/2,u.add(N(f,.075,0,0));const d=new pe(new $n(.045,18,10,0,Math.PI*2,0,Math.PI/2),a);d.rotation.x=Math.PI/2,u.add(N(d,.15,0,0))}const l=new D(0,1.62,0);return gc(n,s,null),{group:e,top:l,cups:o,use(){i.calm()||(i.tweens.cancel(o),i.tweens.to(o.rotation,{y:o.rotation.y+Ld*Id/1e3},Id,{owner:o,onDone:()=>i.tweens.to(o.rotation,{y:o.rotation.y+Ld*Dd/2e3},Dd,{owner:o,ease:Se.outQ})}))},result(c){c.kind==="weather"&&(gc(n,s,Gb(c.reading,c.city)),i.sparkle(e,l,10))},idle(){},clear(){i.tweens.cancel(o),gc(n,s,null)}}}function gc(i,e,t){const n=t!==null;i.fillStyle=V.n0d,i.fillRect(0,0,256,140),i.fillStyle=V.n88;const s=t?.city??"";if(i.font=`700 ${Mu}px ${Zt}`,i.font=`700 ${zb(i.measureText(s).width)}px ${Zt}`,i.fillText(s,16,32),i.fillStyle=n?V.white:V.n44,i.font=`800 54px ${Zt}`,i.fillText(t?.temp??"--.-°C",14,90),i.fillStyle=n?V.green:V.n44,i.font=`600 22px ${Zt}`,i.fillText(t?.sky??"no reading",16,124),n){i.fillStyle=V.ncc;for(const[r,o,a]of[[206,40,16],[224,34,20],[240,44,13]])i.beginPath(),i.arc(r,o,a,0,7),i.fill();i.fillRect(190,40,54,16),i.strokeStyle=V.green,i.lineWidth=4,i.lineCap="round";for(const r of[200,216,232])i.beginPath(),i.moveTo(r,66),i.lineTo(r-4,76),i.stroke()}e.needsUpdate=!0}const Vb=500,Ud=900,Wb=5,Xb=5,qs={y:.42,r:.285,h:.04},zn={x:-.12,z:.02,r:.15,y:.67,tilt:.41},pn={w:.05,h:.24,d:.15,gap:.006,from:.045},Od=4,qb=1,Yb=.045,$b=420,wn={w:256,h:128},Kb=[[42,44,26,15,-.3],[60,86,12,22,.25],[126,40,16,11,.1],[136,78,13,20,-.15],[176,44,30,16,.12],[214,92,14,9,-.2],[100,112,46,5,0],[20,14,34,5,0]];function Zb(i){const e=new ge,[t,n]=wt(wn.w,wn.h),[s,r]=wt(wn.w,wn.h),o=ct({map:Fd(t,n,!1),roughness:.42,clearcoat:.5,clearcoatRoughness:.3,emissive:V.green,emissiveMap:Fd(s,r,!0),emissiveIntensity:0}),a=yt({color:V.green,roughness:.5,emissive:V.green,emissiveIntensity:.5});e.add(N(We(.2,.23,.045,G.graphite,36),0,.0225,0)),e.add(N(We(.032,.042,.36,G.graphite,16),0,.22,0)),e.add(N(We(qs.r,qs.r,qs.h,G.white,48),0,qs.y,0));const l=qs.y+qs.h/2;e.add(N(We(.062,.07,.018,G.graphite,28),zn.x,l+.009,zn.z)),e.add(N(We(.01,.012,.05,G.chrome,12),zn.x,l+.04,zn.z));const c=N(new ge,zn.x,zn.y,zn.z);c.rotation.z=-.41,e.add(c);const u=new pe(new Qt(zn.r+.016,.007,8,40,Math.PI+zn.tilt),G.chrome);u.rotation.z=Math.PI/2,c.add(u);for(const M of[-1,1])c.add(N(Nt(.014,G.chrome,12,8),0,M*(zn.r+.016),0));const f=new pe(new $n(zn.r,40,24),o);c.add(f);const d=[];for(let M=0;M<Od;M++){const _=M%2===0,w=be(pn.w,pn.h,pn.d,.008,_?G.green:G.white),b=pn.from+pn.w/2+M*(pn.w+pn.gap);e.add(N(w,b,l+pn.h/2,0));const S=be(pn.w-.012,.03,.006,.002,_?G.white:G.green);S.userData.noShadow=!0,w.add(N(S,0,.06,pn.d/2)),d.push(w)}const h=pn.from+Od*(pn.w+pn.gap);e.add(N(be(.012,.13,.1,.004,G.graphite),h+.004,l+.065,0));const g=d[qb],v=be(.014,.05,.03,.004,a);v.userData.noShadow=!0,v.visible=!1,g.add(N(v,0,pn.h/2+.012,.02));const p=()=>{o.emissiveIntensity=m.k*Wb},m=Ms(i,p);function x(M){i.tweens.cancel(g);const _=M?Yb:0;i.calm()?g.position.z=_:i.tweens.to(g.position,{z:_},$b,{owner:g,ease:Se.outC})}return{group:e,top:new D(0,.92,0),ball:f,land:o,volumes:d,ribbon:v,ink:a,use(){v.visible=!1,x(!1),m.to(1,Vb,Se.outC)},result(M){M.kind==="search"&&(m.up&&(v.visible=!0,x(!0),i.sparkle(c,new D(0,0,0),10)),m.to(0,Ud,Se.io))},idle(){m.to(0,Ud,Se.io)},clear(){v.visible=!1,i.tweens.cancel(g),g.position.z=0,m.reset(),f.rotation.y=0},update(M,_){p();const w=m.k>0&&!i.calm();return w&&(f.rotation.y+=m.k*Xb*_/1e3),w}}}function Fd(i,e,t){if(e.fillStyle=t?V.black:V.ne6,e.fillRect(0,0,wn.w,wn.h),!t){e.strokeStyle=V.ncc,e.lineWidth=1;for(let n=0;n<=wn.w;n+=wn.w/8)e.beginPath(),e.moveTo(n,0),e.lineTo(n,wn.h),e.stroke();for(let n=wn.h/4;n<wn.h;n+=wn.h/4)e.beginPath(),e.moveTo(0,n),e.lineTo(wn.w,n),e.stroke()}e.fillStyle=t?V.white:V.green;for(const[n,s,r,o,a]of Kb)e.beginPath(),e.ellipse(n,s,r,o,a,0,Math.PI*2),e.fill();return At(i)}const Jb=400,kd=700,pa={rest:1.5,live:2.6},Bd=1300,Qb=70,jb=.98,eE=-.1,qr={w:400,h:256},m0=qr.h-44,ma={w:.5,h:.32},Su=[[.05,.74],[.16,.62],[.25,.68],[.37,.5],[.47,.57],[.6,.38],[.7,.45],[.83,.26],[.95,.14]],_c=[26,14,20,30,16,22,12,28,18,24],zd=12;function tE(i){const e=new ge,[t,n]=wt(qr.w,qr.h),s=At(t),r=ct({color:V.black,roughness:.15,clearcoat:1,emissive:V.white,emissiveMap:s,emissiveIntensity:pa.rest});e.add(N(We(.2,.23,.045,G.graphite,36),0,.0225,0)),e.add(N(We(.03,.038,.72,G.white,16),0,.405,0)),e.add(N(Nt(.042,G.chrome,16,12),0,.775,0));const o=N(new ge,0,jb,0);o.rotation.x=eE,e.add(o),o.add(be(.56,.38,.05,.02,G.graphite)),o.add(N(be(.1,.06,.07,.02,G.graphite),0,-.2,-.01));const a=new pe(new Ct(ma.w,ma.h),r);a.userData.noShadow=!0,o.add(N(a,0,0,.0256));const l=We(.01,.01,.006,Jt(V.green,3),12);l.rotation.x=Math.PI/2,l.userData.noShadow=!0,o.add(N(l,.262,-.172,.026));let c=!1,u=0;const f=()=>{r.emissiveIntensity=pa.rest+(pa.live-pa.rest)*d.k;const h=d.k>0&&!i.calm();nE(n,s,{bright:c,point:h?u%Bd/Bd:null,strip:h?u/1e3*Qb:0,live:d.k})},d=Ms(i,f);return f(),{group:e,top:new D(0,1.24,0),board:o,screen:r,live:()=>d.k,answered:()=>c,use(){c=!1,d.to(1,Jb,Se.outC),f()},result(h){if(h.kind==="search"){if(d.up){c=!0;const[g,v]=Su[Su.length-1],p=.5-v*m0/qr.h;i.sparkle(o,new D((g-.5)*ma.w,p*ma.h,.03),10)}d.to(0,kd,Se.io),f()}},idle(){d.to(0,kd,Se.io)},clear(){c=!1,d.reset()},update(h){u=h;const g=d.k>0&&!i.calm();return g&&f(),g}}}function nE(i,e,t){const{w:n,h:s}=qr,r=m0;i.fillStyle=V.n0d,i.fillRect(0,0,n,s),i.strokeStyle=V.n24,i.lineWidth=2;for(let f=1;f<=3;f++)i.beginPath(),i.moveTo(12,r*f/4),i.lineTo(n-12,r*f/4),i.stroke();const o=Su.map(([f,d])=>[f*n,d*r]),a=()=>{i.beginPath(),o.forEach(([f,d],h)=>h===0?i.moveTo(f,d):i.lineTo(f,d))};a(),i.lineTo(o[o.length-1][0],r),i.lineTo(o[0][0],r),i.closePath(),i.globalAlpha=t.bright?.22:.1+.08*t.live,i.fillStyle=V.green,i.fill(),i.globalAlpha=1,a(),i.strokeStyle=t.bright?V.green:V.g600,i.lineWidth=t.bright?9:7,i.lineJoin="round",i.lineCap="round",i.stroke();const l=(f,d,h)=>{i.fillStyle=V.g100,i.beginPath(),i.arc(f,d,h,0,Math.PI*2),i.fill()};t.bright&&l(o[o.length-1][0],o[o.length-1][1],11),t.point!==null&&l(...iE(o,t.point),10),i.fillStyle=V.n1a,i.fillRect(0,r+8,n,s-r-8);const c=_c.reduce((f,d)=>f+d+zd,0);let u=-(t.strip%c);for(let f=0;u<n;f++){const d=_c[f%_c.length];i.fillStyle=f%3===0?V.green:V.n66,i.fillRect(u,r+18,d,10),u+=d+zd}e.needsUpdate=!0}function iE(i,e){const t=i.slice(1).map(([s,r],o)=>Math.hypot(s-i[o][0],r-i[o][1]));let n=e*t.reduce((s,r)=>s+r,0);for(let s=0;s<t.length;s++){if(n<=t[s]){const r=t[s]===0?0:n/t[s];return[i[s][0]+(i[s+1][0]-i[s][0])*r,i[s][1]+(i[s+1][1]-i[s][1])*r]}n-=t[s]}return i[i.length-1]}const sE=250;function rE(i){const{tweens:e}=i,t=new ge;t.position.y=$r,i.scene.add(t);const n=new Ku(t),s=$1();t.add(s);const r=(P,A)=>(P.updateWorldMatrix(!0,!1),t.updateWorldMatrix(!0,!1),t.worldToLocal(P.localToWorld(A.clone()))),o={tweens:e,calm:()=>i.reducedMotion(),wake:()=>i.wake(),room:t,toRoom:r,sparkle(P,A,O){i.reducedMotion()||n.sparkle(r(P,A),O)}},a={weather:Hb,govinfo:_b,web_search:Mb,wikipedia:Zb,open_library:Db,the_met:kb,yahoo_finance:tE,chart:sb,calendar:nb,codelab:e1,easel:ab,email:Tb},l=P=>{const A=a[P](o),O=new ge;return O.visible=!1,O.add(A.group),t.add(O),A.group.traverse(z=>{z.userData.tool=P}),{id:P,object:A,slot:O,stand:new Z1(A.group,e),at:null}},c={weather:l("weather"),govinfo:l("govinfo"),web_search:l("web_search"),wikipedia:l("wikipedia"),open_library:l("open_library"),the_met:l("the_met"),yahoo_finance:l("yahoo_finance"),chart:l("chart"),calendar:l("calendar"),codelab:l("codelab"),easel:l("easel"),email:l("email")};let u=[],f=!1,d=null,h=null;const g=new Map;function v(P){const A=g.get(P);A!==void 0&&(e.cancel(A),g.delete(P))}function p(P){const A=Ta(P.id,u);u.push(P.id),P.at=A,P.slot.position.set(A.x,Zd(A.x,A.z),A.z),P.slot.rotation.y=A0(A.x,A.z)}function m(P){const A=c[P];return A.object.clear(),A.stand.rest(),p(A),A.slot.visible=!0,A}function x(P){P.at=null,u=u.filter(A=>A!==P.id),h!==null&&h.id===P.id&&(h.ended=!0)}function M(P){P.object.clear(),P.stand.rest(),P.slot.visible=!1}function _(){const A=(h!==null&&h.started&&!h.ended&&c[h.id].slot.visible?h.id:null)??d;if(A===null){s.visible=!1;return}K1(s,c[A].at??Ta(A,u),Yr[A].r)}function w(P){f=P.built;const A=[...new Set(P.tools.filter(Yi))];for(const O of _h){if(A.includes(O))continue;v(O);const z=c[O];z.at===null&&!z.slot.visible||(x(z),M(z))}f&&h!==null&&!h.ended&&(h.ended=!0,c[h.id].slot.visible=!0,c[h.id].stand.setDown(!0)),u=[];for(const O of A){const z=c[O];g.has(O)||(z.at===null?m(O):(z.object.idle(),p(z)))}_()}function b(P){const{x:A,y:O,z}=P.slot.position;n.puff(new D(A,O,z),Math.max(.55,Yr[P.id].r*2),11),n.sparkle(r(P.object.group,P.object.top),6)}function S(P){const A=i.reducedMotion();[...new Set(P.filter(Yi))].filter(z=>c[z].at===null).forEach((z,H)=>{v(z);const ne=()=>{const j=m(z);_(),A||j.stand.drop(()=>b(j))};if(A||H===0){ne();return}const q={};g.set(z,q),e.after(H*sE,()=>{g.delete(z),ne()},q)})}function y(P){v(P);const A=c[P];if(A.at!==null){if(x(A),i.reducedMotion()||!A.slot.visible)M(A);else{A.object.clear();const{x:O,y:z,z:H}=A.slot.position;n.puff(new D(O,z,H),.5,8),A.stand.leave(()=>M(A))}_()}}function L(P){switch(P.kind){case"boothSync":w(P.state);break;case"arrive":S(P.tools);break;case"leave":Yi(P.tool)&&y(P.tool);break;case"ring":d=Yi(P.tool)?P.tool:null,_();break;case"use":Yi(P.item)&&c[P.item].at!==null&&c[P.item].object.use();break;case"done":Yi(P.item)&&c[P.item].at!==null&&c[P.item].object.idle();break;case"toolResult":Yi(P.tool)&&c[P.tool].at!==null&&c[P.tool].object.result(P.result);break}}function T(P){const A=u.map(z=>c[z].slot),O=P.intersectObjects(A,!0).find(({object:z})=>I(z));return O===void 0?null:{id:O.object.userData.tool,distance:O.distance}}function I(P){for(let A=P;A!==null&&A!==t;A=A.parent)if(!A.visible)return!1;return!0}const k=new D;return{apply:L,update(P,A){let O=n.update(P);for(const z of u)c[z].object.update?.(P,A)&&(O=!0);return O},anchors(P,A){for(const O of u){const{object:z,slot:H}=c[O];H.visible&&(P.tools[O]=A(z.group.localToWorld(k.copy(z.top))))}},pick(P){const A=T(P);return A===null?null:{kind:"tool",...A}},grab(P,A){if(f)return!1;const O=T(i.ray(P,A));return O===null?!1:(h={id:O.id,started:!1,ended:!1},!0)},drag(P,A){if(h===null||h.ended)return;const O=c[h.id],z=i.floorAt(P,A)!==null,H=h.started?"move":"start";h.started||(h.started=!0,O.stand.lift(i.reducedMotion())),O.slot.visible=z,_(),i.onDragTool(h.id,H,z)},release(P,A,O){const z=h;if(h=null,z===null||(_(),!z.started))return;const H=!O&&!z.ended&&i.floorAt(P,A)===null;z.ended||(c[z.id].slot.visible=!0,c[z.id].stand.setDown(H||i.reducedMotion())),i.onDragTool(z.id,"end",!H)},setQuality(){},settle(){n.clear()},dispose(){for(const P of[...g.keys()])v(P);for(const P of _h)c[P].object.clear(),c[P].stand.rest();n.clear(),oo(t),i.scene.remove(t)}}}const Zs={az:0,el:0,zoom:1,dx:0,dz:0},oE=.55,aE=1.8,g0=.12,_0=1.35,ga=3,Dr=.001,fo=(i,e,t)=>Math.min(t,Math.max(e,i));function lE(i,e,t,n){const s=fo(n+i.el+t,g0,_0)-n;return{...i,az:us(i.az+e),el:s}}function cE(i,e){return{...i,zoom:fo(i.zoom*e,oE,aE)}}function uE(i,e,t){return{...i,dx:fo(i.dx+e,-ga,ga),dz:fo(i.dz+t,-ga,ga)}}function hE(i){return Math.abs(i.az)<Dr&&Math.abs(i.el)<Dr&&Math.abs(i.zoom-1)<Dr&&Math.abs(i.dx)<Dr&&Math.abs(i.dz)<Dr}function fE(i,e,t){const n=(s,r)=>s+(r-s)*t;return{az:i.az+us(e.az-i.az)*t,el:n(i.el,e.el),zoom:n(i.zoom,e.zoom),dx:n(i.dx,e.dx),dz:n(i.dz,e.dz)}}const dE={look:null};function pE(i,e){switch(e.kind){case"boothSync":return{look:e.state.lamp==="amber"?"door":null};case"camera":return{look:e.focus==="room"?null:e.focus};default:return i}}function mE(i,e){return e?"room":i.look??"room"}const gE={door:{point:R0,amt:1,turn:0}},_E=1200,vE=1400,xE=520;function Gd(i){if(i==="room")return{look:[...Rt.target],az:Rt.az,el:Rt.el,dist:1};const{point:e,amt:t,turn:n}=gE[i],s=.8*t;return{look:[0,1,2].map(r=>Rt.target[r]+(e[r]-Rt.target[r])*s),az:Rt.az+.06+n,el:Rt.el-.03,dist:1-.15*t}}function ME(i,e,t){const n=(s,r)=>s+(r-s)*t;return{look:[n(i.look[0],e.look[0]),n(i.look[1],e.look[1]),n(i.look[2],e.look[2])],az:i.az+us(e.az-i.az)*t,el:n(i.el,e.el),dist:n(i.dist,e.dist)}}function SE(i,e){return{look:[i.look[0]+e.dx,i.look[1],i.look[2]+e.dz],az:i.az+e.az,el:fo(i.el+e.el,g0,_0),dist:i.dist*e.zoom}}const v0={left:0,right:0,top:0,bottom:0},Hd=.02,yE=6,wE=120;function bE(i){const[e,t]=[Math.sin(Rt.az),Math.cos(Rt.az)],[n,s]=[Math.sin(Rt.el),Math.cos(Rt.el)],r=[i[0]-Rt.target[0],i[1]-Rt.target[1],i[2]-Rt.target[2]];return{x:r[0]*t-r[2]*e,y:-r[0]*n*e+r[1]*s-r[2]*n*t,back:r[0]*s*e+r[1]*n+r[2]*s*t}}const EE=C0.map(([i,e,t])=>bE([i,e+$r,t]));function Vd(i,e=v0){if(i.w<=0||i.h<=0)return{dist:Rt.dist,shift:{x:0,y:0}};const t=i.h/2/Math.tan(Rt.fov*Math.PI/360),n={w:Math.max(1,i.w-e.left-e.right),h:Math.max(1,i.h-e.top-e.bottom)},s=d=>{const h=EE.map(p=>({x:t*p.x/(d-p.back),y:-t*p.y/(d-p.back)})),[g,v]=[h.map(p=>p.x),h.map(p=>p.y)];return{left:Math.min(...g),right:Math.max(...g),top:Math.min(...v),bottom:Math.max(...v)}},r=d=>{const{left:h,right:g,top:v,bottom:p}=s(d);return g-h<=n.w*(1-2*Hd)&&p-v<=n.h*(1-2*Hd)};let o=yE,a=wE;for(let d=0;d<40;d++){const h=(o+a)/2;r(h)?a=h:o=h}const{left:l,right:c,top:u,bottom:f}=s(a);return{dist:a,shift:{x:e.left+n.w/2-i.w/2-(l+c)/2,y:e.top+n.h/2-i.h/2-(u+f)/2}}}function TE(i){return{near:i+.7,far:i+20.7}}class AE{camera=new En(Rt.fov,16/9,.1,200);tweens;at;current;looking=Zs;size={w:0,h:0};insets=v0;fit=Vd(this.size);sliding={};slidingTo=null;constructor(e,t){this.tweens=e,this.current=t,this.at=Gd(t),this.place()}get view(){return this.current}get look(){return this.looking}setLook(e){this.looking=e,this.place()}get viewOrbit(){return{...this.at,dist:this.at.dist*this.fit.dist}}get orbit(){return SE(this.viewOrbit,this.looking)}get roomDist(){return this.fit.dist}go(e,t){if(e===this.current&&t)return;const n=e==="room"?vE:_E;this.current=e,this.tweens.cancel(this);const s=this.at,r=Gd(e);if(!t){this.at=r,this.place();return}this.tweens.to({},{},n,{owner:this,ease:Se.io,onUpdate:o=>{this.at=ME(s,r,o),this.place()}})}setSize(e,t){this.slidingTo!==null&&(this.tweens.cancel(this.sliding),this.insets=this.slidingTo,this.slidingTo=null),this.size={w:e,h:t},this.frame()}setInsets(e,t=!1){this.tweens.cancel(this.sliding),this.slidingTo=null;const n=this.insets;if(!t){this.insets=e,this.frame();return}this.slidingTo=e;const s=(r,o,a)=>r+(o-r)*a;this.tweens.to({},{},xE,{owner:this.sliding,ease:Se.io,onUpdate:r=>{this.insets={left:s(n.left,e.left,r),right:s(n.right,e.right,r),top:s(n.top,e.top,r),bottom:s(n.bottom,e.bottom,r)},this.frame()},onDone:()=>{this.slidingTo=null,this.insets=e,this.frame()}})}frame(){const{w:e,h:t}=this.size;this.fit=Vd(this.size,this.insets),e>0&&t>0&&(this.camera.aspect=e/t,this.camera.setViewOffset(e,t,-this.fit.shift.x,-this.fit.shift.y,e,t)),this.place()}place(){const{look:e,az:t,el:n,dist:s}=this.orbit,r=s*Math.cos(n);this.camera.position.set(e[0]+r*Math.sin(t),e[1]+s*Math.sin(n),e[2]+r*Math.cos(t)),this.camera.lookAt(e[0],e[1],e[2]),this.camera.updateMatrixWorld()}}const RE=4,CE=12,Wd=200,PE=.0015,LE=16,IE=400,vc="dragging";function DE(i,e,t={}){const n=new Map;let s=!1,r=!1,o=!0;const a=(M,_)=>{const w=i.getBoundingClientRect();return[M-w.left,_-w.top]},l=M=>M.preventDefault();let c=null;const u=()=>{c!==null&&clearTimeout(c),c=null,document.addEventListener("contextmenu",l,!0)},f=()=>{c!==null&&clearTimeout(c),c=setTimeout(()=>{c=null,document.removeEventListener("contextmenu",l,!0)},0)},d=()=>[...n.values()].some(M=>M.held),h=M=>{if(!o||M.button!==0&&M.button!==2||d())return;n.size===0&&(s=!1,r=!1);const _=M.button===2;_&&u();const w=_||M.shiftKey,b=a(M.clientX,M.clientY),S=M.pointerType==="touch"?P0(...b):[b],y=!w&&n.size===0&&S.some(([L,T])=>t.grab?.(L,T)===!0);n.set(M.pointerId,{x0:M.clientX,y0:M.clientY,x:M.clientX,y:M.clientY,slop:M.pointerType==="mouse"?RE:CE,pan:w,menu:_,held:y}),i.setPointerCapture?.(M.pointerId)},g=(M,_,w)=>{const b=n.get(M);b!==void 0&&(n.delete(M),b.menu&&f(),i.hasPointerCapture?.(M)&&i.releasePointerCapture?.(M),b.held&&t.release?.(...a(b.x,b.y),w),!(n.size>0)&&(r=_&&s,s=!1,i.classList.remove(vc)))},v=M=>{const _=n.get(M.pointerId);if(_===void 0)return;if(M.buttons===0){g(M.pointerId,!1,!0);return}if(!s){if(Math.hypot(M.clientX-_.x0,M.clientY-_.y0)<_.slop)return;s=!0,i.classList.add(vc)}const w=M.clientX-_.x,b=M.clientY-_.y;if(_.held)t.drag?.(...a(M.clientX,M.clientY));else if(n.size>=2){const S=[...n.entries()].find(([T])=>T!==M.pointerId)[1],y=Math.hypot(_.x-S.x,_.y-S.y),L=Math.hypot(M.clientX-S.x,M.clientY-S.y);y>0&&L>0&&e.zoom(y/L),e.pan(w/2,b/2)}else _.pan?e.pan(w,b):e.turn(w,b);_.x=M.clientX,_.y=M.clientY},p=M=>{const _=n.get(M.pointerId);_!==void 0&&M.type==="pointerup"&&(_.x=M.clientX,_.y=M.clientY),g(M.pointerId,!0,M.type!=="pointerup")},m=M=>{r&&(r=!1,M.stopPropagation(),M.preventDefault())},x=M=>{if(!o||(M.preventDefault(),d()))return;const _=M.deltaMode===1?LE:M.deltaMode===2?IE:1,w=Math.max(-Wd,Math.min(Wd,M.deltaY*_));w!==0&&e.zoom(Math.exp(w*PE))};return i.addEventListener("pointerdown",h),i.addEventListener("pointermove",v),i.addEventListener("pointerup",p),i.addEventListener("pointercancel",p),i.addEventListener("lostpointercapture",p),i.addEventListener("click",m,!0),i.addEventListener("contextmenu",l),i.addEventListener("wheel",x,{passive:!1}),{setEnabled(M){if(M!==o&&(o=M,!M))for(const _ of[...n.keys()])g(_,!1,!0)},dispose(){i.removeEventListener("pointerdown",h),i.removeEventListener("pointermove",v),i.removeEventListener("pointerup",p),i.removeEventListener("pointercancel",p),i.removeEventListener("lostpointercapture",p),i.removeEventListener("click",m,!0),i.removeEventListener("contextmenu",l),i.removeEventListener("wheel",x),c!==null&&clearTimeout(c),c=null,document.removeEventListener("contextmenu",l,!0),i.classList.remove(vc),n.clear()}}}const NE=100;class UE{draw;onFrame;raf;caf;handle=null;last=null;paused=!1;stopped=!1;wanted=!1;constructor(e,t,n=r=>requestAnimationFrame(r),s=r=>cancelAnimationFrame(r)){this.draw=e,this.onFrame=t,this.raf=n,this.caf=s}wake(){if(!this.stopped){if(this.paused){this.wanted=!0;return}this.handle??=this.raf(this.tick)}}pause(){this.stopped||this.paused||(this.paused=!0,this.handle!==null&&(this.caf(this.handle),this.handle=null,this.wanted=!0),this.last=null)}resume(){this.stopped||!this.paused||(this.paused=!1,this.wanted&&(this.wanted=!1,this.wake()))}stop(){this.stopped=!0,this.handle!==null&&this.caf(this.handle),this.handle=null}tick=e=>{this.handle=null;const t=this.last===null?null:e-this.last;if(t!==null&&this.onFrame(t),this.stopped||this.paused)return;const n=this.draw(e,t===null?0:Math.min(t,NE));this.stopped||this.paused||(n&&(this.handle??=this.raf(this.tick)),this.last=this.handle===null?null:e)}}class OE extends mp{constructor(){super(),this.name="RoomEnvironment",this.position.y=-3.5;const e=new Vi;e.deleteAttribute("uv");const t=new ka({side:hn}),n=new ka,s=new Ya(16777215,900,28,2);s.position.set(.418,16.199,.3),this.add(s);const r=new pe(e,t);r.position.set(-.757,13.219,.717),r.scale.set(31.713,28.305,28.591),this.add(r);const o=new Sp(e,n,6),a=new Ot;a.position.set(-10.906,2.009,1.846),a.rotation.set(0,-.195,0),a.scale.set(2.328,7.905,4.651),a.updateMatrix(),o.setMatrixAt(0,a.matrix),a.position.set(-5.607,-.754,-.758),a.rotation.set(0,.994,0),a.scale.set(1.97,1.534,3.955),a.updateMatrix(),o.setMatrixAt(1,a.matrix),a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),a.updateMatrix(),o.setMatrixAt(2,a.matrix),a.position.set(-2.017,.018,6.124),a.rotation.set(0,.333,0),a.scale.set(2.002,4.566,2.064),a.updateMatrix(),o.setMatrixAt(3,a.matrix),a.position.set(2.291,-.756,-2.621),a.rotation.set(0,-.286,0),a.scale.set(1.546,1.552,1.496),a.updateMatrix(),o.setMatrixAt(4,a.matrix),a.position.set(-2.193,-.369,-5.547),a.rotation.set(0,.516,0),a.scale.set(3.875,3.487,2.986),a.updateMatrix(),o.setMatrixAt(5,a.matrix),this.add(o);const l=new pe(e,Ys(50));l.position.set(-16.116,14.37,8.208),l.scale.set(.1,2.428,2.739),this.add(l);const c=new pe(e,Ys(50));c.position.set(-16.109,18.021,-8.207),c.scale.set(.1,2.425,2.751),this.add(c);const u=new pe(e,Ys(17));u.position.set(14.904,12.198,-1.832),u.scale.set(.15,4.265,6.331),this.add(u);const f=new pe(e,Ys(43));f.position.set(-.462,8.89,14.52),f.scale.set(4.38,5.441,.088),this.add(f);const d=new pe(e,Ys(20));d.position.set(3.235,11.486,-12.541),d.scale.set(2.5,2,.1),this.add(d);const h=new pe(e,Ys(100));h.position.set(0,20,0),h.scale.set(1,.1,1),this.add(h)}dispose(){const e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(const t of e)t.dispose()}}function Ys(i){return new Sg({color:0,emissive:16777215,emissiveIntensity:i})}const Ea={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class fr{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const FE=new qu(-1,1,1,-1,0,1);class kE extends Ht{constructor(){super(),this.setAttribute("position",new ut([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new ut([0,2,0,0,2,0],2))}}const BE=new kE;class ju{constructor(e){this._mesh=new pe(BE,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,FE)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class zE extends fr{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof Cn?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=so.clone(e.uniforms),this.material=new Cn({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ju(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class Xd extends fr{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){const s=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(s.REPLACE,s.REPLACE,s.REPLACE),r.buffers.stencil.setFunc(s.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(s.EQUAL,1,4294967295),r.buffers.stencil.setOp(s.KEEP,s.KEEP,s.KEEP),r.buffers.stencil.setLocked(!0)}}class GE extends fr{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class HE{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const n=e.getSize(new me);this._width=n.width,this._height=n.height,t=new dn(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:fn}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new zE(Ea),this.copyPass.material.blending=cs,this.timer=new Pg}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());const t=this.renderer.getRenderTarget();let n=!1;for(let s=0,r=this.passes.length;s<r;s++){const o=this.passes[s];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(s),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),o.needsSwap){if(n){const a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}Xd!==void 0&&(o instanceof Xd?n=!0:o instanceof GE&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new me);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const n=this._width*this._pixelRatio,s=this._height*this._pixelRatio;this.renderTarget1.setSize(n,s),this.renderTarget2.setSize(n,s);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,s)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}const _a={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class VE extends fr{constructor(){super(),this.isOutputPass=!0,this.uniforms=so.clone(_a.uniforms),this.material=new Fp({name:_a.name,uniforms:this.uniforms,vertexShader:_a.vertexShader,fragmentShader:_a.fragmentShader}),this._fsQuad=new ju(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},ft.getTransfer(this._outputColorSpace)===xt&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Eu?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Tu?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Au?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ga?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Cu?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Pu?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Ru&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class WE extends fr{constructor(e,t,n=null,s=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=s,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Xe}render(e,t,n){const s=e.autoClear;e.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=s}}const XE={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new Xe(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class lr extends fr{constructor(e,t=1,n,s){super(),this.strength=t,this.radius=n,this.threshold=s,this.resolution=e!==void 0?new me(e.x,e.y):new me(256,256),this.clearColor=new Xe(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new dn(r,o,{type:fn,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let u=0;u<this.nMips;u++){const f=new dn(r,o,{type:fn,depthBuffer:!1});f.texture.name="UnrealBloomPass.h"+u,f.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(f);const d=new dn(r,o,{type:fn,depthBuffer:!1});d.texture.name="UnrealBloomPass.v"+u,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),r=Math.round(r/2),o=Math.round(o/2)}const a=XE;this.highPassUniforms=so.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=s,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new Cn({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];const l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let u=0;u<this.nMips;u++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[u])),this.separableBlurMaterials[u].uniforms.invSize.value=new me(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=so.clone(Ea.uniforms),this.blendMaterial=new Cn({uniforms:this.copyUniforms,vertexShader:Ea.vertexShader,fragmentShader:Ea.fragmentShader,premultipliedAlpha:!0,blending:Xn,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new Xe,this._oldClearAlpha=1,this._basic=new qn,this._fsQuad=new ju(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),s=Math.round(t/2);this.renderTargetBright.setSize(n,s);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,s),this.renderTargetsVertical[r].setSize(n,s),this.separableBlurMaterials[r].uniforms.invSize.value=new me(1/n,1/s),n=Math.round(n/2),s=Math.round(s/2)}render(e,t,n,s,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();const o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=lr.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=lr.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=o}_getSeparableBlurMaterial(e){const t=[],n=e/3;for(let o=0;o<e;o++)t.push(.39894*Math.exp(-.5*o*o/(n*n))/n);const s=[],r=[];for(let o=1;o<e;o+=2){const a=t[o],l=o+1<e?t[o+1]:0,c=a+l;s.push((o*a+(o+1)*l)/c),r.push(c)}return new Cn({defines:{KERNEL_PAIRS:s.length},uniforms:{colorTexture:{value:null},invSize:{value:new me(.5,.5)},direction:{value:new me(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:s},gaussianWeights:{value:r}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new Cn({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}}lr.BlurDirectionX=new me(1,0);lr.BlurDirectionY=new me(0,1);const qd=i=>i>=4?1:Math.min(window.devicePixelRatio||1,2);function qE(i,e,t){const n=new TS({canvas:i,antialias:!0,powerPreference:"high-performance"});n.setPixelRatio(qd(0)),n.outputColorSpace=gn,n.toneMapping=Ga,n.toneMappingExposure=1,n.shadowMap.enabled=!0,n.shadowMap.type=Ks,RS(n.capabilities.getMaxAnisotropy()),e.background=new Xe(V.n0d),e.fog=new Va(V.n0d,24,44);const s=new ro(n),r=new OE,o=s.fromScene(r,.04);r.dispose(),s.dispose(),e.environment=o.texture,e.environmentIntensity=.42;const a=n.getSize(new me),l=new HE(n,new dn(a.x,a.y,{samples:4,type:fn}));l.setPixelRatio(n.getPixelRatio()),l.addPass(new WE(e,t));const c=new lr(a.clone(),.55,0,2.5);c.compositeMaterial.uniforms.bloomFactors.value=[1,.55,.2,.05,0],l.addPass(c);const u=new VE;return l.addPass(u),{renderer:n,environment:o.texture,render:()=>l.render(),setSize(f,d){n.setSize(f,d,!1),l.setSize(f,d)},setQuality(f){c.enabled=f<2,n.shadowMap.enabled=f<3;const d=qd(f);d!==n.getPixelRatio()&&(n.setPixelRatio(d),l.setPixelRatio(d))},warm(){const f=n.getRenderTarget();n.setRenderTarget(l.readBuffer),n.compile(e,t),n.setRenderTarget(f)},programs:()=>n.info.programs?.length??0,gpu:()=>YE(n.getContext()),dispose(){c.dispose(),u.dispose(),l.dispose(),o.dispose(),n.dispose(),n.forceContextLoss()}}}function YE(i){try{const e=i.getExtension("WEBGL_debug_renderer_info"),t=i.getParameter(e?e.UNMASKED_RENDERER_WEBGL:i.RENDERER);return typeof t=="string"&&t!==""?t:"unknown"}catch{return"unknown"}}function $E(i,e){const t=new pe(new Ct(160,160),yt({color:V.n11,roughness:.78,envMap:e,envMapIntensity:.12}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,t.userData.noShadow=!0,i.add(t);const n=new Tg(V.white,3.3,0,.4,1,0);n.position.set(-6,16,10),n.target.position.set(1,0,.6),n.castShadow=!0,n.shadow.mapSize.set(2048,2048),n.shadow.radius=10,n.shadow.blurSamples=20,n.shadow.bias=-3e-4,n.shadow.camera.near=8,n.shadow.camera.far=40,i.add(n,n.target);const s=new Ul(V.white,.6);s.position.set(13,6,7);const r=new Ul(V.white,1.5);r.position.set(-7,9,-12);const o=new Ul(V.white,.75);o.position.set(11,8,-9),i.add(s,r,o,new bg(V.white,V.n11,.22))}const Yd=200;function KE(i,e){const t={ready:!1,commands:[],anchors:null,fps:0,step:e,programs:0,look:Zs,apply:n=>i.apply(n),settle:()=>i.settle(),resetView:()=>i.resetView()};return window.__room3d=t,t}function ZE(i,e){i.commands.push(...e),i.commands.length>Yd&&i.commands.splice(0,i.commands.length-Yd)}function JE(i){window.__room3d===i&&delete window.__room3d}const $d=.5,QE=3e4,jE=1400,eT=.3,tT=250,Kd=()=>({x:0,y:0,visible:!1}),nT=()=>({door:Kd(),robotHead:Kd(),dropBox:null,objects:{},tools:{},plates:{},capsules:[]});function rT(i,e){if(!L0())throw new Error("no-webgl2");const t=()=>performance.now(),n=new LS(t),s=new mp,r=new AE(n,"room");let o;try{o=qE(i,s,r.camera)}catch{throw new Error("no-webgl2")}jp(o.environment),$E(s,o.environment);let a=e.quality,l=e.reducedMotion,c=!1,u=!1,f=!1,d=!1,h=null;const g={w:0,h:0},v={ms:0,frames:0};let p=null;const m=new I0(e.quality,e.governed,D0),x=new UE(se,F),M=new Ig,_=new me;function w(ae,ue){return g.w===0||g.h===0?_.set(0,0):_.set(ae/g.w*2-1,-(ue/g.h)*2+1),M.setFromCamera(_,r.camera),M}function b(ae,ue){return c||g.w===0||g.h===0?null:dw(w(ae,ue).ray)}const S={scene:s,tweens:n,reducedMotion:()=>l,quality:()=>a,wake:()=>{d||x.wake()},ray:w,floorAt:b,onDragTool:(ae,ue,ze)=>e.onDragTool?.(ae,ue,ze),onBeat:ae=>e.onBeat?.(ae)},y=[n1(S),rE(S),G1(S)];Jp(s),o.setQuality(a);for(const ae of y)ae.setQuality(a);o.warm();let L=dE,T=!1,I=!1,k=Number.NEGATIVE_INFINITY;function P(ae){r.go(mE(L,l),!ae&&!l&&!e.still)}const A={};let O=Zs,z=!0,H=null,ne=null,q=!0,j=null;function ie(ae){O=ae,r.setLook(ae),ve.look=ae;const ue=hE(ae);ue!==z&&(z=ue,e.onLook?.(ue)),d||x.wake()}function _e(ae){n.cancel(A),ie(ae),H!==null&&clearTimeout(H),H=setTimeout(()=>{H=null,Re()},QE)}function Re(){if(n.cancel(A),z)return;if(l||e.still){ie(Zs);return}const ae=O;n.to({},{},jE,{owner:A,ease:Se.io,onUpdate:ue=>ie(fE(ae,Zs,ue)),onDone:()=>ie(Zs)}),x.wake()}function J(){H!==null&&clearTimeout(H),H=null,Re()}e.still||(ne=DE(i,{turn:(ue,ze)=>{if(g.w===0||g.h===0)return;const qe=-2*Math.PI*ue/g.w,st=Math.PI*ze/g.h;_e(lE(O,qe,st,r.viewOrbit.el))},pan:(ue,ze)=>{if(g.h===0)return;const{az:qe,el:st,dist:W}=r.orbit,bt=2*W*Math.tan(r.camera.fov*Math.PI/360)/g.h,rt=-ue*bt,ee=ze*bt/Math.max(eT,Math.sin(st));_e(uE(O,rt*Math.cos(qe)-ee*Math.sin(qe),-rt*Math.sin(qe)-ee*Math.cos(qe)))},zoom:ue=>_e(cE(O,ue))},{grab:(ue,ze)=>(j=y.find(qe=>qe.grab?.(ue,ze)===!0)??null,j!==null&&x.wake(),j!==null),drag:(ue,ze)=>{j?.drag?.(ue,ze),x.wake()},release:(ue,ze,qe)=>{j?.release?.(ue,ze,qe),j=null,x.wake()}}));function Y(){n.settle();for(const ae of y)ae.settle()}function se(ae,ue){if(h!==null&&clearTimeout(h),h=null,u)return!1;d=!0;let ze;try{const qe=t();ze=n.update(qe);for(const st of y)st.update(qe,ue)&&(ze=!0);s.fog instanceof Va&&Object.assign(s.fog,TE(r.roomDist)),o.render(),ve.programs=o.programs(),oe()}catch(qe){return ye(qe),!1}finally{d=!1}return f||(f=!0,ve.ready=!0,e.onReady({gpu:o.gpu()})),e.still?!1:(ze||C(),ze)}function C(){const ae=n.nextStart();ae!==null&&(h=setTimeout(()=>{h=null,x.wake()},Math.max(0,ae-t())))}function F(ae){if(v.ms+=ae,v.frames+=1,v.ms>=1e3){const qe=Math.round(v.frames*1e3/v.ms);v.ms=0,v.frames=0,ve.fps=qe,e.onFps(qe,a)}const{step:ue,fallback:ze}=m.frame(ae);ze?Ae("too-slow"):ue!==a&&($(ue),e.onStep(ue))}function $(ae){const ue=a<1&&ae>=1,ze=a<3&&ae>=3;a=ae,ve.step=ae,o.setQuality(ae);for(const qe of y)qe.setQuality(ae);ze&&s.traverse(qe=>{const{material:st}=qe,W=st===void 0?[]:[st].flat();for(const bt of W)bt.needsUpdate=!0}),(ue||ze)&&(o.warm(),ve.programs=o.programs()),x.wake()}function Ae(ae,ue){u||c||(u=!0,x.stop(),ue===void 0?e.onFallback(ae):e.onFallback(ae,ue))}function ye(ae){console.error("The 3D room stopped on an error, and the flat room takes its place:",ae),Ae("error",ae instanceof Error?ae.message:String(ae))}const Ve=new D;function Fe(ae){return Ve.copy(ae).project(r.camera),{x:(Ve.x*.5+.5)*g.w,y:(-Ve.y*.5+.5)*g.h,visible:Math.abs(Ve.z)<1&&Math.abs(Ve.x)<=1&&Math.abs(Ve.y)<=1}}function oe(){const ae=nT();for(const ue of y)ue.anchors(ae,Fe);p!==null&&!yu(p,ae)||(p=ae,ve.anchors=ae,e.onAnchors(ae))}const Me={apply(ae){if(c||u)return;ZE(ve,ae);let ue=!1;try{for(const ze of ae){ze.kind==="boothSync"&&!T&&(T=!0,ue=!0),ze.kind==="home"&&J(),L=pE(L,ze);for(const qe of y)qe.apply(ze)}P(ue),e.still&&Y()}catch(ze){ye(ze);return}x.wake()},resize(ae,ue){c||ae<=0||ue<=0||ae===g.w&&ue===g.h||(g.w=ae,g.h=ue,k=t(),o.setSize(ae,ue),r.setSize(ae,ue),e.still&&Y(),x.wake())},setInsets(ae){if(c)return;const ue=t()-k<tT;r.setInsets(ae,I&&!ue&&!l&&!e.still),I=!0,e.still&&Y(),x.wake()},setReducedMotion(ae){c||(l=ae,P(!0),x.wake())},setLookEnabled(ae){c||ae===q||(q=ae,ne?.setEnabled(ae),ae||J())},pick(ae,ue){if(c||g.w===0||g.h===0)return null;const ze=w(ae,ue);return iT(y.map(qe=>qe.pick(ze)))},floorAt:b,resetView(){c||J()},settle(){if(!(c||u)){try{Y()}catch(ae){ye(ae);return}se(t(),0)&&x.wake()}},dispose(){if(!c){c=!0,x.stop(),h!==null&&clearTimeout(h),H!==null&&clearTimeout(H),ne?.dispose(),i.removeEventListener("webglcontextlost",Oe),document.removeEventListener("visibilitychange",Ee);for(const ae of y)try{ae.dispose()}catch(ue){console.error("A part of the 3D room threw as the room was let go:",ue)}oo(s),zS(o.environment),o.dispose(),JE(ve)}}},ve=KE(Me,a);ve.programs=o.programs();const Oe=()=>Ae("context-lost");i.addEventListener("webglcontextlost",Oe);const Ee=()=>document.hidden?x.pause():x.resume();return document.addEventListener("visibilitychange",Ee),document.hidden&&x.pause(),Me.resize(i.clientWidth,i.clientHeight),x.wake(),Me}function iT(i){const e=o=>o.kind==="object"&&o.id==="glass",t=o=>o.kind==="plate"?0:o.kind==="tool"?1:2,n=(o,a)=>e(o)!==e(a)?e(a):o.distance!==void 0&&a.distance!==void 0&&o.distance!==a.distance?o.distance<a.distance:t(o)<t(a);let s=null;for(const o of i)o!==null&&(s===null||n(o,s))&&(s=o);if(s===null)return null;const r={...s};return delete r.distance,r}const va=i=>typeof i=="object"&&i!==null&&typeof i.x=="number"&&typeof i.y=="number"&&typeof i.visible=="boolean";function yu(i,e){if(va(i)&&va(e))return i.visible!==e.visible||Math.abs(i.x-e.x)>$d||Math.abs(i.y-e.y)>$d;if(Array.isArray(i)&&Array.isArray(e))return i.length!==e.length||i.some((t,n)=>yu(t,e[n]));if(typeof i=="object"&&i!==null&&typeof e=="object"&&e!==null){if(Array.isArray(i)||Array.isArray(e)||va(i)||va(e))return!0;const[t,n]=[i,e];return[...new Set([...Object.keys(t),...Object.keys(n)])].some(s=>yu(t[s],n[s]))}return(i??null)!==(e??null)}export{rT as createWorld};
