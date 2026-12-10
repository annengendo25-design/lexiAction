import { useState } from 'react'
import { ArrowLeft } from "lucide-react";
import {addDoc, collection, serverTimestamp } from 'firebase/firestore'
import {Link, useNavigate, useParams } from 'react-router'
import { db } from './firebase'
export default function StudyMaterial({userId}){
    const {courseId}=useParams()
    const navigate=useNavigate()
    const [isSaving,setIsSaving]=useState(false)
    const[error,setError]=useState('')
    const courseUrl=`/courses/${courseId}`
    async function handleSave(event){
        event.preventDefault()
        const formData=new FormData(event.currentTarget)
        const title=formData.get('title').trim()
        const notes=formData.get('text').trim()
        const file=formData.get('pdf')
        const hasPdf=file instanceof File && file.name !== ''
        if(!title || !notes && !hasPdf){
            setError('Enter a title and either paste notes or choose a PDF.')
            return
        }
        if(notes && hasPdf){
            setError('Choose one source.Clear the pasted notes or remove the PDF.')
            return
        }
        if(hasPdf && (!file.name.toLowerCase().endsWith('.pdf') || file.size > 10 * 1024 * 1024)){
           setError('Choose a PDF file that is 10MB or smaller.')
           return 
        }
        setIsSaving(true)
        setError('')
        try{
           let text=notes
           if(hasPdf){
            try{
                const{extractPdfText}=await import('./extractPdfText.js')
                text=await extractPdfText(file)
            } catch (pdfError){
                console.error('Could not read PDF:',pdfError)
                setError(
                    pdfError.name === 'PasswordException'
                    ? 'This PDF is password-protected.Choose an unlocked copy.'
                    : pdfError.name ==='Error'
                    ? pdfError.message
                    : 'Could not read this PDF.Try another file or paste your notes.',
                )
                return
            }
           } 
            const materialsRef=collection(db,'users',userId,'courses',courseId,'materials')
            await addDoc(materialsRef,{
                title,
                text,
                sourceType: hasPdf ? 'pdf':'notes',
                ...(hasPdf ? {fileName:file.name}:{}),
                createdAt:serverTimestamp(),
            })
            navigate(courseUrl,{replace:true,state:{materialSaved:true}})
        } catch(saveError){
            console.error('Could not save study material:',saveError)
            setError('Could not save your notes.Try again.')
        } finally{
            setIsSaving(false)
        }
    }
    return(
        <section className="max-w-2xl">
            <Link to={courseUrl} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-offset-2">
            <ArrowLeft aria-hidden="true" className="size-4"/>
            Back to Course</Link>
            <h1 className="mt-4 text-3xl font-bold">Add Study Material</h1>
            <form onSubmit={handleSave} className="mt-6">
                <fieldset disabled={isSaving} className="grid gap-4">
                <label className="grid gap-1">Title
                    <input name="title"
                    required
                    maxLength={120}
                    className="rounded-lg border p-3" />
                </label>
                <label className="grid gap-1">
                    Paste your notes
                    <textarea name="text"
                     rows={10}
                     maxLength={30000}
                     className="rounded-lg border p-3-"></textarea>
                </label>
                <label className="grid gap-1">
                    Or upload a PDF
                    <input type="file"
                    name="pdf"
                    accept=".pdf,application/pdf"
                    className="w-full rounded-lg border p-3" />
                    <span className="text-sm opacity-80">
                        Choose a PDF with selectable text,up to 10MB and 30,000 characters.
                    </span>
                </label>
                {error && <p role="alert">{error}</p>}
                <button
                type="submit"
                className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                    {isSaving ? 'Saving....':'Save Study Material'}
                </button>
                </fieldset>
            </form>
        </section>
    )
}