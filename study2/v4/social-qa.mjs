// Exercise the same clickable controls a participant sees. No state injection.
export async function operate(page,ctx,variant=0) {
  const choices=ctx.valid||ctx.route.steps[ctx.n].valid;
  const code=choices[variant%choices.length];
  for(const token of code){
    await page.locator('.lab-social button[data-soc="'+token+'"]').click({timeout:5000});
  }
}
