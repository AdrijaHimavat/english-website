import {CloudOff} from "lucide-react";

export function ServiceNotice({retry, closed = false}: {retry: string; closed?: boolean}) {
  return (
    <section className="container gm-service-notice" role="status">
      <span><CloudOff size={30}/></span>
      <h1>{closed ? "This account is no longer open." : "We can't reach your account right now."}</h1>
      <p>{closed ? "If you think this is a mistake, please write to us." : "Your account and your progress are safe. Please try again in a little while."} The free articles and the course introduction are still open.</p>
      <div><a href={retry} className="button">{closed ? "Contact us" : "Try again"}</a><a href="/articles" className="text-button">Read free articles</a></div>
    </section>
  );
}
