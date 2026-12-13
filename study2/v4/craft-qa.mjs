// Only use with an isolated local synthetic page.
function path(c,code){
    const {id,n,change,answers}=c;
    const v=[...code],x=change==="X";
    if(id==="K08"){
      if(n===0)return v.map((z,i)=>"post"+i+z);
      if(n===1)return [...v,"run"];
      return [v[2],"flag"+v[0],"flag"+v[1]];
    }
    if(id==="K72"){
      if(n===0)return v.map((z,i)=>"slot"+i+z);
      if(n===1)return [v[0],"ink0",v[1],"ink1"];
      return [...v,"highlight"+(x?0:1)];
    }
    if(id==="K31"){
      if(n===0)return v.map(z=>"file"+z);
      if(n===1)return v.map(z=>"job"+z);
      return v.flatMap(z=>[z,"stamp"+((z==="a"?1:3)+(x?1:0))]);
    }
    if(n===0)return v.map(z=>"hold"+z);
    if(n===1)return ["1","2"].flatMap(z=>[z,...v.flatMap((v,i)=>v===z?["sort"+i]:[])]);
    if(!x)return v.flatMap(z=>[z,"slip"+z]);
    return v.flatMap(z=>[z,...[1,3,4,5].filter((k,i)=>answers[1][i]===(z==="a"?"1":"2")).map(k=>"tag"+k)]);
  }
export async function operate(page,ctx,variant=0){
 const allowed=ctx.valid||ctx.route.steps[ctx.n].valid;
 const code=allowed[variant?allowed.length-1:0];
 for(const key of path(ctx,code))await page.locator('.lab-craft [data-craft="'+key+'"]').click({timeout:3500});
}

