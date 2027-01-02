import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import ScanBelt from './ScanBelt';
import StoreView from './StoreView';
import { getStillUrl } from '../data/shelfFrames';
import { getStockUrl } from '../data/shelfStock';
import { prefersReducedMotion } from '../utils/deviceDetection';
import { playSound } from '../utils/playSound';
import { getWindowShape } from '../utils/windowShape';
import './CheckoutContact.css';

/**
 * The CHECKOUT aisle: a counter with a magazine rack, a belt and a register. The belt
 * carries what the visitor put in the cart. They scan it, and the register prints it on
 * the receipt with Ethan's contact links. Content: `checkout` in src/data/aisles.js.
 *
 * Drawn at a fixed size and scaled as one piece to fit the window. Phones have no room for
 * the belt, and get a smaller stage so the receipt stays readable (CheckoutContact.css).
 * navBottom is the hanging sign plus some air, and sides the part of the width left free.
 */
const STAGES = {
  full: { width: 1140, height: 650, maxScale: 1.6, navBottom: 112, sides: 0.06 },
  phone: { width: 380, height: 552, maxScale: 1.3, navBottom: 110, sides: 0.06 },
  short: { width: 730, height: 322, maxScale: 1.15, navBottom: 52, sides: 0.19 },
};

const RECEIPT_ITEMS = 3;
const FIRST_SCAN_MS = 2600; // after the receipt has printed
const SCAN_MS = 450;

// How each kind of picture stands on the belt: its place, its size, and the empty space below it
const BELT_FIT = {
  box: { slot: 122, width: 220, height: 270, scale: 0.8, drop: 0 },
  tote: { slot: 130, width: 380, height: 400, scale: 0.44, drop: 12 },
  rack: { slot: 190, width: 360, height: undefined, scale: 0.5, drop: 0 },
};

function getBeltItem(product) {
  const { id, title } = product;
  if (product.kind === 'spice-rack') return { id, title, src: product.previewImage, fit: BELT_FIT.rack };
  const fit = product.placement === 'hanging-left' ? BELT_FIT.tote : BELT_FIT.box;
  return { id, title, src: getStillUrl(product, 'shelf'), fit };
}

// On the belt when nothing has been opened yet
const OTHER_GROCERIES = [['noodles', 'Instant Noodles'], ['soymilk', 'Soy Milk'], ['honey', 'Honey'], ['jasmine', 'Jasmine Rice']]
  .map(([name, title]) => ({ id: name, title, src: getStockUrl(name), fit: BELT_FIT.box }));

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

function Receipt({ checkout, scanned, isPaid }) {
  const items = scanned.slice(-RECEIPT_ITEMS);
  const others = scanned.length - items.length;
  const ref = useRef(null);
  const heightRef = useRef(0);

  // Each item prints a line, so the paper comes out of the register a bit further
  useLayoutEffect(() => {
    const height = ref.current.offsetHeight;
    const more = height - heightRef.current;
    if (scanned.length && more > 0 && !prefersReducedMotion()) gsap.fromTo(ref.current, { y: more }, { y: 0, duration: 0.3, ease: 'steps(4)', overwrite: true });
    heightRef.current = height;
  }, [scanned.length]);

  return (
    <div className="receipt" ref={ref}>
      <div className="receipt-title">{checkout.name}</div>
      <div className="receipt-center">{checkout.location}</div>
      {items.length > 0 && (
        <ul className="receipt-items" aria-label="What you scanned">
          {items.map(({ id, title }) => <li key={id}><span>{title}</span><span>0.00</span></li>)}
          {others > 0 && <li><span>+ {others} more</span><span>0.00</span></li>}
        </ul>
      )}
      <div className="receipt-total"><span>Total</span><span>$0.00</span>{isPaid && <b className="receipt-stamp" aria-hidden="true">Paid</b>}</div>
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

export default function CheckoutContact({ checkout, bag, isHere, aisleIndex, aisleGap }) {
  const sceneRef = useRef(null);
  const [{ shape, scale }, setLayout] = useState({ shape: 'full', scale: 1 });

  useLayoutEffect(() => {
    const el = sceneRef.current;
    const fit = () => {
      const newShape = getWindowShape();
      const { width, height, maxScale, navBottom, sides } = STAGES[newShape];
      setLayout({ shape: newShape, scale: Math.min(maxScale, (el.offsetWidth * (1 - sides)) / width, (el.offsetHeight - navBottom) / height) });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ── Scanning ──
  const groceries = bag.length ? bag.map(getBeltItem) : OTHER_GROCERIES;
  const [scanned, setScanned] = useState([]); // items, in order
  const [baggedIds, setBaggedIds] = useState([]);
  const isIn = (list) => ({ id }) => list.some((other) => other.id === id);
  const onBelt = groceries.filter(({ id }) => !baggedIds.includes(id));
  const next = (shape === 'full' || bag.length) && groceries.find((item) => !isIn(scanned)(item));
  const isPaid = scanned.length > 0 && !next;
  const scan = (item) => setScanned((items) => (isIn(items)(item) ? items : [...items, item]));

  const hasBelt = shape === 'full';
  useEffect(() => {
    if (isHere && !prefersReducedMotion()) return playSound('checkout', { hasBelt });
    return undefined;
  }, [isHere, hasBelt]);

  useEffect(() => {
    if (isHere && isPaid) playSound('paid', {}, 0.35);
  }, [isHere, isPaid]);

  // Phones have no room for the belt, so the register scans by itself
  const isFirst = !scanned.length;
  const nextId = next ? next.id : null;
  const scanNext = useEffectEvent(() => {
    playSound('scan');
    scan(next);
  });
  useEffect(() => {
    if (!isHere || hasBelt || !nextId) return undefined;
    const timer = setTimeout(scanNext, prefersReducedMotion() ? 0 : isFirst ? FIRST_SCAN_MS : SCAN_MS);
    return () => clearTimeout(timer);
  }, [isHere, hasBelt, nextId, isFirst]);

  const { width, height } = STAGES[shape];

  return (
    <>
    <StoreView aisleIndex={aisleIndex} aisleGap={aisleGap} />
    <div className={`checkout checkout-${shape}${isHere ? ' checkout-here' : ''}`} ref={sceneRef}>
      <div className="checkout-stage" style={{ width, height, transform: `translateX(-50%) scale(${scale})` }}>
        <MagazineRack magazines={checkout.magazines.filter((m) => m.href)} />
        {hasBelt && (
          <ScanBelt
            items={onBelt}
            bagged={scanned.filter(({ id }) => baggedIds.includes(id))}
            scale={scale}
            onScan={(id) => scan(groceries.find((item) => item.id === id))}
            onBag={(id) => setBaggedIds((ids) => [...ids, id])}
          />
        )}
        <div className="receipt-window"><Receipt checkout={checkout} scanned={scanned} isPaid={isPaid} /></div>
        <div className="register" aria-hidden="true">
          <div className="register-slot" />
          <div className="register-screen">{isPaid ? 'Paid' : scanned.length ? `${scanned.length} item${scanned.length > 1 ? 's' : ''}` : '$0.00'}</div>
          <div className="register-keys">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div>
        </div>
        <div className="counter" aria-hidden="true">
          <div className="counter-sign">{isPaid || !hasBelt ? 'Thanks for stopping by' : 'Scan your groceries'}</div>
        </div>
      </div>
    </div>
    </>
  );
}
