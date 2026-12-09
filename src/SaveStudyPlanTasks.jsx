import{ useState } from 'react'
import { db } from './firebase'
import { collection,doc,serverTimestamp,writeBatch } from 'firebase/firestore'
function getTaskSuggestions(plan){
    const suggestions=[]
    let section=''
    for(const line of plan.split('\n')){
        const cleaned=line.trim().replace(/[*#]/g,'').trim()
        const heading=cleaned.replace(/:$/,'').trim().toLowerCase()
        if(heading === 'assigned work' || heading === 'suggested revision'){
            section=heading
            continue
        }
        if(heading === 'summary' || heading === 'questions for class'){
            section=''
            continue
        }
        const bullet=cleaned.match(/^(?:[-•]|\d+[.)])\s+(.+)$/)
            if(!section || !bullet) continue
        const title=bullet[1].trim()
        if(/^(?:deadline\b|due date\b|none\b|no (?:assigned work|revision tasks)\b|n\/a\b)/i.test(title)){
            continue
        }
        suggestions.push({
            title:title.slice(0,160),
            category:section ==='assigned work' ? 'Assigned work':'Suggested revision',
        })
    }
    return suggestions
}
export default function SaveStudyPlanTasks({plan,userId,courseId}){
    const[isSaving,setIsSaving]=useState(false)
    const[message,setMessage]=useState(null)
    const[savedIndexes,setSavedIndexes]=useState([])
    const suggestions=getTaskSuggestions(plan)
    async function handleSave(event){
        event.preventDefault()
        const form=event.currentTarget
        const data=new FormData(form)
        const selected=data.getAll('selected').map(Number)
        if(selected.length === 0){
            setMessage({error:true,text:'Select at least one task to save.'})
            return
        }
        const tasks=selected.map((index)=>({
            title:data.get(`title-${index}`).trim(),
            dueDate:data.get(`date-${index}`) || null,
        }))
        if(tasks.some((task)=>!task.title)){
            setMessage({error:true,text:'Enter  title for each selected task.'})
            return
        }
        setIsSaving(true)
        setMessage(null)
        try{
            const batch=writeBatch(db)
            const tasksRef=collection(db,'users',userId,'tasks')
            for(const task of tasks){
                batch.set(doc(tasksRef),{
                    ...task,
                    courseId,
                    completed:false,
                    createdAt:serverTimestamp(),
                })
            }
            await batch.commit()
            setSavedIndexes((previous)=>[...previous,...selected])
            setMessage({
                error:false,
                text:`${tasks.length === 1 ? '1 task' : `${tasks.length} tasks`} saved to Dashboard.`,
            })
        } catch(error){
            console.error('Could not save study plan tasks:',error)
            setMessage({error:true,text:'Could not save the selected tasks.Try again.'})
        } finally{
            setIsSaving(false)
        }
    }
    if (suggestions.length === 0) {
    return <p className="mt-4 text-sm">No task suggestions were found in this plan.</p>
  }

  return (
    <form onSubmit={handleSave} className="mt-6">
      <fieldset disabled={isSaving} className="grid min-w-0 gap-3">
        <legend className="mb-2 font-semibold">Choose tasks to save</legend>
        <p className="text-sm opacity-80">
          Edit any suggestion before saving. If the notes mention a deadline,
          confirm the date here.
        </p>

        {suggestions.map((suggestion, index) => {
          const isSaved = savedIndexes.includes(index)

          return (
            <div key={index} className="grid gap-3 rounded-lg border border-current/20 p-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  name="selected"
                  value={index}
                  disabled={isSaved}
                />
                {suggestion.category} · {isSaved ? 'Saved' : `Select task ${index + 1}`}
              </label>

              <label className="grid gap-1 text-sm">
                Task title
                <input
                  name={`title-${index}`}
                  defaultValue={suggestion.title}
                  maxLength={160}
                  disabled={isSaved}
                  className="w-full min-w-0 rounded-lg border border-current/25 p-2"
                />
              </label>

              <label className="grid gap-1 text-sm">
                Due date (optional)
                <input
                  type="date"
                  name={`date-${index}`}
                  disabled={isSaved}
                  className="w-full min-w-0 rounded-lg border border-current/25 p-2"
                />
              </label>
            </div>
          )
        })}

        <button
          type="submit"
          disabled={savedIndexes.length === suggestions.length}
          className="justify-self-start rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60"
        >
          {isSaving ? 'Saving…' : 'Save Selected Tasks'}
        </button>
      </fieldset>

      {message && (
        <p role={message.error ? 'alert' : 'status'} className="mt-3 text-sm">
          {message.text}
        </p>
      )}
    </form>
  )
}