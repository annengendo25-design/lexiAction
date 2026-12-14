import { useEffect, useState } from "react";
import { collection,onSnapshot,orderBy,query,deleteDoc,doc } from "firebase/firestore";
import StudyPlanPreview from "./components/StudyPlanPreview.jsx";
import { Link,useLocation } from "react-router";
import { db } from "./firebase";
import EditStudyMaterial from "./EditStudyMaterial.jsx";
export default function StudyMaterialsList({userId,courseId}){
    const{state}=useLocation()
    const[materials,setMaterials]=useState(null)
    const[error,setError]=useState('')
    useEffect(()=>{
        const materialsRef=collection(db,'users',userId,'courses',courseId,'materials')
        const materialsQuery=query(materialsRef,orderBy('createdAt','desc'))
        return onSnapshot(
            materialsQuery,
            (snapshot)=>{
                setMaterials(snapshot.docs.map((document=>({...document.data(),id:document.id}))))
                setError('')
            },
            (loadError)=>{
                console.error('Could not load study materials:',loadError)
                setError('Could not load study materials.Refresh to try again.')
            },
        )
    },[userId,courseId])
    async function handleDeleteMaterial(material){
        if(!window.confirm(`Delete "${material.title}" from this course?`)) return
        try{
            await deleteDoc(
                doc(db,'users',userId,'courses',courseId,'materials',material.id),
            )
        } catch(error){
            console.error('Could not delete the study material:',error)
            window.alert('Could not delete the study material. Try again.')
        }
    }
    return(
        <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Study Materials</h2>
                <Link
                to={`/courses/${courseId}/materials/new`}
                className="rounded-lg bg-[#22E5FF] px-4 py-2 font-semibold text-[#0A0F14]">
                    Add Study Material
                </Link>
            </div>
            {state?.materialSaved && <p role="status" className="mt-3">Study material saved.</p>}
            {error && <p role="alert" className="mt-4">{error}</p>}
            {!error && materials === null && <p role="status" className="mt-4">Loading materials...</p>}
            {!error && materials?.length === 0 && <p className="mt-4">No study materials yet.</p>}
            {!error && materials?.length> 0 &&(
                <ul className="mt-4 grid gap-3">
                    {materials.map((material)=>(
                        <li key={material.id}>
                            <details className="rounded-lg border p-4">
                                <summary className="cursor-pointer font-semibold">{material.title}</summary>
                                {material.sourceType ==='pdf' && material.fileName && (
                                    <p className="mt-2 break-words text-sm opacity-80">PDF . {material.fileName}</p>
                                )}
                                <p className="mt-3 whitespace-pre-wrap break-words">{material.text}</p>
                                <StudyPlanPreview text={material.text}
                                userId={userId}
                                courseId={courseId}/>
                                <EditStudyMaterial
                                userId={userId}
                                courseId={courseId}
                                material={material}
                                />
                                <button
                                type="button"
                                onClick={()=>handleDeleteMaterial(material)}
                                className="mt-3 rounded-lg border border-current/25 px-3 py-1.5 text-sm font-medium hover:bg-red-500/10">
                                    Delete material
                                </button>
                            </details>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}