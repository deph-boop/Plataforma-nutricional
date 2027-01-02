// sonda con reloj: SONDA_JS define __prepR() y __mideR(); se mide en cada fecha de SONDA_FECHAS (ISO UTC, separadas por coma)
import fs from "node:fs";
export default h => ({ async "SONDAR"(nav, base){ const {abre, cierra} = h; const F = (process.env.SONDA_FECHAS||"").split(",").filter(Boolean);
  const E = await abre(nav, base, {reloj: F[0]});
  const pre = fs.readFileSync(process.env.SONDA_PRE || "/dev/null", "utf8"), js = fs.readFileSync(process.env.SONDA_JS, "utf8");
  const out = {}; let r = null;
  try{ await E.pag.evaluate(([P, f])=>{ (0,eval)(P); (0,eval)(f); }, [pre, js]); await E.pag.evaluate(()=>__prepR());
    for(const f of F){ await E.pag.clock.setSystemTime(new Date(f)); out[f] = await E.pag.evaluate(()=>__mideR()); } r = out; }
  catch(e){ r = {error: String(e.message||e).slice(0,2000), out}; }
  const errores = E.errores.slice(0, 5); await cierra(E); return {checks:[{nombre:"sondar", ok:true, detalle:{r, errores}}]}; } });
