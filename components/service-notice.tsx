import {CloudOff} from "lucide-react";

export function ServiceNotice({retry}: {retry: string}) {
  return (
    <section className="container gm-service-notice" role="status">
      <span><CloudOff size={30}/></span>
      <h1>We can&apos;t reach your account right now.</h1>
      <p>Your account and your progress are safe. Please try again in a little while. The free articles and the course introduction are still open.</p>
      <div><a href={retry} className="button">Try again</a><a href="/articles" className="text-button">Read free articles</a></div>
    </section>
  );
}
