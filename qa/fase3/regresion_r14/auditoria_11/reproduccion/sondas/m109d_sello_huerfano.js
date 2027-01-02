// Sonda del mutante M109d (auditoría 11, etapa 3): con el mutante (sueltaFallo ya no quita el sello «/s»), ¿queda un sello sin registro?
// Resultado: no; refrescaFallo (que sueltaFallo llama al final) quita los sellos sin registro (leeRegistrosFallo(hu)). Doble defensa: ver M109e.
const p = claveFallo() + "/", ver = () => Object.keys(localStorage).filter(x=>x.indexOf(claveFallo())===0).sort();
const a = ver(); marcaFallo("precios"); const b = ver(); const f = fichaRecepcion(); const s = sueltaFallo("precios", f); const c = ver();
let src = String(sueltaFallo).slice(0, 900), rf = String(refrescaFallo).slice(0, 1200);
return {a, b, s, c, src, rf};
