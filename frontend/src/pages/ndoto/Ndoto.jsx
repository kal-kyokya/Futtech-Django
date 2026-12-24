import './ndoto.scss';
import { useState } from 'react';
import PublicHeader from '../../components/publicHeader/PublicHeader';

const API = `${import.meta.env.VITE_API_BASE_URL || '/api/v2'}/ndoto-ai`;
const INITIAL_QUERY =
      "Analyze Barcelona's attacking strengths, and suggest three football video analysis ideas";

export default function Ndoto() {
    const [mode, setMode] = useState('chat');
    const [query, setQuery] = useState('');
    const [messages, setMessages] = useState([]);
    const [state, setState] = useState('idle');
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    const busy = state === 'loading';
    const research = mode === 'research';

    async function request(path, body) {
        setState('loading');
        setError('');
        try {
            const response = await fetch(`${API}/${path}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(85000),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.detail || 'Ndoto could not complete the request.');
            setState('done');
            return data;
        } catch (err) {
            setState('error');
            setError(err.name === 'TimeoutError' ? 'Ndoto took too long. Please try again.' : err.message);
            return null;
        }
    }

    async function submit(event) {
        event.preventDefault();
        if (busy || !query.trim()) return;

        const pending = [...messages, { role: 'user', content: query.trim() }];
        const history = pending.slice(-9).map(({ role, content }) => ({
            role,
            content: content.slice(0, 12000),
        }));
        const data = await request('conversation', { mode, messages: history });
        if (!data) return;
        setMessages([...pending, { role: 'assistant', content: data.answer, sources: data.sources }]);
        setQuery('');
    }

    async function runExample() {
        setResult(null);
        const data = await request('analyze', { query: INITIAL_QUERY });
        if (data) setResult(data);
    }

    return (
	<>
	    <PublicHeader />
	    <main id='main-content' tabIndex={-1} className='ndoto-page'>

		<section className='ndoto-card'>
		    <h1>Ndoto</h1>
            <p>Talk football technique and tactics, from timing a run to breaking down a team’s build-up.</p>
            <p>Ndoto works from your text. Futtech handles footage reviews manually today.</p>

            <fieldset className='ndoto-modes' disabled={busy}>
                <legend>Choose how Ndoto responds</legend>
                <label>
                    <input type='radio' name='ndoto-mode' checked={!research} onChange={() => setMode('chat')} />
                    <span><strong>Chat</strong> · Advice, explanations and follow-up questions</span>
                </label>
                <label>
                    <input type='radio' name='ndoto-mode' checked={research} onChange={() => setMode('research')} />
                    <span><strong>Research report</strong> · Evidence, tactical analysis and video ideas</span>
                </label>
            </fieldset>

            <div className='ndoto-conversation' role='log' aria-label='Conversation with Ndoto'>
                {messages.map(({ role, content, sources }, index) => (
                    <article key={index} className='ndoto-message'>
                        <strong>{role === 'user' ? 'You' : 'Ndoto'}</strong>
                        <p>{content}</p>
                        {!!sources?.length && (
                            <>
                                <strong>Research sources</strong>
                                <ul>
                                    {sources.map(({ url, title }) => (
                                        <li key={url}><a href={url} target='_blank' rel='noreferrer'>{title}</a></li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </article>
                ))}
            </div>

            <form onSubmit={submit}>
                <label htmlFor='football-question'>Your football question</label>
                <textarea
                    id='football-question'
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={research ? 'Compare two ways to press a back three.' : 'How can I time my runs behind a high line?'}
                    maxLength={2000}
                    required
                    disabled={busy}
                />
                <button disabled={busy || !query.trim()}>
                    {research ? 'Request a research report' : 'Send message'}
                </button>
            </form>

            {busy && <p className='ndoto-status' role='status'>Ndoto is working on it…</p>}
            {error && <p className='ndoto-error' role='alert'>{error}</p>}

            <section className='ndoto-overview' aria-labelledby='ndoto-example-heading'>
                <h2 id='ndoto-example-heading'>Try a sample report</h2>
                <p>See how a curated Barcelona profile becomes a tactical report and video ideas.</p>
                <button type='button' onClick={runExample} disabled={busy}>Analyze with Ndoto</button>
            </section>

		    {result && (
			<section className='ndoto-report'>
			    <div className='ndoto-head'>
				<div>
				    <p className='ndoto-eyebrow'>FINAL REPORT</p>
				    <h2>{result.report.match}</h2>
				</div>
				<strong>
				    {Math.round(result.report.confidence * 100)}% confidence
				</strong>
			    </div>

			    <p className='ndoto-status'>
				Agents completed: {result.agents.join(' · ')}
			    </p>

			    <h3>Key findings</h3>
			    <ul>
				{result.report.key_findings.map((item) => (
				    <li key={item}>{item}</li>
				))}
			    </ul>

			    <h3>Tactical story</h3>
			    <p>{result.report.tactical_story}</p>

			    <h3>Content opportunities</h3>
			    <div className='ndoto-ideas'>
				{result.report.content_opportunities.map((idea) => (
				    <article key={idea.title}>
					<small>{idea.format}</small>
					<h4>{idea.title}</h4>
					<b>{idea.hook}</b>
					<p>{idea.insight}</p>
					<p>
					    <em>Visual:</em>
					    {idea.visual_treatment}
					</p>
				    </article>
				))}
			    </div>

			    <h3>Limitations</h3>
			    <ul>
				{result.report.limitations.map((item) => (
				    <li key={item}>{item}</li>
				))}
			    </ul>
			</section>
		    )}
		</section>
	    </main>
	</>
    );
}
