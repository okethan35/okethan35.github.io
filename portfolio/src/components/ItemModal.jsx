import PanelScroll from './PanelScroll';
import ReadableText from './ReadableText';
import VisitButton from './VisitButton';
import { TECH_JARS } from '../data/aisles';
import { textOn } from '../utils/textColor';

/** Info panel beside an opened product. Phones give it a fixed height, and it saves space there. */
export default function ItemModal({ product, onClose, onVisitJar, smallHeight }) {
  const isSmall = Boolean(smallHeight);
  // On phones, the back button right above does what Close does.
  const hasFooter = !isSmall || product.liveUrl || product.githubUrl;

  return (
    <div className="panel bg-cereal-cream rounded-lg border-4 border-cereal-brown shadow-[12px_12px_0_rgba(43,27,23,0.3)] flex flex-col max-h-[80vh]" style={{ height: smallHeight }}>
      <PanelScroll className={`${isSmall ? 'p-4' : 'p-6'} pb-0`}>
      <div className={`${isSmall ? 'mb-2.5 pb-2' : 'mb-4 pb-4'} border-b-2 border-cereal-brown/30`}>
        <div className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2" style={{ backgroundColor: product.color, color: textOn(product.color) }}>
          {product.subtitle}
        </div>
        <h2 className={`${isSmall ? 'text-lg leading-tight' : 'text-2xl'} font-bold text-cereal-brown mb-1`} style={{ fontFamily: 'var(--font-display)' }}>
          {product.title}
        </h2>
      </div>
      <div className={isSmall ? 'mb-4' : 'mb-6'}>
        <ReadableText title={product.title} text={product.description} />
      </div>
      {product.tech?.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-bold text-cereal-brown mb-3 uppercase tracking-wide">Tech Stack</h3>
          <div className="flex flex-wrap gap-2">
            {product.tech.map((tech) => (TECH_JARS[tech] ? (
              <VisitButton key={tech} name={tech} onClick={() => onVisitJar(TECH_JARS[tech])} />
            ) : (
              <span key={tech} className="px-3 py-1.5 border-2 border-cereal-brown/40 rounded-md text-xs text-cereal-brown font-semibold bg-cereal-cream/50">{tech}</span>
            )))}
          </div>
        </div>
      )}
      </PanelScroll>
      {/* Outside the scrolling part, so it is always in view */}
      {hasFooter && (
      <div className={`flex flex-wrap items-center gap-3 ${isSmall ? 'mx-4 py-2.5' : 'mx-6 py-4'} border-t-2 border-cereal-brown/30`}>
        {product.liveUrl && (
          <a
            href={product.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md font-semibold text-sm border shadow-[2px_2px_0_rgba(43,27,23,0.35)] hover:-translate-y-px active:translate-y-0 transition-all"
            style={{ backgroundColor: product.color, color: textOn(product.color), borderColor: 'rgba(43,27,23,0.4)' }}
          >
            <svg height="18" width="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <circle cx="8" cy="8" r="7" />
              <ellipse cx="8" cy="8" rx="3" ry="7" />
              <path d="M1 8h14" />
            </svg>
            Visit Site
          </a>
        )}
        {product.githubUrl && (
        <a
          href={product.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#24292f] text-white font-semibold text-sm border border-[#1b1f24] shadow-[2px_2px_0_rgba(43,27,23,0.35)] hover:bg-[#32383f] hover:-translate-y-px active:translate-y-0 transition-all"
        >
          <svg height="18" width="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
          View on GitHub
        </a>
        )}
        {!isSmall && (
        <button onClick={onClose} className="px-4 py-2 bg-cereal-brown text-cereal-cream rounded-md font-bold text-sm hover:bg-cereal-brown/90 transition-colors">
          Close
        </button>
        )}
      </div>
      )}
    </div>
  );
}
