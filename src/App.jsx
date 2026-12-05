import Courses from "./Courses.jsx";
import { useState } from "react";
function App({userId}){
  const [isDark,setIsDark]=useState(false)
  return(
    <main
    className={`grid min-h-screen place-items-center p-6 ${isDark ? 'bg-[#0A0F14] text-white' : 'bg-cyan-50 text-[#062B33]'}`}>
      <section className="w-full max-w-md">
        <h1 className="text-4xl font-bold tracking-tight">LexiAction</h1>
        <p className="mt-3 text-lg">Turn your lecture notes into your next steps.</p>
        <button
        type="button"
        onClick={()=>setIsDark(!isDark)}
        className={`mt-6 rounded-lg px-4 py-2 font-semibold ${
        isDark ? 'bg-[#22E5FF] text-[#0A0F14]'
        :'bg-[#19D3EA] text-[#062B33]'}`}>
          Switch to {isDark ? 'light' :'dark'} mode
        </button>
        <Courses key={userId} userId={userId}/>
      </section>
    </main>
  )
}
export default App