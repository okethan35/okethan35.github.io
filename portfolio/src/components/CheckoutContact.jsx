import './CheckoutContact.css';

/**
 * CheckoutContact — the CHECKOUT aisle scene (replaces the shelf cabinet for
 * `aisle.id === 'contact'`). Pure CSS/DOM illustration: a checkout counter +
 * register along the bottom, a magazine rack of four contact-channel covers,
 * and a receipt taped near the register. Content comes from `aisle.checkout`
 * in src/data/aisles.js (data-driven, per repo convention) — this file only
 * renders it.
 *
 * Scales with the same --shelf-item-scale var the shelf uses on short
 * viewports (GroceryStore3D.css), applied to the whole stage so the scene
 * shrinks as one composition instead of per-element.
 */

// Flat CSS "hero visual" icons per magazine, matching design_specs/checkout-magazines.md
// §4's plain pop-art icon language (no SVG assets yet — placeholder cover art).
function MagazineIcon({ icon }) {
  switch (icon) {
    case 'envelope':
      return (
        <div className="mag-icon mag-icon-envelope" aria-hidden="true">
          <div className="mag-icon-envelope-flap" />
          <span className="mag-icon-envelope-at">@</span>
        </div>
      );
    case 'network':
      return (
        <div className="mag-icon mag-icon-network" aria-hidden="true">
          <span className="mag-node mag-node-a" />
          <span className="mag-node mag-node-b" />
          <span className="mag-node mag-node-c" />
          <span className="mag-link mag-link-ab" />
          <span className="mag-link mag-link-bc" />
        </div>
      );
    case 'terminal':
      return (
        <div className="mag-icon mag-icon-terminal" aria-hidden="true">
          <div className="mag-icon-terminal-bar">
            <span /><span /><span />
          </div>
          <div className="mag-icon-terminal-prompt">&gt;_</div>
        </div>
      );
    case 'document':
    default:
      return (
        <div className="mag-icon mag-icon-document" aria-hidden="true">
          <div className="mag-icon-document-page">
            <span /><span /><span />
          </div>
          <div className="mag-icon-document-seal">OK</div>
        </div>
      );
  }
}

function MagazineCover({ magazine, tilt }) {
  const isLinked = Boolean(magazine.href);
  const hasCoverImage = Boolean(magazine.coverImage);
  const style = {
    '--mag-color': magazine.color,
    '--mag-on-color': magazine.onColor,
    '--mag-tilt': `${tilt}deg`,
  };
  const className = `magazine-card${hasCoverImage ? ' magazine-card--image' : ''}`;

  // Real 800x1040 cover art (design_specs/checkout-magazines.md) already
  // bakes in the masthead/kicker/cover lines/price tag — just show it.
  // Fall back to the flat CSS layout for any magazine without art yet.
  const inner = hasCoverImage ? (
    <img
      src={magazine.coverImage}
      alt={`${magazine.title} magazine cover — ${magazine.tagline}`}
      className="mag-cover-image"
      draggable={false}
      // Off-screen until the last aisle, so everything else downloads first
      fetchPriority="low"
      decoding="async"
    />
  ) : (
    <>
      <div className="mag-masthead">{magazine.title}</div>
      <div className="mag-kicker">{magazine.kicker}</div>
      <MagazineIcon icon={magazine.icon} />
      <div className="mag-coverlines">
        {magazine.coverLines.map((line) => (
          <div key={line} className="mag-coverline-chip">{line}</div>
        ))}
        <div className="mag-feature">{magazine.featureLine}</div>
      </div>
      <div className="mag-pricetag">{magazine.priceTag}</div>
    </>
  );

  if (isLinked) {
    const isMailto = magazine.href.startsWith('mailto:');
    return (
      <a
        href={magazine.href}
        target={isMailto ? undefined : '_blank'}
        rel={isMailto ? undefined : 'noopener noreferrer'}
        className={className}
        style={style}
        aria-label={`${magazine.title} — ${magazine.tagline}`}
      >
        {inner}
      </a>
    );
  }

  // No hosted link yet (résumé PDF — TODO in CONTENT_FACTS.md). Rendered as a
  // plain, non-focusable div so it reads visually as a magazine but is not
  // reachable by keyboard or mouse as a link.
  return (
    <div className={`${className} magazine-card--disabled`} style={style} aria-hidden="true">
      {inner}
      {hasCoverImage && <div className="mag-sticker">{magazine.priceTag}</div>}
    </div>
  );
}

const MAG_TILTS = [-2.5, 1.5, -1.5, 2.5];

export default function CheckoutContact({ checkout }) {
  if (!checkout) return null;
  const { receipt, magazines = [] } = checkout;

  return (
    <div className="checkout-contact">
      <div className="checkout-stage">
        <div className="magazine-rack">
          <div className="magazine-rack-lip" />
          <div className="magazine-rack-cards">
            {magazines.map((mag, i) => (
              <MagazineCover key={mag.id} magazine={mag} tilt={MAG_TILTS[i % MAG_TILTS.length]} />
            ))}
          </div>
          <div className="magazine-rack-sign">TAKE ONE — IT&apos;S FREE</div>
        </div>

        <div className="checkout-counter">
          <div className="checkout-belt">
            <div className="checkout-belt-stripes" />
          </div>
          <div className="checkout-counter-front" />

          <div className="checkout-register">
            <div className="register-body">
              <div className="register-screen">HI, THANKS FOR<br />STOPPING BY</div>
              <div className="register-keys">
                {Array.from({ length: 6 }).map((_, i) => <span key={i} />)}
              </div>
            </div>
            <div className="register-slot" />

            {receipt && (
              <div className="receipt-wrap">
                <div className="receipt-tape" aria-hidden="true" />
                <div className="receipt">
                  <div className="receipt-line receipt-title">{receipt.name.toUpperCase()}</div>
                  <div className="receipt-line">{receipt.location}</div>
                  <div className="receipt-divider" />
                  <div className="receipt-field">
                    <span className="receipt-label">EMAIL</span>
                    <span className="receipt-value">{receipt.email}</span>
                  </div>
                  <div className="receipt-field">
                    <span className="receipt-label">GITHUB</span>
                    <span className="receipt-value">{receipt.github.replace('https://', '')}</span>
                  </div>
                  <div className="receipt-field">
                    <span className="receipt-label">LINKEDIN</span>
                    <span className="receipt-value">{receipt.linkedin.replace('https://', '')}</span>
                  </div>
                  {/* TODO: phone number exists on the resume but the owner has not
                      approved publishing it on the site (CONTENT_FACTS.md). Do not
                      add a "PHONE" line here without explicit sign-off. */}
                  <div className="receipt-divider" />
                  <div className="receipt-line receipt-thanks">THANK YOU FOR SHOPPING</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
