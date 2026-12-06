import { Link } from 'react-router'
import { useEffect, useState } from "react";
import { addDoc,collection,doc,updateDoc,onSnapshot,orderBy,query,serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
export default function Courses({userId}){
    const[courses,setCourses]=useState([])
    const[isLoading,setIsLoading]=useState(true)
    const[isSaving,setIsSaving]=useState(false)
    const [loadError,setLoadError]=useState('')
    const[saveMessage,setSaveMessage]=useState(null)
    const[editingCourse,setEditingCourse]=useState(null)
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
    async function handleSaveCourse(event){
        event.preventDefault()
        const form=event.currentTarget
        const data=new FormData(form)
        const fields={
            name:data.get('name').trim(),
            code:data.get('code').trim(),
            lecturer:data.get('lecturer').trim(),
        }
        if(!fields.name){
            setSaveMessage({error:true,text:'Enter a course name'})
            return
        }
        setIsSaving(true)
        setSaveMessage(null)
        try{
            const coursesRef=collection(db,'users',userId,'courses')
            if(editingCourse){
                await updateDoc(doc(coursesRef,editingCourse.id),fields)
                setEditingCourse(null)
                setSaveMessage({error:false,text:'Course updated.'})
            } else{
                await addDoc(coursesRef,{...fields,createdAt:serverTimestamp()})
                form.reset()
                setSaveMessage({error:false,text:'Course added.'})
            }
        } catch(error){
            console.error('Could not save course:',error)
            setSaveMessage({error:true,text:'Could not save this course.Try again.'})
        } finally{
            setIsSaving(false)
        }
    }
    return(
        <section className="mt-8 w-full">
            <h2 className="text-2xl font-bold">My Courses</h2>
            <form onSubmit={handleSaveCourse} className="mt-4"
            id="course-form"
            key={editingCourse?.id ?? 'new'}>
                <fieldset disabled={isSaving} className="grid gap-3">
                    <legend className="mb-3 font-semibold">
                        {editingCourse ?   `Editing ${editingCourse.name} `:'Add a course'}
                    </legend>
                    <label className="grid gap-1">
                        Course name
                        <input name="name"
                        required
                        defaultValue={editingCourse?.name ?? ''}
                        className="rounded-lg border p-2" />
                    </label>
                    <label className="grid gap-1">
                        Course code(optional)
                        <input name="code"
                        defaultValue={editingCourse?.code ?? ''}
                        className="rounded-lg border p-2" />
                    </label>
                    <label className="grid gap-1">
                        Lecturer's name(optional)
                        <input name="lecturer"
                        defaultValue={editingCourse?.lecturer ?? ''}
                        className="rounded-lg border p-2" />
                    </label>
                    <div className="flex flex-wrap gap-2">
                    <button
                    type="submit"
                    className="rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14] disabled:opacity-60">
                        {isSaving ? 'Saving....':editingCourse ? 'Save Changes':'Add Course'}
                    </button>
                    {editingCourse && (
                        <button
                        type="button"
                        onClick={()=>{
                            setEditingCourse(null)
                            setSaveMessage(null)
                        }}
                        className="rounded-lg border px-4 py-2">Cancel Edit
                        </button>
                    )}
                    </div>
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
                                <button type="button"
                                disabled={isSaving}
                                onClick={()=>{
                                    setEditingCourse(course)
                                    setSaveMessage(null)
                                    document.getElementById('course-form')?.scrollIntoView()
                                }}
                                className="rounded-lg border px-3 py-2 text-sm disabled:opacity-60">
                                    Edit
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    )
}