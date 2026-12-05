import{getDocument,GlobalWorkerOptions} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc=workerUrl
export async function extractPdfText(file){
    const loadingTask=getDocument({
        data:new Uint8Array(await file.arrayBuffer()),
    })
    try{
        const pdf=await loadingTask.promise
        const sections=[]
        let characterCount=0
        for(let pageNumber=1;pageNumber<=pdf.numPages;pageNumber++){
           const page=await pdf.getPage(pageNumber)
           const{items}=await page.getTextContent()
           const pageText=items
            .filter((item)=>'str' in item)
            .map((item)=>item.str + (item.hasEOL ? '\n':''))
            .join('')
            .trim()
            if(!pageText) continue
            const section=`[Page ${pageNumber}]\n${pageText}`
            characterCount += section.length +(sections.length > 0 ? 2 : 0)
            if(characterCount>30000){
                throw new Error('This PDF contains too much text.Upload a shorter PDF or paste the assigned pages.')
            }
            sections.push(section)
        }
        if(sections.length === 0){
            throw new Error('No selectable text was found.Try a text-based PDF or paste your notes.')
        }
        return sections.join('\n\n')
    } finally{
        await loadingTask.destroy()
    }
}