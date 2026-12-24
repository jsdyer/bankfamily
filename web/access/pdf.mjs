// Read the text layer locally. Never embed the supplied PDF or follow links in it.
export async function pdfText(bytes,progress=()=>{}){
  const pdf=await import('./vendor/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
  const job=pdf.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:true,enableXfa:false})
  try{
    const doc=await job.promise
    if(doc.numPages>700)throw Error('Choose a shorter PDF.')
    const text=[]
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i),content=await page.getTextContent()
      let y=null,parts=[]
      function end(){if(parts.length)text.push(parts.sort((a,b)=>a.transform[4]-b.transform[4]).map(p=>p.str).join(' '));parts=[]}
      for(const it of content.items){
        if(!it.str?.trim())continue
        if(y!=null&&Math.abs(y-it.transform[5])>2)end()
        y=it.transform[5];parts.push(it)
      }
      end();page.cleanup();progress(i,doc.numPages)
    }
    return text.join('\n')
  }finally{await job.destroy()}
}
