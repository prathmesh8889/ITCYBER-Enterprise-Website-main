import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function ResearchScene({ mode = "network", paused = false }: { mode?: "network" | "waves" | "models"; paused?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const pauseRef = useRef(paused);
  useEffect(() => { pauseRef.current = paused; }, [paused]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); } catch { return; }
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
    camera.position.set(0, 0, 8.8);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000,0);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
    el.appendChild(renderer.domElement);
    const group = new THREE.Group(); scene.add(group);
    const color = mode === "waves" ? 0x73f4d0 : mode === "models" ? 0xb1a7ff : 0x68adff;
    const shell = new THREE.IcosahedronGeometry(1.8, 2);
    const mesh = new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ color, wireframe:true, transparent:true, opacity:.19 }));
    group.add(mesh);
    const points: number[] = [], lines: number[] = [];
    const n = 120;
    for (let i=0;i<n;i++) {
      const z=1-2*(i+.5)/n, a=i*Math.PI*(3-Math.sqrt(5)), r=Math.sqrt(1-z*z);
      const x=2.05*r*Math.cos(a), y=2.05*z, zz=2.05*r*Math.sin(a);
      points.push(x,y,zz);
      if(i%3===0) lines.push(0,0,0,x,y,zz);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    group.add(new THREE.Points(pg,new THREE.PointsMaterial({color,size:.055,transparent:true,opacity:.95})));
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position",new THREE.Float32BufferAttribute(lines,3));
    group.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color,transparent:true,opacity:.12})));
    const rings: THREE.Mesh[]=[];
    for(let i=0;i<3;i++){
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.42+i*.23,.008,6,120),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55-i*.1}));
      ring.rotation.set(.5+i*.75,.4+i*.53,0);group.add(ring);rings.push(ring);
    }
    const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.65,1),new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.8}));group.add(core);
    const pointer = {x:0,y:0}; let dragging=false, lastX=0,lastY=0, yaw=0,pitch=0;
    const canvas=renderer.domElement;
    function move(e:PointerEvent){const b=canvas.getBoundingClientRect();pointer.x=(e.clientX-b.left)/Math.max(b.width,1)*2-1;pointer.y=(e.clientY-b.top)/Math.max(b.height,1)*2-1;if(dragging){yaw+=(e.clientX-lastX)*.008;pitch=Math.max(-1.2,Math.min(1.2,pitch+(e.clientY-lastY)*.008));lastX=e.clientX;lastY=e.clientY;}}
    function down(e:PointerEvent){if(e.pointerType==="touch")return;dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);}
    function up(){dragging=false;}
    function leave(){pointer.x=0;pointer.y=0;dragging=false;}
    canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);canvas.addEventListener("pointerleave",leave);
    function resize(){if(!el)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w/h<1?10.5:8.8;camera.updateProjectionMatrix();renderer.render(scene,camera);}
    const ro=new ResizeObserver(resize);ro.observe(el);resize();
    let visible=true, raf=0, stopped=false,t=0,last=0;
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});io.observe(el);
    function frame(now:number){if(stopped)return;raf=requestAnimationFrame(frame);const dt=Math.min((now-(last||now))/1000,.05);last=now;if(!visible||document.hidden)return;if(!pauseRef.current)t+=dt;group.rotation.y+=(yaw+pointer.x*.33+t*.16-group.rotation.y)*.06;group.rotation.x+=(pitch+pointer.y*.22-group.rotation.x)*.06;core.rotation.y=t*.5;rings.forEach((ring,i)=>{ring.rotation.z=t*(.09+i*.04);});mesh.scale.setScalar(mode==="waves"?1+Math.sin(t*1.4)*.055:1);renderer.render(scene,camera);}
    function lost(e:Event){e.preventDefault();stopped=true;cancelAnimationFrame(raf);canvas.style.display="none";}
    canvas.addEventListener("webglcontextlost",lost);raf=requestAnimationFrame(frame);
    return ()=>{stopped=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerdown",down);canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",up);canvas.removeEventListener("pointerleave",leave);canvas.removeEventListener("webglcontextlost",lost);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.LineSegments){o.geometry.dispose();const m=o.material;Array.isArray(m)?m.forEach(x=>x.dispose()):m.dispose();}});renderer.dispose();canvas.remove();};
  },[mode]);
  return <div ref={host} className="scene-canvas" aria-hidden="true"/>;
}
