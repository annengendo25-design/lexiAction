import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { doc, onSnapshot } from 'firebase/firestore'
import { Link, useParams } from 'react-router'
import { db } from "../firebase";
import StudyMaterialsList from "../StudyMaterialsList.jsx";
export default function CourseDetails({userId}){
    const {courseId}=useParams()
    return( <CourseDetailsContent key={`${userId}/${courseId}`} userId={userId} courseId={courseId} />)}
    function CourseDetailsContent({userId,courseId}){
        const[course,setCourse]=useState(undefined)
        const[error,setError]=useState('')
        useEffect(()=>{
            const courseRef=doc(db,'users',userId,'courses',courseId)
            return onSnapshot(
                courseRef,
                (snapshot)=>{
                    setCourse(snapshot.exists()?snapshot.data():null)
                    setError('')
                },
                (loadError)=>{
                    console.error('Could not load course:',loadError)
                    setError('Could not load this course.Refresh the page to try again.')
                },
            )
        },[userId,courseId])
        return(
            <section>
                <Link to="/courses" className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-offset-2">
                <ArrowLeft aria-hidden="true" className="size-4"/>
                Back to My Courses</Link>
                {error && <p role="alert" className="mt-4">{error}</p>}
                {!error && course === undefined &&(
                    <p role="status" className="mt-4">Loading course....</p>
                )}
                {!error && course ===null && (
                    <p className="mt-4">This course could not be found in your account.</p>
                )}
                {!error && course && (
                    <>
                    <h1 className="mt-4 text-3xl font-bold">{course.name}</h1>
                    {course.code && <p className="mt-2">{course.code}</p>}
                    {course.lecturer && <p className="mt-1">Lecturer:{course.lecturer}</p>}
                    <StudyMaterialsList userId={userId} courseId={courseId}/>
                        </>
                )}
            </section>
        )
}