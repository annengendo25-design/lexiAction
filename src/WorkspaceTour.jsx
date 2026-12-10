import { useEffect,useState } from "react";
import { doc,getDoc,setDoc } from "firebase/firestore";
import { useNavigate } from "react-router";
import{ db } from './firebase'
const stops=[
    {
        route:'/',
        title:'Dashboard',
        text:'Find your saved study sessions,deadlines,and completed tasks here.',
    },
    {
        route:'/courses',
        title:'My Courses',
        text:'Open a course to add lecture notes or upload a PDF.',
    },
    {
        route:'/ask-my-notes',
        title:'Ask My Notes',
        text:'Choose a course and a saved material,then type or speak a question.',
    },
]
export default function WorkspaceTour({userId}){
    const[step,setStep]=useState(null)
    const[saving,setSaving]=useState(false)
    const[error,setError]=useState('')
    const navigate=useNavigate()
    useEffect(()=>{
        let active=true
        getDoc(doc(db,'users',userId,'settings','tour'))
        .then((snapshot)=>{
            if(active && !snapshot.data()?.completed) setStep(0)
        })
    .catch((error)=>console.error('Could not load tour:',error))
    return()=>{active=false}
    },[userId])
    useEffect(()=>{
        if(step === null) return
        const link=document.querySelector(`[data-tour="${stops[step].route}"]`)
        link?.classList.add('ring-2', 'ring-cyan-500', 'ring-offset-2')
        return()=>{ link?.classList.remove('ring-2', 'ring-cyan-500', 'ring-offset-2')
        }
    },[step])
    async function finish(){
        setSaving(true)
        setError('')
        try{
            await setDoc(doc(db,'users',userId,'settings','tour'),{completed:true},{merge:true})
            setStep(null)
        } catch{
            setError('Could not save tour progess.Try again.')
        } finally{
            setSaving(false)
        }
    }
    if(step === null){
        return(
            <button type="button"
            onClick={()=>{
            setStep(0)
            navigate(stops[0].route)}}
            className="mt-3 self-start rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-cyan-400/15 focus-visible:outline-2 focus-visible:outline-offset-2">
                Site Tour
            </button>
        )
    }
    const stop=stops[step]
    return(
        <section aria-label="Workspace Tour"
        className="fixed inset-x-4 bottom-4 z-20 max-w-sm rounded-xl border border-cyan-500 bg-[#141C23] p-4 text-white shadow-xl sm:left-auto sm:right-6">
            <p className="text-sm text-cyan-300">Workspace Tour .{step + 1} of {stops.length}</p>
            <h2 className="mt-1 font-semibold">{stop.title}</h2>
            <p className="mt-1 text-sm text-slate-200">{stop.text}</p>
            {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
            <div className="mt-3 flex flex-wrap gap-3">
                <button type="button"
                onClick={()=>navigate(stop.route)}>Show Page</button>
                {step < stops.length -1 ? (
                    <button type="button"
                onClick={()=>{
                    navigate(stops[step+1].route)
                    setStep(step+1)
                }}>Next</button>
            ):(
                <button type="button" disabled={saving} onClick={finish}>Finish</button>
            )}
            <button type="button" disabled={saving} onClick={finish}>Skip</button>
            </div>
        </section>
    )
}