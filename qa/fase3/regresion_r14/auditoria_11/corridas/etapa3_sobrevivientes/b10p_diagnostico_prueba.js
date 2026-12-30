    await paso(cs, "AUD11.B10pDIAG (R22-AUD-10, la restauración no queda vigente) r1 se restaura a propósito (como B10f) y se sincroniza; DESPUÉS la persona lo borra otra vez y se sincroniza; luego se importa el respaldo antiguo que trae r1. Esperado: la restauración anterior no sirve para revivir esta copia: r1 no vuelve en silencio (queda «por revisar») y no está en A ni en B",
      async ()=>{ const D = await PREPARA(nav, base);
        try{ await D.A2.close(); D.A2 = null; const texto = await respaldo(D.A.pag);
          const nRev = () => D.A.pag.evaluate(()=>(S.prefs.borradosRevisar||[]).filter(y=>/qa22-r1/.test(JSON.stringify(y))).length);
          D.A.red.estado = "caida"; await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(700); await importa(D.A.pag, texto);
          D.A.red.estado = "ok"; await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); const id = await idRevisar(D.A.pag);
          const rest = id ? await D.A.pag.evaluate(i=>restauraBorrado(i), id) : null; await espera(500); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const gA = await D.A.pag.evaluate(()=>__r22()), gB = await D.B.pag.evaluate(()=>__r22());
          await D.A.pag.evaluate(()=>__borra22("qa22-r1")); await espera(600); await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1);
          const bA = await D.A.pag.evaluate(()=>__r22()), bB = await D.B.pag.evaluate(()=>__r22()), n0 = await nRev();
          await importa(D.A.pag, texto); const diag = {tras: await D.A.pag.evaluate(()=>({r: __r22(), cola: BORR_PEND.map(x=>[x.id, x.c, x.estado]), lista: (S.prefs.borradosRevisar||[]).map(x=>x.id), tum: Object.keys((SYNC.tum||{}).recetas||{}), est: Object.keys((SYNC.est||{}).recetas||{}), resta: Object.keys(SYNC.restaura||{})}))};
          await ronda([D.A.pag, D.B.pag, D.A.pag, D.B.pag], 1); diag.fin = await D.A.pag.evaluate(()=>({r: __r22(), cola: BORR_PEND.map(x=>[x.id, x.c, x.estado]), lista: (S.prefs.borradosRevisar||[]).map(x=>x.id), fuera: [...BORR_FUERA]}));
          const fA = await D.A.pag.evaluate(()=>__r22()), fB = await D.B.pag.evaluate(()=>__r22()), n1 = await nRev();
          const r = {id, rest, gA, gB, bA, bB, n0, n1, fA, fB, diag}; act.B10pd = r;
          return {ok: !!id && rest===true && una1(gA) && una1(gB) && !bA.includes("qa22-r1") && !bB.includes("qa22-r1") && !fA.includes("qa22-r1") && !fB.includes("qa22-r1") && n1 > n0, det: r}; }
        finally{ await cierra(D.A, D.B); } });
