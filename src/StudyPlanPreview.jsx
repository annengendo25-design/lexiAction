import { useState } from "react";
import{ auth } from './firebase'
export default function StudyPlanPreview({text}){
    const[plan,setPlan]=useState('')
    const[error,setError]=useState('')
    const[isGenerating,setIsGenerating]=useState(false)
    async function generatePlan(){
        setIsGenerating(true)
        setError('')
        try{
            const user=auth.currentUser
            if(!user) throw new Error('Sign in to generate a study plan.')
                const token=await user.getIdToken()
            const response=await fetch('/api/study-plan',{
                method:'POST',
                headers:{
                    Authorization:`Bearer ${token}`,
                    'Content-Type':'application/json',
                },
                body:JSON.stringify({text})
            })
            const data=await response.json().catch(()=>null)
            if(!response.ok || typeof data?.plan !== 'string'){
                throw new Error(data?.error || 'Could not reach the study plan API.Check thet both terminals are running.')
            }
            setPlan(data.plan)
        } catch(requestError){
            setError(requestError.message)
        } finally{
            setIsGenerating(false)
        }
    }
    return(
        <div className="mt-4">
            <button
            type="button"
            onClick={generatePlan}
            disabled={isGenerating}
            className="rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                {isGenerating ? 'Generating...': plan ? 'Regenerate Study Plan' : 'Generate Study Plan'}
            </button>
            {isGenerating && <p role="status"
            className="mt-2">Generating your study plan....</p>}
            {error && <p role="alert"
            className="mt-2">{error}</p>}
            {plan && (
                <section className="mt-4 rounded-lg border p-4">
                    <h3 className="font-semibold">Study Plan</h3>
                    <p className="mt-2 whitepace-pre-wrap break-words">{plan}</p>
                </section>
            )}
        </div>
    )
}