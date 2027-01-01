import { getStillUrl } from '../data/shelfFrames';

const SHOWN = 3;

/** What the visitor has picked up so far. It leads to the checkout. Phones have no room for it. */
export default function Basket({ bag, onCheckout }) {
  return (
    <button type="button" className="basket" onClick={onCheckout} aria-label={`${bag.length} in your basket. Check out`}>
      <span className="basket-pile" aria-hidden="true">
        {bag.slice(-SHOWN).map((product) => (
          <img
            key={product.id}
            className={product.modelPath ? undefined : 'basket-rack'}
            src={product.modelPath ? getStillUrl(product, 'shelf') : product.previewImage}
            alt=""
            draggable={false}
          />
        ))}
        <span className="basket-front" />
      </span>
      <span className="basket-label">{bag.length} in your basket</span>
    </button>
  );
}
