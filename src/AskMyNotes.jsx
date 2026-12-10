import { useEffect,useRef,useState } from "react";
import { collection,getDocs,orderBy,query } from "firebase/firestore";
import{auth,db} from './firebase'
import{Mic,Volume2,MessageSquare} from 'lucide-react'
import { Link } from "react-router";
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
            <header className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#22E5FF]/20">
                <MessageSquare aria-hidden="true" className="size-6"/>
                </div>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Ask My Notes</h1>
                    <p className="mt-1 text-sm opacity-80">Ask about a saved note or PDF and see the excerpt behind the answer.</p>
                </div>
            </header>
            {courseError && <p role="alert" className="mt-4">{courseError}</p>}
            {!courseError && courses ===null && <p role="status" className="mt-4">Loading courses....</p>}
            {courses?.length ===0 && <p className="mt-4">Add a course first in My Courses</p>}
            {courses?.length> 0 &&(
                <div className="mt-6 rounded-2xl border border-current/15 bg-cyan-500/5 p-5">
                    <label htmlFor="notes-course" className="block text-sm font-semibold">
                        Course
                    </label>
                    <select id="notes-course"
                    value={courseId}
                    onChange={(event)=>setCourseId(event.target.value)}
                    className="mt-2 block w-full max-w-sm rounded-lg border border-current/25 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-cyan-500">
                        <option value="">Choose a course</option>
                        {courses.map((course)=>(
                            <option value={course.id} key={course.id}>{course.name}</option>
                        ))}
                    </select>
                    {!courseId && (
                        <p className="mt-3 text-sm opacity-80">Select a course to see its saved notes and PDFs.</p>
                    )}
                </div>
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
    const [questionText,setQuestionText]=useState('')
    const[isListening,setIsListening]=useState(false)
    const[voiceError,setVoiceError]=useState('')
    const recognitionRef=useRef(null)
    const SpeechRecognition=window.SpeechRecognition ?? window.webkitSpeechRecognition
    const canSpeak='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
    useEffect(()=>{
        return()=>{
            const recognition=recognitionRef.current
            if(recognition){
                recognition.onresult=null
                recognition.onerror=null
                recognition.onend=null
                recognition.abort()
                recognitionRef.current=null
            }
            window.speechSynthesis?.cancel()
        }
    },[])
    function speakQuestion(){
        if(!SpeechRecognition || recognitionRef.current) return
        const recognition=new SpeechRecognition()
        recognition.lang='en-KE'
        recognition.interimResults=false
        recognition.continuous=false
        recognition.onresult=(event)=>{
            setQuestionText(event.results[0][0].transcript.trim().slice(0, 500))
        }
        recognition.onerror=(event)=>{
            if(event.error === 'not-allowed' || event.error === 'service-not-allowed'){
                setVoiceError('Microphone access is unavailable.You can still type your question.')
            } else if(event.error !== 'aborted'){
                setVoiceError('Could not capture your question,Try again or type it below.')
            }
        }
        recognition.onend= () =>{
            recognitionRef.current=null
            setIsListening(false)
        }
        setVoiceError('')
        window.speechSynthesis?.cancel()
        recognitionRef.current=recognition
        try{
            recognition.start()
            setIsListening(true)
        } catch{
            recognitionRef.current=null
            setVoiceError('Could not start the microphone.You can still type your question.')
        }
    }
    function readAnswer(){
        if(!canSpeak || !reply?.answer)return
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(reply.answer))
    }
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
        if(isListening || isAsking) return
        const data=new FormData(event.currentTarget)
        const question=data.get('question').trim()
        const material=materials.find((item)=>item.id === data.get('materialId'))
        if(!question || !material){
            setError('Choose a study material and enter a question.')
            return
        }
        setIsAsking(true)
        setError('')
        window.speechSynthesis?.cancel()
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
    if(materials.length === 0){
        return(
            <div className="mt-4 rounded-2xl border border-dashed border-current/25 p-5">
                <h2 className="font-semibold">No study materials in this course yet</h2>
                <p className="mt-1 text-sm opacity-80">Add lecture notes or a PDF,then come back to ask a question.</p>
                <Link
                to={`/courses/${courseId}/materials/new`}
                className="mt-4 inline-flex rounded-lg bg-[#22E5FF] px-4 py-2 text-sm font-semibold text-[#0A0F14]">
                    Add a Study Material
                </Link>
            </div>
        )
    }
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
                                value={questionText}
                                onChange={(event)=>setQuestionText(event.target.value)}
                                 required
                                 maxLength={500}
                                 rows={3}
                                 className="rounded-lg border border-current/25 p-2"></textarea>
                                 </label>
                                 {SpeechRecognition && (
                                    <button
                                    type="button"
                                    onClick={speakQuestion}
                                    disabled={isListening}
                                    className="inline-flex items-center gap-2 justify-self-start rounded-lg border border-current/25 px-3 py-2 text-sm font-medium disabled:opacity-60">
                                        <Mic aria-hidden="true"
                                        className="size-4"/>
                                        {isListening ? 'listening....':'Speak Question'}
                                    </button>
                                 )}
                                 {voiceError && <p role="alert"
                                 className="text-sm">{voiceError}</p>}
                                 <button
                                 type="submit"
                                 disabled={isListening}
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
                                            {canSpeak && (
                                                <button
                                                type="button"
                                                onClick={readAnswer}
                                                disabled={isListening}
                                                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-current/25 px-3 py-2 text-sm font-medium disabled:opacity-60">
                                                    <Volume2 aria-hidden="true" className="size-4"/>
                                                    Read Aloud
                                                </button>
                                            )}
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