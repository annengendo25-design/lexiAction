import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import{ db } from './firebase'
import { Form } from "lucide-react";
export default function EditStudyMaterial({userId,courseId,material}){
    const[isEditing,setIsEditing]=useState(false)
    const[isSaving,setIsSaving]=useState(false)
    const[message,setMessage]=useState(null)
    const isPdf=material.sourceType === 'pdf'
    async function handleSave(event){
        event.preventDefault()
        const formData=new FormData(event.currentTarget)
        const title=formData.get('title').trim()
        const text=isPdf ? material.text:formData.get('text').trim()
        if(!title || (!isPdf && !text)){
            setMessage({error:true,text:'Enter a title and content for your notes.'})
            return
        }
        setIsSaving(true)
        setMessage(null)
        try{
            const materialRef=doc(
                db,'users',userId,'courses',courseId,'materials',material.id,
            )
            await updateDoc(materialRef,isPdf ? {title}:{title,text})
            setIsEditing(false)
            setMessage({error:false,text:'Study material updated.'})
        } catch(error){
            console.error('Could not update study material:',error)
            setMessage({error:true,text:'Could not save your changes.Try again.'})
        } finally{
            setIsSaving(false)
        }
    }
    return(
        <div className="mt-4">
            {isEditing ? (
                <form onSubmit={handleSave}>
                    <fieldset disabled={isSaving}
                    className="grid gap-3">
                        <label className="grid gap-1">
                            Title
                            <input name="title"
                            defaultValue={material.title}
                            required
                            maxLength={120}
                            className="rounded-lg border p-2" />
                        </label>
                        {!isPdf && (
                            <label className="grid gap-1">
                                Notes
                                <textarea name="text" 
                                className="rounded-lg border p-2"
                                defaultValue={material.text}
                                required
                                rows={8}
                                maxLength={30000}></textarea>
                            </label>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <button
                            type="submit"
                            className="rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                                {isSaving ? 'Saving...':'Save Changes'}
                            </button>
                            <button
                            type="button"
                            onClick={()=>{
                                setIsEditing(false)
                                setMessage(null)
                            }}
                            className="rounded-lg border px-4 py-2">
                                Cancel
                            </button>
                        </div>
                    </fieldset>
                </form>
                ):(
                    <button
                    type="button"
                    onClick={()=>{
                        setMessage(null)
                        setIsEditing(true)
                    }}
                    className="rounded-lg border px-3 py-2 text-sm">
                        Edit Material
                    </button>
                )}
                {message && (
                    <p role={message.error ? 'alert':'status'}
                    className="mt-2">
                        {message.text}
                    </p>
                )}
        </div>
    )
}