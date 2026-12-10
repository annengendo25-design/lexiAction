import { useEffect,useState } from "react";
import { collection,getDocs,orderBy,query } from "firebase/firestore";
import{auth,db} from './firebase'
export default function AskMyNotes({userId}){
    const[courses,setCourses]=useState(null)
    const[courseId,setCourseId]=useState('')
    const[courseError,setCourseError]=useState('')
    useEffect(()=>{
        let active=true
        const coursesRef=collection(db,'users',userId,'courses')
       getDocs(query(coursesRef,orderBy('name')))
       .then((snapshot)=>{
        if(active){
            setCourses(snapshot.docs.map((item)=>({
                id:item.id,
                name:item.data().name,
            })))
        }
       }) 
       .catch((error)=>{
        console.error('Could not load courses:',error)
        if(active)setCourseError('Could not load your courses.Refresh to try again.')
       })
    return()=>{active=false}
    },[userId])
    return(
        <section className="w-full max-w-3xl">
            <h1 className="text-3xl font-bold">Ask My Notes</h1>
            <p className="mt-2">Choose a study material and ask a question about it.</p>
            {courseError && <p role="alert" className="mt-4">{courseError}</p>}
            {!courseError && courses ===null && <p role="status" className="mt-4">Loading courses....</p>}
            {courses?.length ===0 && <p className="mt-4">Add a course first in My Courses</p>}
            {courses?.length> 0 &&(
                <label className="mt-6 max-w-sm gap-1">
                    Course
                    <select 
                    value={courseId}
                    onChange={(event)=>setCourseId(event.target.value)}>
                        <option value="">Choose a course</option>
                        {courses.map((course)=>(
                            <option value={course.id}
                            key={course.id}>{course.name}</option>
                        ))}
                    </select>
                </label>
            )}
            {courseId && <NotesQuestionForm key={courseId}
            userId={userId}
            courseId={courseId}/>}
        </section>
    )
}
function NotesQuestionForm({userId,courseId}){
    const[materials,setMaterials]=useState(null)
    const[loadError,setLoadError]=useState('')
    const[error,setError]=useState('')
    const[reply,setReply]=useState(null)
    const[isAsking,setIsAsking]=useState(false)
    useEffect(()=>{
        let active=true
        const materialsRef=collection(db,'users',userId,'courses',courseId,'materials')
        getDocs(query(materialsRef,orderBy('createdAt','desc')))
        .then((snapshot)=>{
            if(active){
                setMaterials(snapshot.docs.map((item)=>({
                    ...item.data(),id:item.id
                })))
            }
        })
        .catch((error)=>{
            console.error('Could not load study materials:',error)
            if(active)setLoadError('Could not load your study materials.Refresh to try again.')
        })
    return()=>{active=false}
    },[userId,courseId])
    async function handleAsk(event){
        event.preventDefault()
        const data=new FormData(event.currentTarget)
        const question=data.get('question').trim()
        const material=materials.find((item)=>item.id === data.get('materialId'))
        if(!question || !material){
            setError('Choose a study material and enter a question.')
            return
        }
        setIsAsking(true)
        setError('')
        setReply(null)
        try{
            const user=auth.currentUser
            if(!user) throw new Error('Sign in to ask a question.')
               const token=await user.getIdToken()
            const response=await fetch('/api/ask-notes',{
                method:'POST',
                headers:{
                    Authorization:`Bearer ${token}`,
                    'Content-Type':'application/json',
                },
                body:JSON.stringify({question,text:material.text}),
            }) 
            const result=await response.json().catch(()=>null)
            if(!response.ok || typeof result?.answer !== 'string'){
                throw new Error(result?.error || 'Could not reach Ask My Notes.Try again.')
            }
            setReply({...result, title:material.title})
        } catch(requestError){
            setError(requestError.message)
        } finally{
            setIsAsking(false)
        }
    }
    if(loadError) return <p role="alert" className="mt-4">{loadError}</p>
    if(materials === null) return <p role="status" className="mt-4">Loading study materials....</p>
    if(materials.length === 0) return <p className="mt-4">Add a study material to this course first.</p>
    return(
        <>
        <form onSubmit={handleAsk} className="mt-4 rounded-xl border border-current/15 p-5">
        <fieldset disabled={isAsking}
        className="grid gap-4">
            <label className="grid gap-1">
                Study material
                <select name="materialId"
                 required
                 defaultValue=""
                 className="rounded-lg border border-current/25 p-2">
                    <option value=""
                    disabled>
                        Choose a saved note or PDF</option>
                        {materials.map((material)=>(
                            <option value={material.id}
                            key={material.id}>{material.title}</option>))}
                            </select>
                            </label>
                            <label className="grid gap-1">
                                Your question
                                <textarea name="question"
                                 required
                                 maxLength={500}
                                 rows={3}
                                 className="rounded-lg border border-current/25 p-2"></textarea>
                                 </label>
                                 <button
                                 type="submit"
                                 className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14]">
                                    {isAsking ? 'Looking through your material....':'Ask Question'}
                                    </button>
                                    </fieldset>
                                    </form>
                                    {isAsking && <p role="status" className="mt-4">Looking for an answer...</p>}
                                    {error && <p role="alert" className="mt-4">{error}</p>}
                                    {reply && (
                                        <div className="mt-6 rounded-xl border border-current/15 p-5">
                                            <h2 className="font-semibold">Answer</h2>
                                            <p className="mt-2 whitespace-pre-wrap">{reply.answer}</p>
                                            {reply.excerpt && (
                                                <div className="mt-4 border-l-2 border-cyan-400 pl-3">
                                                    <h3 className="font-semibold">{reply.title}</h3>
                                                    <blockquote className="mt-1 whitespace-pre-wrap">{reply.excerpt}</blockquote>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    </>
    )
}