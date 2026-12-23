"use client";
import {useActionState} from "react";
import {emailAuth, type EmailState} from "./email-actions";

const START: EmailState = {step: "email", email: "", name: "", whatsapp: ""};

export function EmailForm({next}: {next: string | null}) {
  const [s, action, pending] = useActionState<EmailState, FormData>(emailAuth, START);
  const label = s.step === "email" ? "Continue" : s.step === "details" ? "Create my account" : "Sign in";
  return (
    <form action={action} className="gm-auth-form" key={s.step}>
      {next && <input type="hidden" name="next" value={next}/>}
      <div>
        <h2 className="gm-auth-title">{s.step === "email" ? "Sign in or join" : s.step === "details" ? "Nice to meet you" : "Check your email"}</h2>
        <p className="gm-auth-note">
          {s.step === "email" ? "Enter your email. No password needed." : s.step === "details" ? <>This is your first time here with <b>{s.email}</b>.</> : <>We sent a 6-digit code to <b>{s.email}</b>. It can take a minute; check spam too.</>}
        </p>
      </div>
      {s.error && <p role="alert" className="gm-auth-alert">{s.error}</p>}
      {s.step === "email" && <label>Email<input required type="email" name="email" autoComplete="email" placeholder="you@example.com" defaultValue={s.email}/></label>}
      {s.step === "details" && <>
        <label>Full name<input name="full_name" required minLength={2} maxLength={70} autoComplete="name" placeholder="Your name" defaultValue={s.name}/></label>
        <label>WhatsApp number <small>(optional, never shown publicly)</small><input name="whatsapp" type="tel" autoComplete="tel" maxLength={30} placeholder="+91 ..." defaultValue={s.whatsapp}/></label>
      </>}
      {s.step === "code" && <label>6-digit code<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} placeholder="123456" className="gm-auth-code" autoFocus/></label>}
      <button className="button" type="submit" disabled={pending}>{pending ? "One moment..." : label}</button>
      {s.step !== "email" && (
        <div className="gm-auth-links">
          <button type="submit" name="go" value="back" formNoValidate disabled={pending}>Use another email</button>
          {s.step === "code" && <button type="submit" name="go" value="again" formNoValidate disabled={pending}>Send a new code</button>}
        </div>
      )}
    </form>
  );
}
