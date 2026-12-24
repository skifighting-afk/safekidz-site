// UI intent only. No cookies, user identifiers, form values or outbound requests.
(() => {
  const pages = {
    '/': 'home', '/index.html':'home', '/pickup/':'equipment_pickup',
    '/kids-rental/':'kids_rental', '/ski-schools/':'ski_schools',
    '/rates.html':'rates', '/visit.html':'visit'
  };
  const emit = (action, target) => {
    const data = {event:'rental_intent',action,target,page:pages[location.pathname] || 'guide'};
    if (Array.isArray(window.dataLayer)) window.dataLayer.push(data);
    window.dispatchEvent(new CustomEvent('rental-intent',{detail:data}));
  };
  document.addEventListener('click', e => {
    const el = e.composedPath().find(t => t instanceof HTMLAnchorElement || t instanceof HTMLButtonElement);
    if (!el) return;
    if (el instanceof HTMLAnchorElement) {
      if (el.protocol==='tel:') return emit('call_click', el.closest('#schools') ? 'school':'store');
      if (el.hostname==='m.booking.naver.com') return emit('reservation_click','naver');
      if (el.hostname==='pf.kakao.com'||el.hostname==='talk.naver.com') return emit('consult_click',el.hostname==='pf.kakao.com'?'kakao':'talk');
      if (/^(map\.naver\.com|map\.kakao\.com|place\.map\.kakao\.com)$/.test(el.hostname)||el.pathname.endsWith('/location')||el.pathname.startsWith('/maps/')) return emit('directions_click','map');
      if (el.origin!==location.origin) return;
      if (['#booking','#pickup'].includes(el.hash)||el.pathname==='/pickup/') return emit('reservation_click',el.hash==='#booking'?'rental':'pickup');
      if (el.pathname!==location.pathname && pages[el.pathname]) emit('internal_click',pages[el.pathname]);
    } else if (!el.disabled) {
      if (el.id==='add' && el.closest('#pick')) emit('cart_click','pickup');
      else if (el.dataset.d==='1' && el.closest('#booking')) emit('cart_click','rental');
    }
  }, true);
  document.addEventListener('change', e => {
    if (e.target.closest('#estimate')) emit('estimate_change','rental');
  });
})();
