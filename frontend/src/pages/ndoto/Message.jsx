import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './message.scss';

const components = {
    h1: ({ children }) => <h2>{children}</h2>,
    table: ({ children }) => <div className="ndoto-table"><table>{children}</table></div>,
    a: ({ href, children }) => /^https?:\/\//i.test(href)
        ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
        : children,
    img: ({ alt }) => alt || null,
};

export default function Message({ role, content, sources }) {
    if (role === 'user') {
        return <article aria-label="You" className="ndoto-message ndoto-question">{content}</article>;
    }

    return (
        <article className="ndoto-message ndoto-answer" aria-label="Ndoto">
            <div className="ndoto-author">
                <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
                    <circle cx="16" cy="16" r="16" fill="#00a3ff" />
                    <path d="M9 23V9l14 14V9" stroke="#001019" strokeWidth="3" fill="none" strokeLinejoin="round" />
                </svg>
                Ndoto
            </div>
            <div className="ndoto-prose">
                <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml>{content}</Markdown>
            </div>
            {!!sources?.length && (
                <details className="ndoto-sources">
                    <summary>Research sources ({sources.length})</summary>
                    <ol>{sources.map(({ url, title }, index) => (
                        <li key={index}><a href={url} target="_blank" rel="noopener noreferrer">{title}</a></li>
                    ))}</ol>
                </details>
            )}
        </article>
    );
}
