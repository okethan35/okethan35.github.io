import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getStillUrl } from '../data/shelfFrames';
import { getStockUrl } from '../data/shelfStock';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { playSound } from '../utils/playSound';
import './CheckoutContact.css';

/**
 * The CHECKOUT aisle: a counter with a magazine rack, a belt and a register. The belt
 * carries what the visitor opened in the other aisles, and the register prints it on a
 * receipt with Ethan's contact links. Content: `checkout` in src/data/aisles.js.
 *
 * Drawn at STAGE size and scaled as one piece to fit the window.
 */
const STAGE = { width: 1140, height: 650 };
const MAX_SCALE = 1.15;
const NAV_BOTTOM = 112; // px, the hanging sign plus some air

const BELT_PLACES = 5;
const RECEIPT_ITEMS = 3;
// On the belt when nothing has been opened yet
const OTHER_GROCERIES = ['corn', 'milk', 'sweetcorn', 'honey', 'rice-bag'];

// How each kind of picture stands on the belt: its place, its size, and the empty space below it
const BELT_FIT = {
  box: { slot: 122, width: 220, height: 270, scale: 0.8, drop: 0 },
  tote: { slot: 130, width: 380, height: 400, scale: 0.44, drop: 12 },
  rack: { slot: 190, width: 360, height: undefined, scale: 0.5, drop: 0 },
};

function getBeltItem(product) {
  if (product.kind === 'spice-rack') return { id: product.id, src: product.previewImage, fit: BELT_FIT.rack };
  const fit = product.placement === 'hanging-left' ? BELT_FIT.tote : BELT_FIT.box;
  return { id: product.id, src: getStillUrl(product, 'shelf'), fit };
}

function Belt({ bag }) {
  const items = bag.length
    ? bag.slice(-BELT_PLACES).map(getBeltItem)
    : OTHER_GROCERIES.map((name) => ({ id: name, src: getStockUrl(name), fit: BELT_FIT.box }));
  return (
    <div className="belt" aria-hidden="true">
      <div className="belt-items">
        {items.map(({ id, src, fit }) => (
          <div key={id} className="belt-item" style={{ width: fit.slot }}>
            <img
              src={src}
              alt=""
              width={fit.width}
              height={fit.height}
              draggable={false}
              style={{ transform: `translate(-50%, ${fit.drop}px) scale(${fit.scale})` }}
            />
          </div>
        ))}
      </div>
      <div className="belt-rubber" />
    </div>
  );
}

function MagazineRack({ magazines }) {
  return (
    <div className="rack">
      <div className="rack-post" />
      <div className="rack-post rack-post-right" />
      <div className="rack-sign" aria-hidden="true">Take one, it&apos;s free</div>
      <div className="rack-row">
        {magazines.map(({ id, title, tagline, coverImage, href, label }) => (
          <a key={id} className="magazine" href={href} aria-label={`${label}: ${title}. ${tagline}`} {...linkProps(href)}>
            {/* Off-screen until the last aisle, so everything else downloads first */}
            <img src={coverImage} alt="" draggable={false} fetchPriority="low" decoding="async" />
          </a>
        ))}
      </div>
      <div className="rack-lip" aria-hidden="true">
        {magazines.map(({ id, label }) => <span key={id}>{label}</span>)}
      </div>
    </div>
  );
}

const linkProps = (href) => (href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' });

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      playSound('copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Not allowed here. The address is still on the receipt to select.
    }
  };
  return (
    <button type="button" className="receipt-copy" onClick={copy} aria-label="Copy email address">
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function Receipt({ checkout, bag }) {
  const items = bag.slice(-RECEIPT_ITEMS);
  const others = bag.length - items.length;
  return (
    <div className="receipt">
      <div className="receipt-title">{checkout.name}</div>
      <div className="receipt-center">{checkout.location}</div>
      {items.length > 0 && (
        <ul className="receipt-items" aria-label="What you looked at">
          {items.map(({ id, title }) => <li key={id}><span>{title}</span><span>0.00</span></li>)}
          {others > 0 && <li><span>+ {others} more</span><span>0.00</span></li>}
        </ul>
      )}
      <div className="receipt-total"><span>Total</span><span>$0.00</span></div>
      <dl className="receipt-contacts">
        {checkout.contacts.map(({ id, label, text, href, canCopy }) => (
          <div key={id}>
            <dt>{label}{canCopy && <CopyButton text={text} />}</dt>
            <dd><a href={href} {...linkProps(href)}>{text}</a></dd>
          </div>
        ))}
      </dl>
      <div className="receipt-barcode" aria-hidden="true" />
    </div>
  );
}

export default function CheckoutContact({ checkout, bag, isHere }) {
  const sceneRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = sceneRef.current;
    const fit = () => setScale(Math.min(MAX_SCALE, (el.offsetWidth * 0.94) / STAGE.width, (el.offsetHeight - NAV_BOTTOM) / STAGE.height));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const beltCount = bag.length ? Math.min(bag.length, BELT_PLACES) : OTHER_GROCERIES.length;
  useEffect(() => {
    if (!isHere) return undefined;
    return prefersReducedMotion() ? playSound('paid') : playSound('checkout', { items: beltCount });
  }, [isHere, beltCount]);

  return (
    <div className={`checkout${isHere ? ' checkout-here' : ''}`} ref={sceneRef}>
      <div className="checkout-stage" style={{ ...STAGE, transform: `translateX(-50%) scale(${scale})` }}>
        <MagazineRack magazines={checkout.magazines.filter((m) => m.href)} />
        <Belt bag={bag} />
        <div className="receipt-window"><Receipt checkout={checkout} bag={bag} /></div>
        <div className="register" aria-hidden="true">
          <div className="register-slot" />
          <div className="register-screen">$0.00</div>
          <div className="register-keys">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div>
        </div>
        <div className="counter" aria-hidden="true">
          <div className="counter-sign">Thanks for stopping by</div>
        </div>
      </div>
    </div>
  );
}
