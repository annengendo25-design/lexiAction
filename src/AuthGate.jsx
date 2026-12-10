import { useEffect, useState } from "react";
import LandingPage from "./LandingPage.jsx";
import{
    ArrowRight,
    AtSign,
    Eye,
    EyeOff,
    ListChecks,
    Lock,
    MessageSquare,
    NotebookPen,
} from 'lucide-react'
import{
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
    GoogleAuthProvider,
    signInWithPopup,
} from 'firebase/auth'
import { auth } from "./firebase";
const errorMessage={
    'auth/email-already-in-use': 'This email already has an account. Try signing in.',
  'auth/invalid-credential': 'Check your email and password, then try again.',
  'auth/weak-password': 'Choose a stronger password.',
  'auth/network-request-failed': 'Check your internet connection and try again.',
  'auth/operation-not-allowed': 'Enable Email/Password sign-in in Firebase.',
}
export default function AuthGate({children}){
    const[showLanding,setShowLanding]=useState(()=>window.location.pathname === '/')
    const[user,setUser]=useState(undefined)
    const[isCreatingAccount,setIsCreatingAccount]=useState(false)
    const[showPassword,setShowPassword]=useState(false)
    const[isSubmitting,setIsSubmitting]=useState(false)
    const[error,setError]=useState('')
    useEffect(()=>onAuthStateChanged(auth,setUser),[])
    async function handleSubmit(event){
        event.preventDefault()
        const form=new FormData(event.currentTarget)
        const email=form.get('email').trim()
        const password=form.get('password')
        const authenticate=isCreatingAccount
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword
        setError('')
        setIsSubmitting(true)
        try{
            await authenticate(auth,email,password)
        } catch(authError){
            setError(errorMessage[authError.code]?? 'Autentication failed.Please try again.')
        } finally{
            setIsSubmitting(false)
        }
    }
    async function handleGoogleSignIn(){
        setError('')
        setIsSubmitting(true)
        try{
            await signInWithPopup(auth,new GoogleAuthProvider())
        } catch(error){
           if(error.code !== 'auth/popup-closed-by-user'){
            setError(error.code === 'auth/account-exists-with-different-credential'
                ? 'This email already has an account.Sign in using your original method.'
                :'Google sign-in failed.Try again or use email and password.'
            )
           } 
        } finally{
            setIsSubmitting(false)
        }
    }
    async function handleSignOut(){
        setError('')
        try{
            await signOut(auth)
        } catch{
            setError('Could not sign out.Please try again.')
        }
    }
    if(user === undefined){
        return <p role="status"
        className="p-6">Checking your session....</p>
    }
    if(user){
        return(
            <div className="flex min-h-screen flex-col">
            <header className="flex flex-wrap items-center justify-between gap-3 bg-[#062B33] p-4 text-white">
                <span className="break-all">{user.email}</span>
                <button type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-white px-4 py-2">
                    Sign Out</button>
                    {error && <p role="alert"
                    className="w-full">{error}</p>}
                    </header>
                    {children(user)}
                    </div>
        )
    }
    if(showLanding){
        return(
            <LandingPage onSignIn={()=>{
                setIsCreatingAccount(false)
                setShowLanding(false)
            }}
            onGetStarted={()=>{
                setIsCreatingAccount(true)
                setShowLanding(false)
            }}
            />
        )
    }
    const formTitle=isCreatingAccount ? 'Create Account':'Sign In'
    const features=[
        {
            Icon:NotebookPen,
            title:'Build a study plan',
            description:'Turn pasted notes and PDF readings into summaries and revision tasks.'
        },
        {
           Icon:MessageSquare,
           title:'Ask your course materials',
           description:'Ask by text or voice and see the excerpt behind each answer.', 
        },
        {
           Icon:ListChecks,
           title:'Track your deadlines',
           description:'Save the tasks you want to keep and check them off as you go.',
        },
    ]
    function changeMode(creatingAccount){
        setError('')
        setShowPassword(false)
        setIsCreatingAccount(creatingAccount)
    }
    return(
        <main className="grid min-h-screen place-items-center bg-[#0A0F14] p-4 text-slate-100 sm:p-8">
           <div className="grid w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-700 bg-[#141C23] lg:grid-cols-[5fr_6fr]">
            <aside className="bg-linear-to-br from-[#123039] via-[#141C23] to-[#10272E] p-6 sm:p-10 lg:border-r lg:border-slate-700">
                <div className="flex items-center gap-3">
                    <NotebookPen
                    aria-hidden="true"
                    className="size-10 rounded-lg bg-[#22E5FF]/15 p-2 text-[#22E5FF]"
                    />
                    <span className="text-xl font-bold">LexiAction</span>
                    </div>
                    <h1 className="mt-8 text-3xl font-bold tracking-tight sm:text-4xl">
                        Turn lecture notes into a study plan</h1>
                        <p className="mt-4 text-slate-300">
                            Know what to revise,what to submit,and what to ask in your next class.</p>
                            <ul className="mt-8 hidden space-y-5 lg:block">
                                {features.map(({Icon,title,description})=>(
                                    <li key={title} className="flex items-start gap-3">
                                        <Icon
                                        aria-hidden="true"
                                        className="size-9 shrink-0 rounded-lg bg-[#22E5FF]/10 p-2 text-[#22E5FF]"/>
                                        <div>
                                            <p className="font-semibold">{title}</p>
                                            <p className="mt-1 text-sm text-slate-300">{description}</p>
                                        </div>
                                    </li>
                                ))}
                                </ul>
                                </aside>
                                <section aria-label={formTitle} className="grid place-items-center p-6 sm:p-10">
                                    <div className="w-full max-w-sm">
                                        <div className="mb-6 grid grid-cols-2 rounded-lg bg-[#0A0F14] p-1">
                                            {[
                                                {label:'Sign In',creatingAccount:false},
                                                {label:'Create Account',creatingAccount:true},
                                            ].map(({label,creatingAccount})=>{
                                                const isActive=isCreatingAccount===creatingAccount
                                                return(
                                                    <button
                                                    key={label}
                                                    type="button"
                                                    aria-pressed={isActive}
                                                    disabled={isSubmitting}
                                                    onClick={()=>changeMode(creatingAccount)}
                                                    className={`rounded-md px-3 py-2.5 text-sm font-semibold ${
                                                        isActive ? 'bg-[#22E5FF]/15 text-[#22E5FF]' : 'text-slate-300'
                                                    }`}>
                                                    {label}
                                                    </button>
                                                )})}
                                            </div>
                                           <form key={formTitle} onSubmit={handleSubmit} className="grid gap-5">
                                            <div>
                                                <label htmlFor="auth-email" className="mb-2 block text-sm font-medium">
                                                    Email Address</label>
                                                    <div className="relative">
                                                        <AtSign aria-hidden="true" className="absolute left-3 top-3.5 size-4 text-slate-400"/>
                                                        <input type="email"
                                                        id="auth-email"
                                                        name="email"
                                                        autoComplete="username"
                                                        placeholder="you@example.com"
                                                        required
                                                        className="w-full rounded-lg border border-slate-600 bg-[#0A0F14] py-3 pl-10 pr-3 text-sm focus:border-[#22E5FF] focus:outline-none" />
                                                        </div>
                                                        </div>
                                                        <div>
                                                            <label htmlFor="auth-password" className="mb-2 block text-sm font-medium">
                                                                Password</label>
                                                                <div className="relative">
                                                                    <Lock aria-hidden="true" className="absolute left-3 top-3.5 size-4 text-slate-400"/>
                                                                    <input type={showPassword ? 'text' :'password'} 
                                                                    id="auth-password"
                                                                    name="password"
                                                                    autoComplete={isCreatingAccount ? 'new-password' :'current-password'}
                                                                    minLength={isCreatingAccount ? 6:undefined}
                                                                    required
                                                                    className="w-full rounded-lg border border-slate-600 bg-[#0A0F14] py-3 pl-10 pr-12 text-sm focus:border-[#22E5FF] focus:outline-none"/>
                                                                    <button
                                                                    type="button"
                                                                    aria-label={showPassword ? 'Hide password':'Show password'}
                                                                    aria-controls="auth-password"
                                                                    onClick={()=>setShowPassword((visible)=>!visible)}
                                                                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-slate-300 hover:text-[#22E5FF] focus-visible:outline-2 focus-visible:outline-[#22E5FF]">
                                                                        {showPassword ? <EyeOff aria-hidden="true" className="size-4"/>
                                                                        :<Eye aria-hidden="true" className="size-4"/>}
                                                                        </button>
                                                                        </div>
                                                                        </div> 
                                                                        {error && (
                                                                            <p role="alert" className="text-sm text-red-300">{error}</p>)}
                                                                            <button 
                                                                            type="submit"
                                                                            disabled={isSubmitting}
                                                                            className="flex items-center justify-center gap-2 rounded-lg bg-[#22E5FF] px-4 py-3 font-semibold text-[#0A0F14] hover:bg-[#6DE8F5] disabled:opacity-60">
                                                                                {isSubmitting ? 'Please wait....':formTitle}
                                                                                <ArrowRight aria-hidden="true" className="size-4" />
                                                                                </button>
                                                                            </form>
                                                                            <button type="button"
                                                                            onClick={handleGoogleSignIn}
                                                                            disabled={isSubmitting}
                                                                            className="mt-4 w-full rounded-lg border border-slate-600 px-4 py-3 font-semibold disabled:opacity-60">Continue with Google</button>
                                                                            </div>
                                                                            </section>
                                                                            </div> 
        </main>
    )
}