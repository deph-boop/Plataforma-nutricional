// sonda de exploración: evalúa el archivo de SONDA_JS dentro de la página y devuelve su resultado
import fs from "node:fs";
export default h => ({ async "SONDA"(nav, base){ const {abre, cierra} = h; const E = await abre(nav, base);
  const pre = fs.readFileSync(process.env.SONDA_PRE || "/dev/null", "utf8"), js = fs.readFileSync(process.env.SONDA_JS, "utf8");
  let r; try{ r = await E.pag.evaluate(async ([P, f])=>{ (0,eval)(P); return await (0,eval)("(async () => {" + f + "\n})")(); }, [pre, js]); }catch(e){ r = {error: String(e.message||e).slice(0,2000)}; }
  const errores = E.errores.slice(0, 5); await cierra(E); return {checks:[{nombre:"sonda", ok:true, detalle:{r, errores}}]}; } });
