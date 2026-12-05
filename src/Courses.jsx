import { Link } from 'react-router'
import { useEffect, useState } from "react";
import { addDoc,collection,onSnapshot,orderBy,query,serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
export default function Courses({userId}){
    const[courses,setCourses]=useState([])
    const[isLoading,setIsLoading]=useState(true)
    const[isSaving,setIsSaving]=useState(false)
    const [loadError,setLoadError]=useState('')
    const[saveMessage,setSaveMessage]=useState(null)
    useEffect(()=>{
        const coursesRef=collection(db,'users',userId,'courses')
        const coursesQuery=query(coursesRef,orderBy('createdAt','desc'))
        return onSnapshot(
            coursesQuery,
            (snapshot)=>{
                setCourses(snapshot.docs.map((doc)=>({...doc.data(),id:doc.id})))
                setLoadError('')
                setIsLoading(false)
            },
            (error)=>{
                console.error('Could not load courses:',error)
                setLoadError('Could not load your courses.Refresh to try again.')
                setIsLoading(false)
            },
        )
    },[userId])
    async function handleAddCourse(event){
        event.preventDefault()
        const form=event.currentTarget
        const data=new FormData(form)
        const name=data.get('name').trim()
        if(!name){
            setSaveMessage({error:true,text:'Enter a course name.'})
            return
        }
        setIsSaving(true)
        setSaveMessage(null)
        try{
            await addDoc(collection(db,'users',userId,'courses'),{
                name,
                code:data.get('code').trim(),
                lecturer:data.get('lecturer').trim(),
                createdAt:serverTimestamp(),
            })
            form.reset()
            setSaveMessage({error:false,text:'Course added.'})
        } catch(error){
            console.error('Could not add course:',error)
            setSaveMessage({error:true,text:'Could not save this course.Try again.'})
        } finally{
            setIsSaving(false)
        }
    }
    return(
        <section className="mt-8 w-full">
            <h2 className="text-2xl font-bol">My Courses</h2>
            <form onSubmit={handleAddCourse} className="mt-4">
                <fieldset disabled={isSaving} className="grid gap-3">
                    <label className="grid gap-1">
                        Course name
                        <input name="name"
                        required
                        className="rounded-lg border p-2" />
                    </label>
                    <label className="grid gap-1">
                        Course code(optional)
                        <input name="code"
                        className="rounded-lg border p-2" />
                    </label>
                    <label className="grid gap-1">
                        Lecturer's name(optional)
                        <input name="lecturer"
                        className="rounded-lg border p-2" />
                    </label>
                    <button
                    type="submit"
                    className="rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                        {isSaving ? 'Saving....':'Add Course'}
                    </button>
                </fieldset>
            </form>
            {saveMessage && (
                <p role={saveMessage.error ? 'alert':'status'} className="mt-3">
                    {saveMessage.text}
                </p>
            )}
            <div className="mt-6">
                {isLoading && <p role="status">Loading courses...</p>}
                {loadError && <p role="alert">{loadError}</p>}
                {!isLoading && !loadError && courses.length=== 0 &&(
                    <p>No courses yet.Add your first course above.</p>
                )}
                {!loadError && (
                    <ul className="grid gap-3">
                        {courses.map((course)=>(
                            <li key={course.id} className="rounded-lg border p-4">
                                <h3 className="font-semibold">{course.name}</h3>
                                {course.code && <p>{course.code}</p>}
                                {course.lecturer && <p>{course.lecturer}</p>}
                                <Link
                                to={`/courses/${course.id}`}
                                className="mt-3 inline-flex rounded-lg bg-[#22E5FF] px-3 py-2 text-sm font-semibold text-[#0A0F14]">
                                Open Course
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    )
}