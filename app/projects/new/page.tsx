import {withPageMember} from '../../../src/auth/server';
import {preferences} from '../../../src/workflow/publishing-store';
import {DraftForm} from '../../../src/ui/DraftForm';
export const dynamic = 'force-dynamic';
export default async function CreateVideo() {
  return withPageMember(async () => {
  const prefs = await preferences();
  return <section className="editor-page"><p className="eyebrow">Workspace</p><h1>Create video</h1>
    <p className="subtle">Describe your idea and choose a narration voice to start a storyboard.</p><DraftForm defaultVoice={prefs.voiceKey}/>
  </section>;

  });
}
