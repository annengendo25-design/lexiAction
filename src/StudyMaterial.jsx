import { useState } from 'react'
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
        const text=formData.get('text').trim()
        if(!title || !text){
            setError('Enter a title and paste your notes.')
            return
        }
        setIsSaving(true)
        setError('')
        try{
            const materialsRef=collection(db,'users',userId,'courses',courseId,'materials')
            await addDoc(materialsRef,{
                title,
                text,
                sourceType:'notes',
                createdAt:serverTimestamp(),
            })
            navigate(courseUrl,{replace:true,state:{materialSaved:true}})
        } catch(saveError){
            console.error('Could not save study material:',saveError)
            setError('Could not save your notes.Try again.')
            setIsSaving(false)
        }
    }
    return(
        <section className="max-w-2xl">
            <Link to={courseUrl} className="text-sm font-medium underline">
            Back to course</Link>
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
                     required
                     maxLength={30000}
                     className="rounded-lg border p-3-"></textarea>
                </label>
                {error && <p role="alert">{error}</p>}
                <button
                type="submit"
                className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                    {isSaving ? 'Saving....':'Save Notes'}
                </button>
                </fieldset>
            </form>
        </section>
    )
}