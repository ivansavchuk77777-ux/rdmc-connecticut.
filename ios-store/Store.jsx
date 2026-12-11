import React, { useEffect, useState } from 'react';
import { CapacitorHttp } from '@capacitor/core';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import bundledCatalog from './support-gear.json';

const website = 'https://rdmcfairfieldcounty.us/';

function readCatalog(markup) {
  const page = new DOMParser().parseFromString(markup, 'text/html');
  const products = [];
  const seen = new Set();

  for (const card of page.querySelectorAll('#support article')) {
    const order = card.querySelector('a.button[href]');
    const image = card.querySelector('img[src]');
    const name = card.querySelector('strong')?.textContent.trim();
    const price = card.querySelector('.price')?.textContent.trim();
    if (!order || !image || !name || !price) continue;

    const destination = new URL(order.getAttribute('href'), website);
    const memberLogin = destination.origin === new URL(website).origin && destination.pathname === '/members/';
    const bundled = memberLogin && bundledCatalog.find(product => product.name === name);
    if (memberLogin && !bundled) continue;
    const url = bundled ? new URL(bundled.url) : destination;
    const imageUrl = new URL(image.getAttribute('src'), website);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.printful.me') ||
        !url.pathname.startsWith('/product/') || imageUrl.protocol !== 'https:' ||
        seen.has(url.href)) continue;

    seen.add(url.href);
    products.push({
      name,
      price,
      image: imageUrl.href,
      alt: image.getAttribute('alt') || name,
      notes: Array.from(card.querySelectorAll('p.note'), note => note.textContent.trim()),
      url: url.href,
      orderLabel: bundled ? bundled.orderLabel : order.textContent.trim() || 'Choose options & order',
    });
  }
  return products;
}

export default function Store() {
  const [products, setProducts] = useState(bundledCatalog);

  useEffect(() => {
    let active = true;
    CapacitorHttp.get({
      url: website,
      responseType: 'text',
      connectTimeout: 8000,
      readTimeout: 8000,
    }).then(response => {
      if (!active || response.status !== 200 || typeof response.data !== 'string') return;
      const current = readCatalog(response.data);
      if (current.length) setProducts(current);
    }).catch(() => {
      // The bundled products are available while the chapter website is offline.
    });
    return () => { active = false; };
  }, []);

  const storefront = new URL('/', products[0].url).href;
  return <>
    <div className="card">
      <ShoppingBag aria-hidden="true" />
      <h3>Members Only</h3>
      <p>Current merchandise is reserved for RDMC members. US delivery only.</p>
      <a href={storefront} target="_blank" rel="noopener noreferrer">
        Open member store <ExternalLink size={16} aria-hidden="true" />
      </a>
    </div>
    <div className="merchGrid">
      {products.map(product => (
        <article className="merchCard" key={product.url}>
          <a href={product.url} target="_blank" rel="noopener noreferrer">
            <img src={product.image} alt={product.alt} loading="lazy"
              style={{ width: '100%', height: 200, objectFit: 'contain' }} />
          </a>
          <span style={{display:'table',margin:'.45rem 0',padding:'.3rem .65rem',borderRadius:'.25rem',background:'#801523',color:'#fff',fontWeight:700,fontSize:'.88rem'}}>Members Only</span>
          <h3>{product.name}</h3>
          <b className="merchPrice">{product.price}</b>
          {product.notes.map((note, index) => <small key={index}>{note}</small>)}
          <a className="zoomJoin" href={product.url} target="_blank" rel="noopener noreferrer">
            {product.orderLabel}
          </a>
        </article>
      ))}
    </div>
  </>;
}
