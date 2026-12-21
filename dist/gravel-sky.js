'use strict'
// A local, deterministic panorama. Ridge relief is baked once in cylindrical
// coordinates so the same skyline is visible on the return journey.
function createGravelSky(T,scene){
  const horizon=new T.Group()
  scene.add(horizon)
  const tau=Math.PI*2
  let seed=873042
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const field=Float32Array.from({length:65536},rand)
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const a=(j&255)<<8,b=((j+1)&255)<<8,l=i&255,r=(i+1)&255
    return (field[a+l]*(1-u)+field[a+r]*u)*(1-v)+(field[b+l]*(1-u)+field[b+r]*u)*v
  }
  // Seamless packed turbulence map. One lookup per octave also works with
  // inexpensive mediump mobile shaders.
  const pixels=new Uint8Array(256*256*4)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const p=(y*256+x)*4
    pixels[p]=field[p>>2]*255
    pixels[p+1]=field[((p>>2)+1037)&65535]*255
    pixels[p+2]=field[((p>>2)+2841)&65535]*255
    pixels[p+3]=255
  }
  const grain=new T.DataTexture(pixels,256,256,T.RGBAFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.magFilter=T.LinearFilter
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.generateMipmaps=true
  grain.needsUpdate=true
  const uniforms={uNoise:{value:grain},uTime:{value:0}}
  const common=`
    uniform sampler2D uNoise;
    uniform float uTime;
    const vec3 sun=vec3(-.413,.252,-.875);
    vec3 fractal(vec2 p){
      vec3 f=texture2D(uNoise,p).rgb*.53;
      f+=texture2D(uNoise,p*2.08).rgb*.25;
      f+=texture2D(uNoise,p*4.3).rgb*.13;
      f+=texture2D(uNoise,p*8.9).rgb*.06;
      return f+texture2D(uNoise,p*18.6).rgb*.03;
    }
  `
  const dome=new T.Mesh(new T.SphereGeometry(790,48,30),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vRay=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:common+`
      varying vec3 vRay;
      void main(){
        vec3 ray=normalize(vRay);
        float h=max(.0,ray.y);
        float radial=length(sun-ray);
        float glow=exp(-radial*3.4);
        vec3 sky=mix(vec3(1.,.814,.664),vec3(.416,.699,.836),smoothstep(.0,.48,h));
        sky=mix(sky,vec3(.09,.317,.592),smoothstep(.33,1.,h));
        vec2 uv=ray.xz/(.08+h)*vec2(.009,.013);
        uv.x+=uTime*.000048;
        vec3 curl=fractal(uv*.47);
        vec3 puff=fractal(uv+curl.rg*.004);
        float cloud=smoothstep(.525,.693,puff.r+curl.g*.23-.13)*smoothstep(.035,.22,h);
        vec3 vapor=mix(vec3(.71,.727,.803),vec3(1.,.958,.871),1.-smoothstep(.38,.66,puff.r));
        vapor+=vec3(.27,.12,.02)*glow;
        sky=mix(sky,vapor,cloud*.86);
        sky+=vec3(.52,.246,.035)*glow+vec3(.32,.23,.095)*exp(-radial*14.);
        sky=mix(sky,vec3(1.,1.,.995),1.-smoothstep(.030,.032,radial));
        gl_FragColor=vec4(sky,1.);
      }`
  }))
  // Draw sky last among opaque objects so terrain can reject hidden pixels.
  dome.renderOrder=15
  horizon.add(dome)
  function ridge(radius,columns,rows,layer){
    const pos=new Float32Array((columns+1)*(rows+1)*3),idx=[]
    const high=layer===1
    const span=high?185:layer===2?70:72
    for(let i=0;i<=columns;i++){
      const a=i/columns*tau,sa=Math.sin(a),ca=Math.cos(a)
      // Broad massifs and saddles, with an asymmetric double summit ahead.
      const peak=(direction,width)=>Math.max(0,1-Math.sqrt(Math.max(0,2-2*Math.cos(a-direction)))/width)
      const crest=high?Math.max(.073+.11*noise(17+sa*4,ca*4),.072+.315*peak(.052,.51),.19+.255*peak(.199,.26),.125+.218*peak(-.77,.41),.15+.196*peak(1.37,.54),.105+.25*peak(2.42,.58),.11+.295*peak(3.21,.55),.14+.22*peak(-1.64,.52))
        :layer===2?.18+.19*noise(sa*9+78,ca*9):.078+.094*noise(sa*6+19,ca*6)-.052*peak(0,.53)
      for(let j=0;j<=rows;j++){
        const q=1-j/rows,d=radius-span*q,k=j*(columns+1)+i
        const base=sa*10+layer*11+q*4.4*Math.sin(a*7+.7),side=ca*10+layer*19+q*2.94*Math.cos(a*11)
        let crags=0,amplitude=high?.061:layer===2?.047:.017
        for(let octave=0,f=1;octave<5;octave++,f*=2.08){
          const n=noise(base*f+q*f*1.6,side*f-q*f*2.1)
          crags+=(.45-Math.abs(n*2-1))*amplitude
          amplitude*=.57
        }
        const top=crest+crags
        const y=radius*(top*(1-q*.59)-q*(high?.39:layer===2?.32:.88))
        pos[k*3]=d*sa
        pos[k*3+1]=y
        pos[k*3+2]=-d*ca
        if(i<columns&&j<rows)idx.push(k,k+1,k+columns+1,k+columns+1,k+1,k+columns+2)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setIndex(idx)
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    geo.computeVertexNormals()
    const mat=new T.ShaderMaterial({
      uniforms,side:T.DoubleSide,
      vertexShader:`
        varying vec3 vLocal,vNormal;
        void main(){
          vLocal=position;
          vNormal=normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:common+`
        varying vec3 vLocal,vNormal;
        void main(){
          float h=vLocal.y/${radius.toFixed(1)};
          float light=dot(normalize(vNormal),vec3(-.811,.563,-.16));
          float warmth=exp(-length(normalize(vLocal)-sun)*2.65);
          vec3 haze=mix(vec3(.644,.713,.784),vec3(1.,.791,.599),warmth);
          vec3 result;
          ${layer===2?`
            vec2 uv=vec2(vLocal.x+vLocal.z*.49,vLocal.y*.85-vLocal.z*.68)*.00057;
            vec3 fold=fractal(uv);
            float rim=smoothstep(.22,.42,light+fold.r*.36-.18)*smoothstep(.07,.38,h);
            result=mix(vec3(.51,.596,.709),vec3(.945,.886,.84),rim)+.13*(fold.b-.5);
            result=mix(result,haze,.56+warmth*.36);
          `:high?`
            vec2 uv=vec2(vLocal.x+vLocal.z*.49,vLocal.y*.85-vLocal.z*.68)*.00074;
            vec3 n=fractal(uv);
            vec3 veins=fractal(uv*vec2(2.9,1.3)+n.rg*.007);
            float slope=normalize(vNormal).y;
            float snow=smoothstep(.49,.54,h*1.65+.43*slope+(veins.r-.5)*.51+(n.g-.5)*.42);
            float direct=smoothstep(.12,.365,light+veins.b*.25-.12);
            vec3 rock=mix(vec3(.125,.159,.229),vec3(.68,.494,.359),direct);
            rock+=.12*light+.28*(veins.g-.5)+.17*(n.r-.5);
            vec3 ice=mix(vec3(.459,.59,.777),vec3(1.,.865,.719),direct);
            ice+=.22*(n.r-.5)+.12*light;
            result=mix(rock,ice,snow);
            result=mix(result,haze,.25+.54*(1.-smoothstep(.03,.35,h))+.18*warmth);
          `:`
            float forest=texture2D(uNoise,vLocal.xz*.014).r;
            result=mix(vec3(.105,.205,.226),vec3(.336,.405,.306),max(.0,light));
            result+=.054*(forest-.5);
            result=mix(result,haze,.38+.53*(1.-smoothstep(-.075,.136,h))+.08*warmth);
          `}
          gl_FragColor=vec4(result,1.);
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.scale.y=.8
    mesh.renderOrder=10+layer
    horizon.add(mesh)
  }
  ridge(236,768,7,0)
  ridge(463,1280,29,1)
  ridge(643,768,12,2)
  return function update(camera,seconds){
    horizon.position.copy(camera.position)
    uniforms.uTime.value=seconds
  }
}
