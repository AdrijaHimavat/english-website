"use client";
import {useActionState, useState} from "react";
import {Eye, EyeOff} from "lucide-react";
import {authAction, type AuthState} from "./actions";

export function AuthForm({signup, next}: {signup: boolean; next: string | null}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(authAction, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="gm-auth-form">
      <input type="hidden" name="mode" value={signup ? "signup" : "login"}/>
      {next && <input type="hidden" name="next" value={next}/>}
      {state.error && <p role="alert" className="gm-auth-alert">{state.error}</p>}
      {state.notice && <p role="status" className="gm-auth-ok">{state.notice}</p>}
      {signup && (
        <label>Full name
          <input name="full_name" required minLength={2} maxLength={70} autoComplete="name" placeholder="Your name" defaultValue={state.name}/>
        </label>
      )}
      <label>Email
        <input required type="email" name="email" autoComplete="email" placeholder="you@example.com" defaultValue={state.email}/>
      </label>
      <div className="gm-auth-field">
        <label htmlFor="gm-password">Password</label>
        <span className="gm-auth-password">
          <input id="gm-password" required minLength={6} type={show ? "text" : "password"} name="password" autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "At least 6 characters" : "Your password"}/>
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
        </span>
      </div>
      {signup && (
        <label>WhatsApp number <small>(optional, never shown publicly)</small>
          <input name="whatsapp" type="tel" autoComplete="tel" maxLength={30} placeholder="+91 ..." defaultValue={state.whatsapp}/>
        </label>
      )}
      <button className="button" type="submit" disabled={pending}>{pending ? "One moment..." : signup ? "Create free account" : "Sign in"}</button>
    </form>
  );
}
