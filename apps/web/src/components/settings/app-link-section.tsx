import { ExternalLink } from "lucide-react";
import { type Form, Section, TextField } from "./fields";

// The App link: a button on each Candidate that opens its page in another app.
export function AppLinkSection({ form }: { form: Form }) {
  return (
    <Section
      id="app-link"
      icon={<ExternalLink aria-hidden className="size-5" />}
      title="App link"
      description="Open a title in another app, such as Quai. Optional."
      info="Adds an Open button to every candidate. In a link, {tmdbId} and {tvdbId} are replaced by the title's ids. An empty link shows no button for that type."
    >
      <TextField form={form} name="appLink.name" label="App name" placeholder="Quai" wide />
      <TextField
        form={form}
        name="appLink.movieUrl"
        label="Movie link"
        placeholder="quai://movie/{tmdbId}"
      />
      <TextField
        form={form}
        name="appLink.tvUrl"
        label="TV show link"
        placeholder="quai://series/{tvdbId}"
      />
    </Section>
  );
}
