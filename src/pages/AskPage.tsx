/**
 * Dedicated ASK Workspace Screen (/ask)
 * "Ask anything from your syllabus. Your questions. Your answers. Your way."
 */
import { useRouter } from '../lib/router';
import { AskWorkspace } from '../components/AskWorkspace';

export default function AskPage() {
  const { params } = useRouter();
  const initialQuery = params.get('q') ?? '';
  const initialContext = {
    subjectId: params.get('subject') || undefined,
    moduleNumber: params.get('mod') ? Number(params.get('mod')) : undefined,
    topicId: params.get('topic') || undefined,
    questionId: params.get('qid') || undefined,
  };

  return (
    <div style={{ maxWidth: 940 }}>
      <AskWorkspace initialQuery={initialQuery} initialContext={initialContext} />
    </div>
  );
}
