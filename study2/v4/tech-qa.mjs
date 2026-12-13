// Synthetic QA through the same visible controls. No app state injection.
export async function operate(page,ctx,variant=0){
  const a=ctx.plan==="A",x=ctx.change==="X",other=!!variant;
  const fit=other?['pr','zr','pl','zl']:['pl','zl','pr','zr'];
  const routes={
    K17:[fit,other?['high','low','R']:['low','high','R'],x?['c5','R','run']:(other?['c4','c1','R','run']:['c2','c3','R','run'])],
    K66:[fit,a?['h0d','h1u','h1u','run']:['h0u','h1d','h1d','run'],x?['gtop','gbottom','run']:(other?['g1','g2','run']:['g0','g3','run'])],
    K42:[other?['v1','u1']:['u0','v0'],other?['e1',a?'w2':'w3']:[a?'w2':'w3','e1'],['d2','fB']],
    K37:[a?['rb','ra','rc','rd']:['rb','rd'],other?['rc','ra']:['ra','rc'],['tb','e','ta','w']]
  };
  for(const k of routes[ctx.id][ctx.n])await page.locator('.lab-tech [data-tech="'+k+'"]').click({timeout:4500});
}
