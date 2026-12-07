// usage: node grabar.js page.html out.mp4 seconds fps
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{
  const [html,out,secs,fps]=[process.argv[2],process.argv[3],+process.argv[4],+process.argv[5]];
  const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
  await pg.goto(/^https?:/.test(html)?html:'file://'+path.resolve(html));await pg.evaluate(()=>document.fonts.ready);
  await pg.waitForFunction(()=>[...document.images].every(i=>i.complete));
  await pg.waitForFunction(()=>window.READY!==false&&typeof window.render==='function',null,{timeout:120000});
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
  const n=Math.round(secs*fps);
  for(let i=0;i<n;i++){await pg.evaluate(t=>window.render(t),i/fps);const buf=await pg.screenshot({type:'jpeg',quality:94});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('ok',n,'frames');
})();
